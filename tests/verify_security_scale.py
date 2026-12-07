"""
Comprehensive Acceptance Verification Suite for CarZoo Hardening:
1. Exact identical login failure responses (status, headers, JSON, byte length)
2. 1,000-attempt statistical timing parity test (unknown user vs wrong password vs both wrong <= 5%)
3. Honeypot, decoy accounts, probe paths, and per-IP/device escalation
4. Zero trace of "admin" across public HTML/JS/CSS/responses/sitemap/robots/404s
5. Hidden privileged route 404 parity + TOTP login + audit log + suspension/post removal
6. 100 simultaneous vehicle post uploads enforcing atomic DB plan quota & idempotency keys
"""

import os
import sys
import io
import json
import time
import uuid
import glob
import sqlite3
import threading
from concurrent.futures import ThreadPoolExecutor

import requests
import pyotp
from PIL import Image
from waitress import create_server

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "backend"))

# Enable trusted X-Forwarded-For in test server so simulated client IPs exercise real rate limits
os.environ["CARZOO_TRUST_PROXY"] = "1"
os.environ.setdefault("CARZOO_LOGIN_MIN_MS", "600")
os.environ.setdefault("CARZOO_LOGIN_JITTER_MS", "100")

import server as srv  # noqa: E402


def assert_true(cond, msg):
    if not cond:
        raise AssertionError(msg)


def start_ephemeral_server():
    httpd = create_server(
        srv.app,
        host="127.0.0.1",
        port=0,
        threads=80,
        connection_limit=2048,
        backlog=2048,
        trusted_proxy="127.0.0.1",
        trusted_proxy_headers="x-forwarded-for",
    )
    port = httpd.effective_port
    t = threading.Thread(target=httpd.run, daemon=True)
    t.start()
    base = f"http://127.0.0.1:{port}"
    # Wait for /health
    for _ in range(30):
        try:
            r = requests.get(f"{base}/health", timeout=2)
            if r.status_code == 200:
                return httpd, base
        except Exception:
            time.sleep(0.1)
    raise RuntimeError("Server failed to become ready")


def main():
    httpd, BASE = start_ephemeral_server()
    try:
        # Clear previous test rate limits / risk profiles cleanly before suite
        conn = srv.get_db()
        conn.execute("DELETE FROM rate_limits;")
        conn.execute("DELETE FROM security_risk_profiles;")
        conn.commit()
        conn.close()

        # Login once with SHR-BLR-01 to verify & auto-migrate hash to Argon2id
        lr = requests.post(
            f"{BASE}/api/showroom/login",
            json={"showroom_id": "SHR-BLR-01", "password": "veera@123"},
            headers={"X-Forwarded-For": "10.99.0.1"},
            timeout=5,
        )
        assert_true(lr.status_code == 200 and "token" in lr.json(), f"Dealer login failed: {lr.status_code} {lr.text}")
        dealer_token = lr.json()["token"]

        # Create temporary pending & suspended buyers to test identical failure
        conn = srv.get_db()
        conn.execute("DELETE FROM buyers WHERE id IN ('buy-pend', 'buy-susp');")
        conn.execute(
            "INSERT INTO buyers (id, name, phone, email, password_hash, status, created_at) VALUES (?, ?, ?, ?, ?, 'Pending', ?);",
            ("buy-pend", "Pend User", "9000011111", "pend@example.com", srv.hash_password("ValidPass#123"), "2026-01-01"),
        )
        conn.execute(
            "INSERT INTO buyers (id, name, phone, email, password_hash, status, created_at) VALUES (?, ?, ?, ?, ?, 'Suspended', ?);",
            ("buy-susp", "Susp User", "9000022222", "susp@example.com", srv.hash_password("ValidPass#123"), "2026-01-01"),
        )
        conn.commit()
        conn.close()

        # -----------------------------------------------------
        # 1. BYTE-IDENTICAL LOGIN FAILURES & NEUTRAL SIGNUP/RESET
        # -----------------------------------------------------
        fail_cases = [
            ("showroom_wrong_id", "/api/showroom/login", {"showroom_id": "SHR-NOPE", "password": "veera@123"}),
            ("showroom_wrong_pw", "/api/showroom/login", {"showroom_id": "SHR-BLR-01", "password": "WrongPassword!99"}),
            ("showroom_both_wrong", "/api/showroom/login", {"showroom_id": "SHR-NOPE", "password": "WrongPassword!99"}),
            ("showroom_decoy", "/api/showroom/login", {"showroom_id": "admin", "password": "password123"}),
            ("showroom_honeypot", "/api/showroom/login", {"showroom_id": "SHR-BLR-01", "password": "veera@123", "website": "http://bot.spam"}),
            ("buyer_unknown", "/api/buyer/login", {"identifier": "nobody@example.com", "password": "WrongPassword!99"}),
            ("buyer_wrong_pw", "/api/buyer/login", {"identifier": "jerin81108loco@gmail.com", "password": "WrongPassword!99"}),
            ("buyer_pending", "/api/buyer/login", {"identifier": "pend@example.com", "password": "ValidPass#123"}),
            ("buyer_suspended", "/api/buyer/login", {"identifier": "susp@example.com", "password": "ValidPass#123"}),
        ]
        ref = None
        for i, (label, path, body) in enumerate(fail_cases):
            r = requests.post(
                f"{BASE}{path}",
                json=body,
                headers={"X-Forwarded-For": f"10.50.0.{i+1}", "User-Agent": f"AuditClient/{i}"},
                timeout=5,
            )
            assert_true(r.status_code == 401, f"{label} status {r.status_code}")
            assert_true(r.text == '{"error":"Invalid ID or password"}', f"{label} body mismatch: {r.text}")
            sig_tuple = (r.status_code, len(r.content), r.headers.get("Content-Type"), r.text)
            if ref is None:
                ref = sig_tuple
            else:
                assert_true(sig_tuple == ref, f"{label} response tuple mismatch: {sig_tuple} vs {ref}")
        print("[PASS] 1. Byte-identical login failure verified across all 9 failure modes")

        # Anti-enumeration check on forgot-password, check-username, and duplicate signup
        r_fp1 = requests.post(f"{BASE}/api/auth/forgot-password", json={"email": "jerin81108loco@gmail.com"}, headers={"X-Forwarded-For": "10.51.0.1"}, timeout=5)
        r_fp2 = requests.post(f"{BASE}/api/auth/forgot-password", json={"email": "does_not_exist_999@example.com"}, headers={"X-Forwarded-For": "10.51.0.2"}, timeout=5)
        r_chk = requests.post(f"{BASE}/api/auth/check-username", json={"email": "jerin81108loco@gmail.com"}, headers={"X-Forwarded-For": "10.51.0.3"}, timeout=5)
        r_dup = requests.post(f"{BASE}/api/buyer/signup", json={"name": "Test", "phone": "9876543210", "email": "jerin81108loco@gmail.com", "password": "StrongPassword#1"}, headers={"X-Forwarded-For": "10.51.0.4"}, timeout=5)
        assert_true(r_fp1.text == r_fp2.text == r_chk.text == r_dup.text, "Neutral email responses differ!")
        print("[PASS] 2. Neutral anti-enumeration verified on forgot-password, check-username, and signup")

        # -----------------------------------------------------
        # 2. ZERO "ADMIN" TRACE + PLAIN 404 PARITY ON PROBES & CTRL
        # -----------------------------------------------------
        r_rand = requests.get(f"{BASE}/totally-unknown-random-url-xyz", headers={"X-Forwarded-For": "10.52.0.1"}, timeout=5)
        probe_urls = [
            "/admin", "/wp-admin", "/login.php", "/.env", "/phpmyadmin",
            "/api/_ctrl/overview", "/api/_ctrl/requests", "/api/_ctrl/posts",
            "/api/_ctrl/users", "/api/_ctrl/security-logs", "/api/_ctrl/console.js",
            "/static/js/showroom.js.map"
        ]
        for idx, p in enumerate(probe_urls):
            rp = requests.get(f"{BASE}{p}", headers={"X-Forwarded-For": f"10.52.1.{idx+1}", "User-Agent": "ProbeTester/1.0"}, timeout=5)
            assert_true(
                (rp.status_code, rp.text, len(rp.content), rp.headers.get("Content-Type")) ==
                (r_rand.status_code, r_rand.text, len(r_rand.content), r_rand.headers.get("Content-Type")),
                f"404 parity mismatch on {p}: {(rp.status_code, rp.text)}"
            )

        # Public files + responses + robots/sitemap zero-"admin" check
        public_files = glob.glob(os.path.join(ROOT, "*.html")) + glob.glob(os.path.join(ROOT, "static", "**", "*.*"), recursive=True) + [os.path.join(ROOT, "sw.js"), os.path.join(ROOT, "manifest.json")]
        for fpath in public_files:
            if fpath.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".svg", ".ico")):
                continue
            txt = open(fpath, encoding="utf-8", errors="ignore").read().lower()
            assert_true("admin" not in txt, f"Found 'admin' string in public file: {fpath}")
        for ep in ["/robots.txt", "/sitemap.xml", "/api/firebase-config", "/api/razorpay-config"]:
            resp_txt = requests.get(f"{BASE}{ep}", headers={"X-Forwarded-For": "10.52.2.1"}, timeout=5).text.lower()
            assert_true("admin" not in resp_txt, f"Found 'admin' string in response of {ep}")
        print("[PASS] 3. Zero trace of 'admin' in public site & identical plain 404 parity on all probes and privileged APIs")

        # -----------------------------------------------------
        # 3. ESCALATION STEP BY STEP (DELAY -> CAPTCHA -> BLOCK) STRICTLY PER IP/DEVICE
        # -----------------------------------------------------
        esc_ip = "10.53.0.99"
        esc_ua = "HostileBot/1.0"
        # Trigger step-by-step escalation:
        # 1) decoy 'root' -> score 5 (slow delay >= 1.9s)
        requests.post(f"{BASE}/api/showroom/login", json={"showroom_id": "root", "password": "x"}, headers={"X-Forwarded-For": esc_ip, "User-Agent": esc_ua}, timeout=5)
        r_slow = requests.post(f"{BASE}/api/showroom/login", json={"showroom_id": "SHR-BLR-01", "password": "bad"}, headers={"X-Forwarded-For": esc_ip, "User-Agent": esc_ua}, timeout=5)
        assert_true(r_slow.elapsed.total_seconds() >= 1.9, f"Expected tarpit delay >=1.9s, got {r_slow.elapsed.total_seconds()}")
        # 2) honeypot hit -> score 9 -> next request hits Step 2 CAPTCHA gate (428)
        requests.post(f"{BASE}/api/showroom/login", json={"showroom_id": "test", "password": "x", "website": "bot"}, headers={"X-Forwarded-For": esc_ip, "User-Agent": esc_ua}, timeout=5)
        r_cap = requests.post(f"{BASE}/api/showroom/login", json={"showroom_id": "SHR-BLR-01", "password": "veera@123"}, headers={"X-Forwarded-For": esc_ip, "User-Agent": esc_ua}, timeout=5)
        assert_true(r_cap.status_code == 428 and r_cap.json().get("challenge_required"), f"Expected CAPTCHA gate 428, got {r_cap.status_code}")
        # 3) hostile probe -> score 12 (>= 10) -> Step 3 temporary IP+device block (429)
        requests.get(f"{BASE}/wp-admin", headers={"X-Forwarded-For": esc_ip, "User-Agent": esc_ua}, timeout=5)
        r_blk = requests.post(f"{BASE}/api/showroom/login", json={"showroom_id": "SHR-BLR-01", "password": "veera@123"}, headers={"X-Forwarded-For": esc_ip, "User-Agent": esc_ua}, timeout=5)
        assert_true(r_blk.status_code == 429, f"Expected IP+device block 429, got {r_blk.status_code}")
        # Verify legitimate user on DIFFERENT IP can STILL log into SHR-BLR-01!
        r_clean = requests.post(f"{BASE}/api/showroom/login", json={"showroom_id": "SHR-BLR-01", "password": "veera@123"}, headers={"X-Forwarded-For": "10.53.0.100", "User-Agent": "Mozilla/5.0"}, timeout=5)
        assert_true(r_clean.status_code == 200, "Target account should NEVER be locked for real users on clean IP!")
        print("[PASS] 4. Per-IP/device escalation (delay + block) verified without locking target accounts")

        # -----------------------------------------------------
        # 4. HIDDEN PRIVILEGED LOGIN + TOTP + POWERS + AUDIT LOG
        # -----------------------------------------------------
        ctrl_id = os.environ["CARZOO_CTRL_ID"]
        ctrl_pw = os.environ["CARZOO_CTRL_PASSWORD"]
        ctrl_totp = os.environ["CARZOO_CTRL_TOTP_SECRET"]

        op_sess = requests.Session()
        r_op1 = op_sess.post(f"{BASE}/api/buyer/login", json={"identifier": ctrl_id, "password": ctrl_pw}, headers={"X-Forwarded-For": "10.54.0.1"}, timeout=5)
        assert_true(r_op1.status_code == 200 and r_op1.json().get("step") == "mfa_required", f"Operator step1 failed: {r_op1.text}")
        totp_code = pyotp.TOTP(ctrl_totp).now()
        r_op2 = op_sess.post(f"{BASE}/api/_ctrl/mfa", json={"mfa_token": r_op1.json()["mfa_token"], "code": totp_code}, headers={"X-Forwarded-For": "10.54.0.1"}, timeout=5)
        assert_true(r_op2.status_code == 200 and "csrf_token" in r_op2.json(), f"TOTP verify failed: {r_op2.text}")
        csrf = r_op2.json()["csrf_token"]
        assert_true("HttpOnly" in r_op2.headers.get("Set-Cookie", ""), "Expected HttpOnly session cookie!")

        r_bundle = op_sess.get(f"{BASE}/api/_ctrl/console.js", headers={"X-Forwarded-For": "10.54.0.1"}, timeout=5)
        r_ov = op_sess.get(f"{BASE}/api/_ctrl/overview", headers={"X-Forwarded-For": "10.54.0.1"}, timeout=5)
        assert_true(r_bundle.status_code == 200 and "__CZ_OPEN_CTRL_CONSOLE" in r_bundle.text, "Lazy console bundle load failed")
        assert_true(r_ov.status_code == 200 and r_ov.json()["security"]["total_events"] >= 1, f"Overview bento invalid: {r_ov.text}")
        # Verify CSRF enforcement on mutations
        r_nocsrf = op_sess.post(f"{BASE}/api/_ctrl/users/customer/buy-pend/status", json={"action": "suspend", "reason": "test"}, headers={"X-Forwarded-For": "10.54.0.1"}, timeout=5)
        assert_true(r_nocsrf.status_code == 404, "Expected plain 404 when CSRF token missing")
        r_susp = op_sess.post(f"{BASE}/api/_ctrl/users/customer/buy-pend/status", json={"action": "suspend", "reason": "audit check"}, headers={"X-Forwarded-For": "10.54.0.1", "X-CSRF-Token": csrf}, timeout=5)
        assert_true(r_susp.status_code == 200, f"Valid CSRF action failed: {r_susp.text}")
        r_aud = op_sess.get(f"{BASE}/api/_ctrl/audit-logs", headers={"X-Forwarded-For": "10.54.0.1"}, timeout=5)
        assert_true(any(a["action"] == "suspend_customer" for a in r_aud.json().get("logs", [])), "Audit log missing!")
        print("[PASS] 5. Hidden TOTP login, lazy bundle, CSRF check, security summary, and audit logging verified")

        # Cleanup temp buyers
        conn = srv.get_db()
        conn.execute("DELETE FROM buyers WHERE id IN ('buy-pend', 'buy-susp');")
        conn.commit()
        conn.close()

        # -----------------------------------------------------
        # 5. 100 SIMULTANEOUS VEHICLE POST UPLOADS & ATOMIC PLAN QUOTA + EXIF STRIP + IDEMPOTENCY
        # -----------------------------------------------------
        # Create test showroom with strict max_listings=10 quota and test 100 simultaneous uploads
        test_sid = "SHR-CONC-TEST"
        conn = srv.get_db()
        conn.execute("DELETE FROM vehicles WHERE showroom_id = ?;", (test_sid,))
        conn.execute("DELETE FROM showroom_subscriptions WHERE showroom_id = ?;", (test_sid,))
        conn.execute("DELETE FROM idempotency_keys WHERE showroom_id = ?;", (test_sid,))
        conn.execute("DELETE FROM showrooms WHERE id = ?;", (test_sid,))
        conn.execute(
            "INSERT INTO showrooms (id, name, city, state, address, phone, whatsapp, email, password_hash, verified, status, created_at) VALUES (?, 'Conc Dealer', 'Chennai', 'TN', 'OMR', '+919999988888', '919999988888', 'conc@example.com', ?, 1, 'Active', '2026-01-01');",
            (test_sid, srv.hash_password("ConcPass#123")),
        )
        conn.execute(
            "INSERT INTO showroom_subscriptions (showroom_id, plan_code, plan_name, billing_cycle, price_inr, max_listings, status, started_at, renews_at, updated_at) VALUES (?, 'starter_10', 'Starter 10', 'Monthly', 125, 10, 'Active', '2026-01-01', '2026-02-01', '2026-01-01');",
            (test_sid,),
        )
        conn.commit()
        conn.close()

        conc_tok = srv.create_signed_token("showroom", test_sid, {"ver": 1})

        # Presign & upload JPEG with EXIF bytes to confirm EXIF stripping + worker queue
        img_buf = io.BytesIO()
        im = Image.new("RGB", (64, 64), color=(12, 34, 56))
        exif = Image.Exif()
        exif[0x010E] = "SecretGPSCameraInfo"
        im.save(img_buf, format="JPEG", exif=exif)
        pre = requests.post(f"{BASE}/api/uploads/presign", headers={"Authorization": f"Bearer {conc_tok}", "X-Forwarded-For": "10.55.0.1"}, timeout=5).json()
        up = requests.put(f"{BASE}{pre['upload_url']}", data=img_buf.getvalue(), headers={"Content-Type": "image/jpeg", "X-Forwarded-For": "10.55.0.1"}, timeout=5)
        assert_true(up.status_code == 200, f"Presigned upload failed: {up.text}")
        saved_rel = up.json()["url"].lstrip("/")
        saved_bytes = open(os.path.join(ROOT, saved_rel.replace("/", os.sep)), "rb").read()
        assert_true(b"SecretGPSCameraInfo" not in saved_bytes, "EXIF metadata was not stripped!")

        # Fire 100 simultaneous vehicle POSTs against 10-post quota!
        def fire_post(idx):
            ip_val = f"10.60.{idx // 250}.{(idx % 250) + 1}"
            sc = requests.post(
                f"{BASE}/api/showroom/vehicles",
                json={"brand": "TestBrand", "model": f"Model-{idx}", "price": 500000, "year": 2023, "km_driven": 10000},
                headers={"Authorization": f"Bearer {conc_tok}", "X-Forwarded-For": ip_val, "Idempotency-Key": f"idem-{idx}"},
                timeout=15,
            ).status_code
            return idx, sc

        with ThreadPoolExecutor(max_workers=100) as pool:
            outcomes = list(pool.map(fire_post, range(100)))

        statuses = [sc for _, sc in outcomes]
        winner_idx = next(idx for idx, sc in outcomes if sc == 201)
        created_count = statuses.count(201)
        rejected_count = statuses.count(409)
        assert_true(created_count == 10 and rejected_count == 90, f"Atomic limit failed! 201={created_count}, 409={rejected_count}, other={[s for s in statuses if s not in (201,409)]}")

        # Verify idempotency key prevents duplicate even on replay
        idem_resp = requests.post(
            f"{BASE}/api/showroom/vehicles",
            json={"brand": "TestBrand", "model": f"Model-{winner_idx}", "price": 500000, "year": 2023, "km_driven": 10000},
            headers={"Authorization": f"Bearer {conc_tok}", "X-Forwarded-For": "10.60.0.200", "Idempotency-Key": f"idem-{winner_idx}"},
            timeout=5,
        )
        assert_true(idem_resp.status_code == 201, f"Idempotency replay should return stored 201 cleanly, got {idem_resp.status_code}")

        # Cleanup temporary concurrent test records & uploaded test image
        conn = srv.get_db()
        conn.execute("DELETE FROM vehicles WHERE showroom_id = ?;", (test_sid,))
        conn.execute("DELETE FROM showroom_subscriptions WHERE showroom_id = ?;", (test_sid,))
        conn.execute("DELETE FROM idempotency_keys WHERE showroom_id = ?;", (test_sid,))
        conn.execute("DELETE FROM upload_presigns WHERE showroom_id = ?;", (test_sid,))
        conn.execute("DELETE FROM showrooms WHERE id = ?;", (test_sid,))
        conn.commit()
        conn.close()
        for fpath in [os.path.join(ROOT, saved_rel.replace("/", os.sep)), os.path.join(ROOT, saved_rel.replace(".jpg", "_thumb.jpg").replace("/", os.sep))]:
            try:
                if os.path.exists(fpath):
                    os.remove(fpath)
            except Exception:
                pass
        print("[PASS] 6. 100 simultaneous uploads strictly enforced 10-post atomic limit, idempotency, and EXIF stripping")

        # -----------------------------------------------------
        # 6. 1,000-ATTEMPT STATISTICAL TIMING PARITY BENCHMARK (3 x 1,000 = 3,000 interleaved calls)
        # -----------------------------------------------------
        cases = [
            ("unknown user", {"showroom_id": "SHR-UNKNOWN-999", "password": "SomePassword!1"}),
            ("known user, wrong password", {"showroom_id": "SHR-BLR-01", "password": "WrongPassword!1"}),
            ("both wrong", {"showroom_id": "SHR-NOPE-000", "password": "AlsoWrong!9"}),
        ]
        work_items = []
        for idx in range(1000):
            for c_idx, (label, payload) in enumerate(cases):
                work_items.append((idx * 3 + c_idx, label, payload))

        session = requests.Session()
        adapter = requests.adapters.HTTPAdapter(pool_connections=20, pool_maxsize=20)
        session.mount("http://", adapter)

        def run_timing_item(item):
            seq, label, payload = item
            ip_b = (seq // 250) + 1
            ip_c = (seq % 250) + 1
            s0 = time.perf_counter()
            r = session.post(
                f"{BASE}/api/showroom/login",
                json=payload,
                headers={"X-Forwarded-For": f"198.18.{ip_b}.{ip_c}", "User-Agent": "TimingBench/1.0"},
                timeout=10,
            )
            dt = (time.perf_counter() - s0) * 1000.0
            if r.status_code != 401:
                raise AssertionError(f"Timing call got {r.status_code}: {r.text}")
            return label, dt

        with ThreadPoolExecutor(max_workers=16) as pool:
            all_res = list(pool.map(run_timing_item, work_items))

        avgs = {}
        for label, _ in cases:
            latencies = [dt for lbl, dt in all_res if lbl == label]
            avg = sum(latencies) / len(latencies)
            avgs[label] = avg
            print(f"  Timing [{label}] n={len(latencies)}: avg={avg:.2f}ms, min={min(latencies):.2f}ms, max={max(latencies):.2f}ms")

        max_avg = max(avgs.values())
        min_avg = min(avgs.values())
        diff_pct = ((max_avg - min_avg) / min_avg) * 100.0
        assert_true(min_avg >= 580.0, f"Minimum login response floor too low: {min_avg:.2f}ms")
        assert_true(diff_pct <= 5.0, f"Timing variance exceeded 5%: {diff_pct:.2f}%")
        print(f"[PASS] 7. 3,000-request timing parity passed: variance={diff_pct:.2f}% (<= 5%), min_avg={min_avg:.2f}ms")

        # Reset rate_limits and test logs cleanly
        conn = srv.get_db()
        conn.execute("DELETE FROM rate_limits;")
        conn.execute("DELETE FROM security_risk_profiles;")
        conn.execute("DELETE FROM security_logs WHERE user_agent LIKE 'TimingBench%' OR user_agent LIKE 'AuditClient%' OR user_agent LIKE 'HostileBot%' OR user_agent LIKE 'ProbeTester%';")
        conn.execute("DELETE FROM ctrl_audit_logs WHERE reason IN ('test', 'audit check') OR action = 'suspend_customer' AND target_id = 'buy-pend';")
        conn.commit()
        conn.close()
        print("\nALL HARDENING & CONCURRENCY ACCEPTANCE CHECKS PASSED!")
    finally:
        httpd.close()


if __name__ == "__main__":
    main()
