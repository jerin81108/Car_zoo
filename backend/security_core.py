"""
CarZoo Security Core Module
Provides Argon2id password hashing, dummy-hash timing equalization, non-busy-wait
response timing floor, constant-time token checks, RFC 6238 TOTP, decoy/honeypot/probe
risk escalation, opaque privileged sessions, signed URLs, and optional Redis caching.
"""

import os
import re
import time
import json
import hmac
import hashlib
import secrets
import threading
from datetime import datetime, timedelta
from collections import OrderedDict
from flask import Response, request

from argon2 import PasswordHasher, Type
from argon2.exceptions import VerifyMismatchError, VerificationError, InvalidHashError
from werkzeug.security import check_password_hash
import pyotp

try:
    import redis as redis_lib
except ImportError:
    redis_lib = None


# OWASP-aligned Argon2id configuration (~50ms per hash verify on server hardware)
ARGON2_HASHER = PasswordHasher(
    time_cost=2,
    memory_cost=19456,
    parallelism=1,
    hash_len=32,
    salt_len=16,
    type=Type.ID,
)

# Pre-computed dummy Argon2id hash so unknown accounts run identical CPU work
_DUMMY_ARGON2_HASH = ARGON2_HASHER.hash("CarZoo$Dummy#Verification_Constant_Work_2026!")

DECOY_IDENTIFIERS = frozenset({
    "admin", "root", "administrator", "test", "sysadmin", "superuser"
})

HOSTILE_PROBE_PATHS = frozenset({
    "/admin", "/wp-admin", "/login.php", "/.env", "/phpmyadmin",
    "/wp-login.php", "/administrator", "/admin.php", "/.git", "/.git/config",
    "/config.php", "/xmlrpc.php", "/server-status"
})

GENERIC_LOGIN_FAILURE_BODY = '{"error":"Invalid ID or password"}'
NEUTRAL_EMAIL_RESPONSE_BODY = '{"success":true,"message":"If this is valid, you\'ll receive an email"}'
PLAIN_404_BODY = "Not Found"


def make_generic_login_failure() -> Response:
    """Identical byte-for-byte 401 failure response across all login failure modes."""
    return Response(GENERIC_LOGIN_FAILURE_BODY, status=401, mimetype="application/json")


def make_neutral_email_response(status: int = 200) -> Response:
    """Neutral anti-enumeration response for signup, forgot-password, and handle check."""
    return Response(NEUTRAL_EMAIL_RESPONSE_BODY, status=status, mimetype="application/json")


def make_plain_404() -> Response:
    """Identical plain 404 response returned for random URLs, probes, and unauthorized privileged routes."""
    return Response(PLAIN_404_BODY, status=404, mimetype="text/plain")


def constant_time_equals(a: str, b: str) -> bool:
    """Constant-time string comparison for tokens, signatures, and secrets."""
    if a is None or b is None:
        return False
    return hmac.compare_digest(str(a).encode("utf-8"), str(b).encode("utf-8"))


def hash_password(pwd: str) -> str:
    """Hash password with Argon2id."""
    return ARGON2_HASHER.hash(str(pwd or ""))


def verify_dummy_password(pwd: str) -> bool:
    """Execute identical Argon2id work against the pre-computed dummy hash."""
    try:
        ARGON2_HASHER.verify(_DUMMY_ARGON2_HASH, str(pwd or "dummy"))
    except Exception:
        pass
    return False


def verify_password(stored_hash: str, pwd: str) -> bool:
    """Verify password with Argon2id (equal work on empty/legacy hashes)."""
    candidate = str(pwd or "")
    if not stored_hash or not candidate:
        verify_dummy_password(candidate)
        return False
    if stored_hash.startswith("$argon2"):
        try:
            return bool(ARGON2_HASHER.verify(stored_hash, candidate))
        except (VerifyMismatchError, VerificationError, InvalidHashError):
            return False
    # Legacy PBKDF2/scrypt fallback executes dummy Argon2id work so timing stays equal
    verify_dummy_password(candidate)
    if stored_hash.startswith(("pbkdf2:", "scrypt:")):
        return check_password_hash(stored_hash, candidate)
    return False


def needs_password_rehash(stored_hash: str) -> bool:
    if not stored_hash or not stored_hash.startswith("$argon2id$"):
        return True
    try:
        return ARGON2_HASHER.check_needs_rehash(stored_hash)
    except Exception:
        return True


def enforce_login_timing(start_perf: float, extra_delay_ms: int = 0) -> None:
    """
    Enforce a minimum response floor (default 600ms + 0-100ms random jitter)
    using a non-busy kernel timer wait so threads remain free under Waitress.
    """
    min_ms = max(0, int(os.environ.get("CARZOO_LOGIN_MIN_MS", "600")))
    jitter_ms = max(0, int(os.environ.get("CARZOO_LOGIN_JITTER_MS", "100")))
    jitter = secrets.randbelow(jitter_ms + 1) if jitter_ms > 0 else 0
    target_sec = (min_ms + jitter + max(0, extra_delay_ms)) / 1000.0
    remaining = target_sec - (time.perf_counter() - start_perf)
    if remaining > 0:
        threading.Event().wait(remaining)


def verify_totp_code(secret: str, code: str) -> bool:
    """Verify 6-digit RFC 6238 TOTP code with +/- 1 step skew window."""
    if not secret or not code:
        return False
    clean_code = re.sub(r"\s+", "", str(code))
    if not re.fullmatch(r"\d{6}", clean_code):
        return False
    try:
        totp = pyotp.TOTP(secret.strip())
        # Compute adjacent window codes cleanly in constant time
        now = time.time()
        matched = False
        for offset in (-30, 0, 30):
            expected = totp.at(now + offset)
            if constant_time_equals(expected, clean_code):
                matched = True
        return matched
    except Exception:
        return False


def get_client_ip() -> str:
    if os.environ.get("CARZOO_TRUST_PROXY", "0") == "1":
        forwarded = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        if forwarded:
            return forwarded[:64]
    return (request.remote_addr or "local")[:64]


def get_device_fp() -> str:
    explicit = (request.headers.get("X-Device-ID") or "").strip()
    ua = (request.headers.get("User-Agent") or "")[:200]
    lang = (request.headers.get("Accept-Language") or "")[:64]
    raw = explicit or f"{ua}|{lang}"
    return hashlib.sha256(raw.encode("utf-8", errors="ignore")).hexdigest()[:16]


def sanitize_text(val, max_len: int = 250) -> str:
    if val is None:
        return ""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", str(val))
    return cleaned.strip()[:max_len]


def is_valid_email(email: str) -> bool:
    if not email or len(email) > 120:
        return False
    return bool(re.fullmatch(r"[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+", email))


def is_decoy_identifier(identifier: str) -> bool:
    norm = sanitize_text(identifier, 120).lower()
    if norm in DECOY_IDENTIFIERS:
        return True
    if "@" in norm and norm.split("@", 1)[0] in DECOY_IDENTIFIERS:
        return True
    return False


def is_hostile_probe_path(path: str) -> bool:
    norm = (path or "").strip().lower().rstrip("/") or "/"
    if norm in HOSTILE_PROBE_PATHS:
        return True
    if norm.startswith(("/admin/", "/wp-admin/", "/phpmyadmin/", "/.git/", "/.env")):
        return True
    if norm.endswith((".php", ".env", ".bak", ".sql", ".ini")):
        return True
    return False


def record_security_event(conn, ip: str, device_fp: str, user_agent: str, path: str,
                          decoy_hit: str, risk_delta: int, action_taken: str) -> int:
    """Persist security event and update per-(ip, device_fp) risk score."""
    now_ts = time.time()
    now_iso = datetime.utcnow().isoformat()
    profile_key = f"{ip}|{device_fp}"
    cursor = conn.cursor()

    cursor.execute(
        "SELECT risk_score, blocked_until, last_event_ts FROM security_risk_profiles WHERE profile_key = ?;",
        (profile_key,)
    )
    row = cursor.fetchone()
    current_score = 0
    blocked_until = 0.0
    if row:
        # Decay score after 15 minutes of inactivity
        if (now_ts - float(row["last_event_ts"] or 0)) < 900:
            current_score = int(row["risk_score"] or 0)
            blocked_until = float(row["blocked_until"] or 0.0)

    new_score = max(0, current_score + int(risk_delta))
    if new_score >= 10:
        blocked_until = max(blocked_until, now_ts + 900)  # 15-minute temporary IP+device block

    cursor.execute(
        """
        INSERT INTO security_risk_profiles (profile_key, ip, device_fp, risk_score, blocked_until, last_event_ts)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(profile_key) DO UPDATE SET
            risk_score = excluded.risk_score,
            blocked_until = excluded.blocked_until,
            last_event_ts = excluded.last_event_ts;
        """,
        (profile_key, ip, device_fp, new_score, blocked_until, now_ts)
    )

    cursor.execute(
        """
        INSERT INTO security_logs (created_at, ip, device_fp, user_agent, path, decoy_hit, risk_score, action_taken)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        """,
        (now_iso, ip[:64], device_fp[:32], sanitize_text(user_agent, 200),
         sanitize_text(path, 200), sanitize_text(decoy_hit, 120), new_score, sanitize_text(action_taken, 80))
    )
    conn.commit()
    return new_score


def get_risk_escalation(conn, ip: str, device_fp: str) -> tuple:
    """
    Evaluate step-by-step escalation strictly per (IP, device_fp) — never per account:
      - score >= 10 / active block -> ('blocked', 0)
      - score >= 6                 -> ('captcha', 1500)
      - score >= 3                 -> ('slow', 1500)
      - else                       -> ('ok', 0)
    """
    now_ts = time.time()
    profile_key = f"{ip}|{device_fp}"
    cursor = conn.cursor()
    cursor.execute(
        "SELECT risk_score, blocked_until, last_event_ts FROM security_risk_profiles WHERE profile_key = ?;",
        (profile_key,)
    )
    row = cursor.fetchone()
    if not row:
        return ("ok", 0)
    blocked_until = float(row["blocked_until"] or 0.0)
    if blocked_until > now_ts:
        return ("blocked", int(blocked_until - now_ts))
    if (now_ts - float(row["last_event_ts"] or 0)) >= 900:
        return ("ok", 0)
    score = int(row["risk_score"] or 0)
    if score >= 10:
        return ("blocked", 900)
    if score >= 6:
        return ("captcha", 1500)
    if score >= 3:
        return ("slow", 1500)
    return ("ok", 0)


def sign_scoped_payload(signing_secret: bytes, scope: str, data: dict, ttl_seconds: int = 300) -> str:
    """Create a short-lived HMAC-SHA256 signed token for URLs or CAPTCHA challenges."""
    import base64
    payload = dict(data)
    payload["scp"] = scope
    payload["exp"] = int(time.time()) + int(ttl_seconds)
    raw = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    body = base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")
    sig = hmac.new(signing_secret, body.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{body}.{sig}"


def verify_scoped_payload(signing_secret: bytes, token: str, expected_scope: str):
    """Verify HMAC-SHA256 scoped token in constant time."""
    import base64
    if not token or "." not in token:
        return None
    body, sig = token.rsplit(".", 1)
    expected_sig = hmac.new(signing_secret, body.encode("ascii"), hashlib.sha256).hexdigest()
    if not constant_time_equals(sig, expected_sig):
        return None
    try:
        pad = "=" * ((4 - len(body) % 4) % 4)
        payload = json.loads(base64.urlsafe_b64decode(body + pad).decode("utf-8"))
    except Exception:
        return None
    if payload.get("scp") != expected_scope:
        return None
    if int(payload.get("exp", 0)) < int(time.time()):
        return None
    return payload


def issue_challenge(signing_secret: bytes) -> dict:
    """Issue a lightweight HMAC-signed math challenge for flagged IPs at escalation step 2."""
    a = secrets.randbelow(18) + 3
    b = secrets.randbelow(18) + 3
    tok = sign_scoped_payload(
        signing_secret,
        "captcha_math",
        {"ans": str(a + b), "nonce": secrets.token_hex(6)},
        ttl_seconds=180,
    )
    return {"challenge_token": tok, "prompt": f"Solve to continue: {a} + {b} = ?"}


def verify_challenge(signing_secret: bytes, challenge_token: str, answer: str) -> bool:
    payload = verify_scoped_payload(signing_secret, challenge_token, "captcha_math")
    if not payload:
        return False
    return constant_time_equals(str(payload.get("ans", "")), sanitize_text(answer, 16))


def create_ctrl_session(conn, operator_id: str, ip: str, user_agent: str, ttl_seconds: int = 28800) -> tuple:
    """Create a stateful HttpOnly privileged session + CSRF secret."""
    raw_sid = secrets.token_urlsafe(32)
    sid_hash = hashlib.sha256(raw_sid.encode("utf-8")).hexdigest()
    csrf_token = secrets.token_hex(24)
    now = datetime.utcnow()
    expires = now + timedelta(seconds=ttl_seconds)
    conn.execute(
        """
        INSERT INTO ctrl_sessions (sid_hash, operator_id, csrf_token, ip, user_agent, created_at, expires_at, revoked)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0);
        """,
        (sid_hash, operator_id, csrf_token, ip[:64], sanitize_text(user_agent, 200),
         now.isoformat(), expires.isoformat())
    )
    conn.commit()
    return raw_sid, csrf_token


def get_valid_ctrl_session(conn, raw_sid: str, require_csrf: bool = False, header_csrf: str = ""):
    if not raw_sid:
        return None
    sid_hash = hashlib.sha256(raw_sid.encode("utf-8")).hexdigest()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT s.*, o.role, o.status AS op_status
        FROM ctrl_sessions s
        JOIN ctrl_operators o ON s.operator_id = o.id
        WHERE s.sid_hash = ? AND s.revoked = 0;
        """,
        (sid_hash,)
    )
    row = cursor.fetchone()
    if not row or row["op_status"] != "Active" or row["role"] != "ctrl":
        return None
    try:
        if datetime.fromisoformat(row["expires_at"]) <= datetime.utcnow():
            return None
    except Exception:
        return None
    if require_csrf:
        if not constant_time_equals(row["csrf_token"], header_csrf or ""):
            return None
    return dict(row)


def record_ctrl_audit(conn, actor_id: str, action: str, target_type: str, target_id: str,
                      reason: str, details: dict, ip: str) -> None:
    conn.execute(
        """
        INSERT INTO ctrl_audit_logs (actor_id, action, target_type, target_id, reason, details_json, ip, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        """,
        (
            actor_id,
            sanitize_text(action, 80),
            sanitize_text(target_type, 40),
            sanitize_text(target_id, 80),
            sanitize_text(reason, 300),
            json.dumps(details or {}, separators=(",", ":")),
            ip[:64],
            datetime.utcnow().isoformat(),
        )
    )
    conn.commit()


class CacheAdapter:
    """
    Hot-read & Pub/Sub cache adapter supporting Redis when REDIS_URL is configured,
    with circuit-breaker timeouts and thread-safe LRU TTL fallback in memory.
    """

    def __init__(self, max_items: int = 512):
        self._lock = threading.Lock()
        self._mem = OrderedDict()
        self._max_items = max_items
        self._redis_client = None
        self._redis_retry_after = 0.0

    def _get_redis(self):
        redis_url = os.environ.get("REDIS_URL", "").strip()
        if not redis_url or redis_lib is None:
            return None
        now = time.time()
        if now < self._redis_retry_after:
            return None
        if self._redis_client is None:
            try:
                self._redis_client = redis_lib.from_url(
                    redis_url, socket_connect_timeout=0.4, socket_timeout=0.4, decode_responses=True
                )
            except Exception:
                self._redis_retry_after = now + 30.0
                return None
        return self._redis_client

    def get_json(self, key: str):
        r = self._get_redis()
        if r is not None:
            try:
                raw = r.get(key)
                if raw is not None:
                    return json.loads(raw)
            except Exception:
                self._redis_retry_after = time.time() + 30.0
        now = time.time()
        with self._lock:
            entry = self._mem.get(key)
            if not entry:
                return None
            exp, val = entry
            if exp <= now:
                self._mem.pop(key, None)
                return None
            self._mem.move_to_end(key)
            return val

    def set_json(self, key: str, value, ttl_seconds: int = 20) -> None:
        r = self._get_redis()
        if r is not None:
            try:
                r.setex(key, ttl_seconds, json.dumps(value))
            except Exception:
                self._redis_retry_after = time.time() + 30.0
        with self._lock:
            self._mem[key] = (time.time() + ttl_seconds, value)
            self._mem.move_to_end(key)
            while len(self._mem) > self._max_items:
                self._mem.popitem(last=False)

    def invalidate_prefix(self, prefix: str) -> None:
        r = self._get_redis()
        if r is not None:
            try:
                for k in r.scan_iter(match=f"{prefix}*", count=100):
                    r.delete(k)
            except Exception:
                self._redis_retry_after = time.time() + 30.0
        with self._lock:
            for k in [k for k in self._mem if k.startswith(prefix)]:
                self._mem.pop(k, None)

    def publish_channel(self, channel: str, payload: dict) -> bool:
        r = self._get_redis()
        if r is None:
            return False
        try:
            r.publish(channel, json.dumps(payload))
            return True
        except Exception:
            self._redis_retry_after = time.time() + 30.0
            return False

    def backend_mode(self) -> str:
        return "redis" if self._get_redis() is not None else "local_memory"

    def check_rate_limit(self, key: str, max_requests: int, window_seconds: int) -> bool:
        """
        Thread-safe sliding/fixed-window rate limiter using Redis INCR+EXPIRE when configured,
        falling back gracefully to a fast bounded in-memory sliding window.
        Returns True if request is allowed, False if limit exceeded.
        """
        r = self._get_redis()
        if r is not None:
            try:
                rl_key = f"rl:{key}"
                pipe = r.pipeline()
                pipe.incr(rl_key)
                pipe.ttl(rl_key)
                count, ttl = pipe.execute()
                if ttl is None or ttl < 0:
                    r.expire(rl_key, window_seconds)
                return int(count) <= int(max_requests)
            except Exception:
                self._redis_retry_after = time.time() + 30.0

        now = time.time()
        with self._lock:
            if not hasattr(self, "_rl_buckets"):
                self._rl_buckets = OrderedDict()
            raw = self._rl_buckets.get(key, [])
            bucket = [ts for ts in raw if (now - ts) < window_seconds]
            if len(bucket) >= max_requests:
                self._rl_buckets[key] = bucket
                self._rl_buckets.move_to_end(key)
                return False
            bucket.append(now)
            self._rl_buckets[key] = bucket
            self._rl_buckets.move_to_end(key)
            while len(self._rl_buckets) > 4096:
                self._rl_buckets.popitem(last=False)
            return True


HOT_CACHE = CacheAdapter()
