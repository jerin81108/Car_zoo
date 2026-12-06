import os
import sys
import json
import sqlite3
import uuid
import hashlib
import hmac
import base64
import secrets
import socket
import time
import re
from collections import defaultdict
from datetime import datetime
from functools import wraps
from urllib.parse import urlparse
from flask import Flask, request, jsonify, send_from_directory, redirect, g
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash

try:
    import firebase_admin
    from firebase_admin import credentials as firebase_credentials, auth as firebase_auth
except ImportError:
    firebase_admin = None
    firebase_credentials = None
    firebase_auth = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)
STATIC_DIR = os.path.join(ROOT_DIR, 'static')
UPLOADS_DIR = os.path.join(STATIC_DIR, 'uploads')
DB_PATH = os.path.join(BASE_DIR, 'carzoo.db')
SECRET_KEY_PATH = os.path.join(BASE_DIR, '.secret_key')
DEFAULT_FIREBASE_SA_PATH = os.path.join(BASE_DIR, 'firebase-service-account.json')
FIREBASE_WEB_CONFIG_PATH = os.path.join(BASE_DIR, 'firebase-web-config.json')

os.makedirs(UPLOADS_DIR, exist_ok=True)

app = Flask(__name__, static_folder=STATIC_DIR)
app.config['MAX_CONTENT_LENGTH'] = 6 * 1024 * 1024  # 6 MB max request payload

# Restrict CORS to known local/mobile app origins (override via CARZOO_ALLOWED_ORIGINS comma-separated env var)
_raw_origins = os.environ.get('CARZOO_ALLOWED_ORIGINS', '').strip()
if _raw_origins:
    _cors_origins = [o.strip() for o in _raw_origins.split(',') if o.strip()]
else:
    _cors_origins = [
        re.compile(r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"),
        re.compile(r"^http://192\.168\.\d{1,3}\.\d{1,3}(:\d+)?$"),
        re.compile(r"^http://10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$"),
        re.compile(r"^http://172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}(:\d+)?$"),
        "https://localhost",
        "capacitor://localhost"
    ]
CORS(app, resources={r"/api/*": {"origins": _cors_origins}})

# -------------------------------------------------------------
# SECURITY HELPERS (PASSWORD HASHING, HMAC TOKENS, FIREBASE, RATE LIMIT)
# -------------------------------------------------------------
def _get_signing_secret() -> bytes:
    env_secret = os.environ.get('CARZOO_SECRET_KEY', '').strip()
    if env_secret:
        return env_secret.encode('utf-8')
    if os.path.isfile(SECRET_KEY_PATH):
        try:
            with open(SECRET_KEY_PATH, 'r', encoding='utf-8') as f:
                val = f.read().strip()
                if len(val) >= 32:
                    return val.encode('utf-8')
        except Exception:
            pass
    generated = secrets.token_hex(32)
    try:
        with open(SECRET_KEY_PATH, 'w', encoding='utf-8') as f:
            f.write(generated)
    except Exception:
        pass
    return generated.encode('utf-8')


_SIGNING_SECRET = _get_signing_secret()


def init_firebase() -> bool:
    """Initialize Firebase Admin SDK once from env var or gitignored service account file."""
    if firebase_admin is None:
        return False
    if firebase_admin._apps:
        return True

    sa_json_env = os.environ.get('FIREBASE_SERVICE_ACCOUNT_JSON', '').strip()
    sa_path = (
        os.environ.get('FIREBASE_SERVICE_ACCOUNT_PATH', '').strip()
        or os.environ.get('GOOGLE_APPLICATION_CREDENTIALS', '').strip()
        or DEFAULT_FIREBASE_SA_PATH
    )
    try:
        if sa_json_env:
            cred = firebase_credentials.Certificate(json.loads(sa_json_env))
            firebase_admin.initialize_app(cred)
            return True
        if sa_path and os.path.isfile(sa_path):
            cred = firebase_credentials.Certificate(sa_path)
            firebase_admin.initialize_app(cred)
            return True
    except Exception as exc:
        print(f"[CarZoo Security] Firebase Admin init warning: {exc}")
    return False


FIREBASE_READY = init_firebase()


def get_firebase_web_config() -> dict:
    """Return public Firebase Web SDK configuration from env or backend/firebase-web-config.json."""
    cfg = {
        'apiKey': os.environ.get('FIREBASE_API_KEY', '').strip(),
        'authDomain': os.environ.get('FIREBASE_AUTH_DOMAIN', 'carzo-70b57.firebaseapp.com').strip(),
        'projectId': os.environ.get('FIREBASE_PROJECT_ID', 'carzo-70b57').strip(),
        'storageBucket': os.environ.get('FIREBASE_STORAGE_BUCKET', 'carzo-70b57.firebasestorage.app').strip(),
        'messagingSenderId': os.environ.get('FIREBASE_MESSAGING_SENDER_ID', '').strip(),
        'appId': os.environ.get('FIREBASE_APP_ID', '').strip(),
    }
    if os.path.isfile(FIREBASE_WEB_CONFIG_PATH):
        try:
            with open(FIREBASE_WEB_CONFIG_PATH, 'r', encoding='utf-8') as f:
                file_cfg = json.load(f)
                if isinstance(file_cfg, dict):
                    for k, v in file_cfg.items():
                        if v and not cfg.get(k):
                            cfg[k] = str(v).strip()
        except Exception:
            pass
    configured = bool(
        cfg['apiKey']
        and cfg['appId']
        and not cfg['apiKey'].startswith('YOUR_')
        and not cfg['appId'].startswith('YOUR_')
    )
    return {'configured': configured, 'config': cfg, 'admin_ready': FIREBASE_READY}


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b'=').decode('ascii')


def _b64url_decode(val: str) -> bytes:
    pad = '=' * ((4 - len(val) % 4) % 4)
    return base64.urlsafe_b64decode(val + pad)


def create_signed_token(role: str, subject_id: str, extra: dict = None, ttl_seconds: int = 86400 * 7) -> str:
    now = int(time.time())
    payload = {
        'role': role,
        'sub': subject_id,
        'iat': now,
        'exp': now + ttl_seconds,
        'jti': secrets.token_hex(8)
    }
    if extra:
        payload.update(extra)
    body = _b64url_encode(json.dumps(payload, separators=(',', ':')).encode('utf-8'))
    sig = _b64url_encode(hmac.new(_SIGNING_SECRET, body.encode('ascii'), hashlib.sha256).digest())
    return f"czs.{body}.{sig}"


def verify_signed_token(token: str, expected_role: str = None):
    if not token or not token.startswith('czs.'):
        return None
    parts = token.split('.')
    if len(parts) != 3:
        return None
    _, body, sig = parts
    expected_sig = _b64url_encode(hmac.new(_SIGNING_SECRET, body.encode('ascii'), hashlib.sha256).digest())
    if not hmac.compare_digest(sig, expected_sig):
        return None
    try:
        payload = json.loads(_b64url_decode(body).decode('utf-8'))
    except Exception:
        return None
    if int(payload.get('exp', 0)) < int(time.time()):
        return None
    if expected_role and payload.get('role') != expected_role:
        return None
    return payload


def _extract_bearer_token() -> str:
    auth_header = request.headers.get('Authorization', '').strip()
    if auth_header.lower().startswith('bearer '):
        return auth_header[7:].strip()
    return ''


def verify_firebase_id_token(id_token: str, require_verified: bool = True):
    """Verify a Firebase ID token via firebase-admin and optionally enforce email/phone verification."""
    if not init_firebase() or firebase_auth is None:
        return None, ('FIREBASE_UNAVAILABLE', 'Firebase Admin SDK is not configured on the server.', 503)
    if not id_token:
        return None, ('MISSING_TOKEN', 'Authentication token is required.', 401)
    try:
        decoded = firebase_auth.verify_id_token(id_token, check_revoked=True)
    except firebase_auth.RevokedIdTokenError:
        return None, ('TOKEN_REVOKED', 'Session has been revoked. Please sign in again.', 401)
    except firebase_auth.ExpiredIdTokenError:
        return None, ('TOKEN_EXPIRED', 'Session expired. Please sign in again.', 401)
    except Exception:
        return None, ('INVALID_TOKEN', 'Invalid or malformed authentication token.', 401)

    email = (decoded.get('email') or '').strip().lower()
    email_verified = bool(decoded.get('email_verified'))
    phone_number = (decoded.get('phone_number') or '').strip()
    phone_verified = bool(phone_number)

    if require_verified and not (email_verified or phone_verified):
        return None, (
            'VERIFICATION_REQUIRED',
            'Please verify your email address (check your inbox link) or verify via Phone OTP before continuing.',
            403
        )

    return {
        'uid': decoded.get('uid'),
        'email': email,
        'email_verified': email_verified,
        'phone_number': phone_number,
        'phone_verified': phone_verified,
        'name': (decoded.get('name') or '').strip(),
        'auth_time': int(decoded.get('auth_time') or 0),
        'provider': (decoded.get('firebase') or {}).get('sign_in_provider', '')
    }, None


def _is_safe_url(url: str, allow_relative_static: bool = True) -> bool:
    if not url:
        return True
    u = str(url).strip()
    if allow_relative_static and u.startswith('/static/'):
        return '..' not in u
    try:
        parsed = urlparse(u)
        return parsed.scheme in ('http', 'https') and bool(parsed.netloc)
    except Exception:
        return False


_RATE_LIMIT_BUCKETS = defaultdict(list)


def rate_limit(max_requests: int = 20, window_seconds: int = 60):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            if os.environ.get('CARZOO_TRUST_PROXY', '0') == '1':
                client_ip = request.headers.get('X-Forwarded-For', request.remote_addr or 'local').split(',')[0].strip()
            else:
                client_ip = request.remote_addr or 'local'
            key = f"{fn.__name__}:{client_ip}"
            now = time.time()
            try:
                conn = get_db()
                cursor = conn.cursor()
                cursor.execute("SELECT timestamps_json FROM rate_limits WHERE key = ?;", (key,))
                row = cursor.fetchone()
                raw_ts = json.loads(row['timestamps_json']) if row else []
                bucket = [ts for ts in raw_ts if now - ts < window_seconds]
                if len(bucket) >= max_requests:
                    cursor.execute(
                        "INSERT INTO rate_limits (key, timestamps_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET timestamps_json = excluded.timestamps_json;",
                        (key, json.dumps(bucket))
                    )
                    conn.commit()
                    conn.close()
                    return jsonify({'error': 'Too many requests. Please wait a moment and try again.'}), 429
                bucket.append(now)
                cursor.execute(
                    "INSERT INTO rate_limits (key, timestamps_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET timestamps_json = excluded.timestamps_json;",
                    (key, json.dumps(bucket))
                )
                conn.commit()
                conn.close()
            except Exception:
                bucket = [ts for ts in _RATE_LIMIT_BUCKETS[key] if now - ts < window_seconds]
                if len(bucket) >= max_requests:
                    _RATE_LIMIT_BUCKETS[key] = bucket
                    return jsonify({'error': 'Too many requests. Please wait a moment and try again.'}), 429
                bucket.append(now)
                _RATE_LIMIT_BUCKETS[key] = bucket
            return fn(*args, **kwargs)
        return wrapper
    return decorator


@app.after_request
def apply_security_headers(response):
    response.headers.setdefault('X-Content-Type-Options', 'nosniff')
    response.headers.setdefault('X-Frame-Options', 'SAMEORIGIN')
    response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.headers.setdefault('Permissions-Policy', 'geolocation=(), microphone=()')
    if request.is_secure:
        response.headers.setdefault('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    return response


# -------------------------------------------------------------
# DATABASE SETUP & INITIAL SEEDING
# -------------------------------------------------------------
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(pwd: str) -> str:
    return generate_password_hash(pwd, method='pbkdf2:sha256')


def verify_password(stored_hash: str, pwd: str) -> bool:
    if not stored_hash or not pwd:
        return False
    if stored_hash.startswith('pbkdf2:') or stored_hash.startswith('scrypt:'):
        return check_password_hash(stored_hash, pwd)
    legacy_sha = hashlib.sha256(pwd.encode('utf-8')).hexdigest()
    return hmac.compare_digest(stored_hash, legacy_sha)


def _match_showroom_by_firebase(cursor, fb_user: dict):
    """Find a pre-verified showroom matching a verified Firebase user (by UID, verified email, or verified phone)."""
    cursor.execute("SELECT * FROM showrooms WHERE firebase_uid = ? AND verified = 1;", (fb_user['uid'],))
    row = cursor.fetchone()
    if row:
        return row
    if fb_user.get('email_verified') and fb_user.get('email'):
        cursor.execute(
            "SELECT * FROM showrooms WHERE LOWER(TRIM(email)) = LOWER(?) AND verified = 1;",
            (fb_user['email'],)
        )
        row = cursor.fetchone()
        if row:
            return row
    if fb_user.get('phone_verified') and fb_user.get('phone_number'):
        fb_digits = normalize_buyer_phone(fb_user['phone_number'])
        if len(fb_digits) >= 10:
            cursor.execute("SELECT * FROM showrooms WHERE verified = 1;")
            for candidate in cursor.fetchall():
                if normalize_buyer_phone(candidate['phone']) == fb_digits:
                    return candidate
    return None


def require_showroom_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            return jsonify({'error': 'Authentication required. Please log in to the Showroom Console.'}), 401

        payload = verify_signed_token(token, expected_role='showroom')
        if payload:
            conn = get_db()
            cursor = conn.cursor()
            cursor.execute("SELECT id, verified, COALESCE(token_version, 1) AS token_version FROM showrooms WHERE id = ?;", (payload['sub'],))
            row = cursor.fetchone()
            conn.close()
            if not row or not row['verified']:
                return jsonify({'error': 'Showroom account not found or not verified.'}), 403
            if int(payload.get('ver', 1)) != int(row['token_version'] or 1):
                return jsonify({'error': 'Session expired or revoked. Please log in again.'}), 401
            g.auth_showroom_id = row['id']
            return fn(*args, **kwargs)

        fb_user, err = verify_firebase_id_token(token, require_verified=True)
        if err:
            code, msg, status = err
            return jsonify({'error': msg, 'code': code}), status

        conn = get_db()
        cursor = conn.cursor()
        row = _match_showroom_by_firebase(cursor, fb_user)
        conn.close()
        if not row:
            return jsonify({'error': 'No verified showroom account is linked to this Firebase user.'}), 403
        g.auth_showroom_id = row['id']
        return fn(*args, **kwargs)
    return wrapper


def require_buyer_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            return jsonify({'error': 'Authentication required. Please log in as a Buyer.'}), 401

        payload = verify_signed_token(token, expected_role='buyer')
        if payload:
            conn = get_db()
            cursor = conn.cursor()
            cursor.execute("SELECT id, COALESCE(token_version, 1) AS token_version FROM buyers WHERE id = ?;", (payload['sub'],))
            row = cursor.fetchone()
            conn.close()
            if not row:
                return jsonify({'error': 'Buyer account not found.'}), 404
            if int(payload.get('ver', 1)) != int(row['token_version'] or 1):
                return jsonify({'error': 'Session expired or revoked. Please log in again.'}), 401
            g.auth_buyer_id = row['id']
            g.auth_firebase_user = None
            return fn(*args, **kwargs)

        fb_user, err = verify_firebase_id_token(token, require_verified=True)
        if err:
            code, msg, status = err
            return jsonify({'error': msg, 'code': code}), status

        conn = get_db()
        cursor = conn.cursor()
        row = _find_buyer_for_firebase(cursor, fb_user)
        conn.close()
        if not row:
            return jsonify({'error': 'Buyer profile not found for this verified account.'}), 404
        g.auth_buyer_id = row['id']
        g.auth_firebase_user = fb_user
        return fn(*args, **kwargs)
    return wrapper


def require_any_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            return jsonify({'error': 'Authentication required.'}), 401
        if verify_signed_token(token) is not None:
            return fn(*args, **kwargs)
        fb_user, err = verify_firebase_id_token(token, require_verified=True)
        if err:
            code, msg, status = err
            return jsonify({'error': msg, 'code': code}), status
        g.auth_firebase_user = fb_user
        return fn(*args, **kwargs)
    return wrapper

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # Showrooms table (Verified showroom accounts only)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS showrooms (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        city TEXT NOT NULL,
        state TEXT NOT NULL,
        address TEXT NOT NULL,
        phone TEXT NOT NULL,
        whatsapp TEXT NOT NULL,
        email TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        rating REAL DEFAULT 4.8,
        reviews_count INTEGER DEFAULT 150,
        verified INTEGER DEFAULT 1,
        logo_url TEXT,
        image_url TEXT,
        created_at TEXT,
        firebase_uid TEXT,
        email_verified INTEGER DEFAULT 0,
        phone_verified INTEGER DEFAULT 0,
        token_version INTEGER DEFAULT 1
    );
    """)
    cursor.execute("PRAGMA table_info(showrooms);")
    showroom_cols = {r[1] for r in cursor.fetchall()}
    if 'firebase_uid' not in showroom_cols:
        cursor.execute("ALTER TABLE showrooms ADD COLUMN firebase_uid TEXT;")
    if 'email_verified' not in showroom_cols:
        cursor.execute("ALTER TABLE showrooms ADD COLUMN email_verified INTEGER DEFAULT 0;")
    if 'phone_verified' not in showroom_cols:
        cursor.execute("ALTER TABLE showrooms ADD COLUMN phone_verified INTEGER DEFAULT 0;")
    if 'token_version' not in showroom_cols:
        cursor.execute("ALTER TABLE showrooms ADD COLUMN token_version INTEGER DEFAULT 1;")

    # Persistent rate limit buckets table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS rate_limits (
        key TEXT PRIMARY KEY,
        timestamps_json TEXT NOT NULL
    );
    """)

    # Vehicles table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS vehicles (
        id TEXT PRIMARY KEY,
        showroom_id TEXT NOT NULL,
        brand TEXT NOT NULL,
        model TEXT NOT NULL,
        variant TEXT,
        year INTEGER NOT NULL,
        price REAL NOT NULL,
        km_driven INTEGER NOT NULL,
        fuel TEXT NOT NULL,
        transmission TEXT NOT NULL,
        owners INTEGER DEFAULT 1,
        color TEXT,
        reg_number TEXT,
        engine_cc TEXT,
        description TEXT,
        features_json TEXT,
        images_json TEXT,
        status TEXT DEFAULT 'Available',
        inspection_score INTEGER DEFAULT 98,
        created_at TEXT,
        FOREIGN KEY (showroom_id) REFERENCES showrooms(id)
    );
    """)

    # Customer Enquiries table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS enquiries (
        id TEXT PRIMARY KEY,
        vehicle_id TEXT NOT NULL,
        showroom_id TEXT NOT NULL,
        buyer_name TEXT NOT NULL,
        buyer_phone TEXT NOT NULL,
        buyer_email TEXT,
        preferred_date TEXT,
        message TEXT,
        status TEXT DEFAULT 'New',
        created_at TEXT,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
        FOREIGN KEY (showroom_id) REFERENCES showrooms(id)
    );
    """)

    # Onboarding verification requests for new showrooms
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS showroom_requests (
        id TEXT PRIMARY KEY,
        showroom_name TEXT NOT NULL,
        city TEXT NOT NULL,
        address TEXT NOT NULL,
        owner_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        gst_or_license TEXT,
        status TEXT DEFAULT 'Pending_Vetting',
        created_at TEXT
    );
    """)

    # Registered Buyers table (Sign Up & Login)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS buyers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        password_hash TEXT,
        created_at TEXT,
        last_login_at TEXT,
        firebase_uid TEXT,
        email_verified INTEGER DEFAULT 0,
        phone_verified INTEGER DEFAULT 0,
        token_version INTEGER DEFAULT 1
    );
    """)
    cursor.execute("PRAGMA table_info(buyers);")
    buyer_cols = {r[1] for r in cursor.fetchall()}
    if 'password_hash' not in buyer_cols:
        cursor.execute("ALTER TABLE buyers ADD COLUMN password_hash TEXT;")
    if 'firebase_uid' not in buyer_cols:
        cursor.execute("ALTER TABLE buyers ADD COLUMN firebase_uid TEXT;")
    if 'email_verified' not in buyer_cols:
        cursor.execute("ALTER TABLE buyers ADD COLUMN email_verified INTEGER DEFAULT 0;")
    if 'phone_verified' not in buyer_cols:
        cursor.execute("ALTER TABLE buyers ADD COLUMN phone_verified INTEGER DEFAULT 0;")
    if 'token_version' not in buyer_cols:
        cursor.execute("ALTER TABLE buyers ADD COLUMN token_version INTEGER DEFAULT 1;")

    # Pre-seed verified showrooms if empty (no hardcoded weak default password in source)
    cursor.execute("SELECT COUNT(*) FROM showrooms;")
    if cursor.fetchone()[0] == 0:
        def _seed_pwd():
            env_pwd = os.environ.get('CARZOO_SEED_SHOWROOM_PASSWORD', '').strip()
            return hash_password(env_pwd if env_pwd else secrets.token_urlsafe(16))

        seed_showrooms = [
            (
                "SHR-BLR-01",
                "Heritage Luxury Cars",
                "Bengaluru",
                "Karnataka",
                "100 Feet Road, HAL 2nd Stage, Indiranagar",
                "+91 98450 12345",
                "919845012345",
                "concierge@heritageluxury.in",
                _seed_pwd(),
                4.9,
                340,
                1,
                "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=400&q=80",
                "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80",
                datetime.utcnow().isoformat()
            ),
            (
                "SHR-MUM-02",
                "Apex Pre-Owned Hub",
                "Mumbai",
                "Maharashtra",
                "SV Road, Near Milan Subway, Vile Parle West",
                "+91 98200 54321",
                "919820054321",
                "sales@apexpreowned.in",
                _seed_pwd(),
                4.8,
                285,
                1,
                "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=400&q=80",
                "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80",
                datetime.utcnow().isoformat()
            ),
            (
                "SHR-DEL-03",
                "Capital Auto Elite",
                "New Delhi",
                "Delhi NCR",
                "Plot 42, Mayapuri Industrial Area, Phase II",
                "+91 98110 99887",
                "919811099887",
                "contact@capitalautoelite.com",
                _seed_pwd(),
                4.9,
                412,
                1,
                "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=400&q=80",
                "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80",
                datetime.utcnow().isoformat()
            ),
            (
                "SHR-CHN-04",
                "Kavveri Motor Classics",
                "Chennai",
                "Tamil Nadu",
                "Old Mahabalipuram Road (OMR), Perungudi",
                "+91 98400 33445",
                "919840033445",
                "care@kavverimotors.com",
                _seed_pwd(),
                4.8,
                195,
                1,
                "https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=400&q=80",
                "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=800&q=80",
                datetime.utcnow().isoformat()
            ),
            (
                "SHR-HYD-05",
                "Deccan Autocraft",
                "Hyderabad",
                "Telangana",
                "Road No. 36, CBI Colony, Jubilee Hills",
                "+91 98850 77665",
                "919885077665",
                "concierge@deccanautocraft.in",
                _seed_pwd(),
                4.9,
                220,
                1,
                "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=400&q=80",
                "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80",
                datetime.utcnow().isoformat()
            )
        ]
        cursor.executemany("""
        INSERT INTO showrooms (id, name, city, state, address, phone, whatsapp, email, password_hash, rating, reviews_count, verified, logo_url, image_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
        """, seed_showrooms)

    # Pre-seed verified realistic vehicles if empty
    cursor.execute("SELECT COUNT(*) FROM vehicles;")
    if cursor.fetchone()[0] == 0:
        seed_cars = [
            (
                "veh-001",
                "SHR-MUM-02",
                "Hyundai",
                "Creta",
                "SX (O) 1.5 Turbo Petrol DCT",
                2023,
                1540000.0,
                18200,
                "Petrol",
                "Automatic",
                1,
                "Polar White",
                "MH 02 FR 7192",
                "1497 cc Turbo (158 bhp)",
                "Single-owner Hyundai Creta Turbo DCT in pristine condition. Panoramic sunroof, ventilated front seats, Bose 8-speaker audio, Level-2 ADAS suite, and complete Hyundai authorized service history.",
                json.dumps(["Panoramic Sunroof", "Ventilated Seats", "Level-2 ADAS", "Bose 8-Speaker Audio", "Wireless Charger", "Paddle Shifters"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                98,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-002",
                "SHR-DEL-03",
                "Mahindra",
                "Thar",
                "LX 4-Str Hard Top 4WD Diesel MT",
                2022,
                1420000.0,
                24000,
                "Diesel",
                "Manual",
                1,
                "Napoli Black",
                "DL 03 CA 8911",
                "2184 cc mHawk (130 bhp)",
                "Iconic 4x4 Mahindra Thar with shift-on-fly 4WD transfer case. Off-road bumper, all-terrain tyres, customized leatherette upholstery, roll cage safety and rugged adventure console.",
                json.dumps(["Shift-on-fly 4x4", "Mechanical Locking Rear Diff", "Hard Top", "Touchscreen Navigation", "Roll Cage", "All-Terrain Tyres"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                97,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-003",
                "SHR-BLR-01",
                "BMW",
                "3 Series",
                "330i M Sport Edition",
                2022,
                4250000.0,
                21500,
                "Petrol",
                "Automatic",
                1,
                "Portimao Blue Metallic",
                "KA 03 NA 4455",
                "1998 cc TwinPower Turbo (258 bhp)",
                "Certified BMW 330i M Sport with variable sport steering, M aerodynamics package, Harman Kardon surround audio, head-up display, and active BMW BSI service inclusive.",
                json.dumps(["M Sport Body Kit", "Harman Kardon Audio", "Heads-Up Display", "Adaptive LED Headlights", "Launch Control", "Wireless Apple CarPlay"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                99,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-004",
                "SHR-DEL-03",
                "Toyota",
                "Fortuner",
                "4x4 Diesel Automatic (7-Seater)",
                2021,
                3680000.0,
                46000,
                "Diesel",
                "Automatic",
                1,
                "Pearl White",
                "DL 01 AA 1008",
                "2755 cc D-4D (201 bhp, 500 Nm)",
                "Indestructible Toyota Fortuner 4WD AT with high & low range transfer box, downhill assist control, electronic differential lock, and ventilated leather seats.",
                json.dumps(["4WD with Low Range", "Electronic Diff Lock", "Ventilated Front Seats", "7 Airbags", "JBL Premium Audio", "Power Tailgate"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                96,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-005",
                "SHR-CHN-04",
                "Tata",
                "Nexon EV",
                "Empowered Plus Long Range",
                2023,
                1375000.0,
                14200,
                "Electric",
                "Automatic",
                1,
                "Pristine White / Ocean Blue",
                "TN 07 EV 8890",
                "Permanent Magnet AC Motor (143 bhp)",
                "Flagship Tata Nexon EV LR with 465 km certified range, 360-degree camera, dual 10.25-inch screens, vehicle-to-load V2L functionality, and 8-year battery warranty.",
                json.dumps(["465 km Range", "V2L Power Bank Mode", "360-Degree Camera", "Dual 10.25-inch Displays", "Ventilated Seats", "Fast Charging"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                98,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-006",
                "SHR-MUM-02",
                "Honda",
                "City",
                "ZX CVT (5th Generation)",
                2021,
                1190000.0,
                29000,
                "Petrol",
                "Automatic",
                1,
                "Platinum White Pearl",
                "MH 01 EA 3201",
                "1498 cc i-VTEC (119 bhp)",
                "Top-end Honda City ZX with LaneWatch blind spot camera, electric sunroof, full LED jewel headlights, leather seats, 6 airbags, and silky smooth CVT automatic gearbox.",
                json.dumps(["Honda LaneWatch", "Electric Sunroof", "Full LED Jewel Headlamps", "Leather Upholstery", "6 Airbags", "Alexa Remote Connectivity"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                97,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-007",
                "SHR-HYD-05",
                "Maruti Suzuki",
                "Swift",
                "ZXI+ Dual Tone",
                2022,
                725000.0,
                26000,
                "Petrol",
                "Manual",
                1,
                "Solid Fire Red with Black Roof",
                "TS 09 FH 5621",
                "1197 cc DualJet K-Series (89 bhp)",
                "Peppy, ultra-frugal Swift ZXI+ delivering 23.2 km/l mileage. SmartPlay touchscreen with wireless Apple CarPlay, cruise control, auto LED projector headlamps, and precision alloys.",
                json.dumps(["SmartPlay Pro Touchscreen", "Cruise Control", "LED Projectors & DRLs", "Dual Tone Roof", "Push Start/Stop", "Reverse Camera"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                96,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-008",
                "SHR-BLR-01",
                "Mercedes-Benz",
                "C-Class",
                "C 220d Progressive Line",
                2021,
                4400000.0,
                31000,
                "Diesel",
                "Automatic",
                1,
                "Obsidian Black Metallic",
                "KA 01 MR 0099",
                "1950 cc OM654 Turbo Diesel (192 bhp)",
                "Executive luxury saloon with panoramic sliding sunroof, 64-color ambient cabin lighting, Burmester 13-speaker 3D sound, digital cockpit, and 9G-TRONIC automatic gearbox.",
                json.dumps(["Burmester 3D Sound", "Panoramic Glass Sunroof", "64-Colour Ambient Lights", "9G-TRONIC Transmission", "Digital Cockpit", "Active Parking Assist"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                99,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-009",
                "SHR-HYD-05",
                "Volkswagen",
                "Virtus",
                "GT Plus 1.5 TSI EVO DSG",
                2023,
                1640000.0,
                16500,
                "Petrol",
                "Automatic",
                1,
                "Wild Cherry Red",
                "TS 07 ET 9012",
                "1498 cc TSI Turbo (148 bhp, 250 Nm)",
                "5-Star Global NCAP safety rated enthusiast sedan. 7-speed DSG dual-clutch transmission, active cylinder deactivation tech, ventilated seats, red brake calipers, and German dynamics.",
                json.dumps(["5-Star NCAP Safety", "7-Speed DSG", "Cylinder Deactivation", "Ventilated Front Seats", "Wireless Charging", "Digital Cockpit"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                98,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-010",
                "SHR-CHN-04",
                "Kia",
                "Seltos",
                "GTX Plus 1.4 Turbo Petrol DCT",
                2022,
                1480000.0,
                27500,
                "Petrol",
                "Automatic",
                1,
                "Gravity Grey",
                "TN 09 CK 3341",
                "1353 cc T-GDi (138 bhp)",
                "Fully loaded Kia Seltos GT-Line with Bose 8-speaker audio, heads-up display HUD, 360-degree surround camera, ventilated seats, air purifier with perfume dispenser, and UVO connected car suite.",
                json.dumps(["Bose 8-Speaker Audio", "Heads-Up Display", "360-Degree Surround Camera", "Ventilated Seats", "Air Purifier", "UVO Connected Car"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                97,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-011",
                "SHR-CHN-04",
                "Toyota",
                "Innova Crysta",
                "2.4 ZX 7-Str Diesel MT",
                2021,
                2290000.0,
                52000,
                "Diesel",
                "Manual",
                1,
                "Silver Metallic",
                "TN 22 BN 7780",
                "2393 cc 2GD-FTV (148 bhp, 343 Nm)",
                "The gold standard of highway luxury and reliability. Captain seats with ottoman comfort, automatic climate control for all three rows, 7 airbags, vehicle stability control, and bulletproof reliability.",
                json.dumps(["Captain Lounge Seats", "7 Airbags", "Vehicle Stability Control", "Rear AC Control", "Touchscreen Navigation", "Eco & Power Modes"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1590362891991-f776e747a588?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                96,
                datetime.utcnow().isoformat()
            ),
            (
                "veh-012",
                "SHR-BLR-01",
                "Audi",
                "A4",
                "40 TFSI Technology Line",
                2022,
                3950000.0,
                19800,
                "Petrol",
                "Automatic",
                1,
                "Mythos Black Metallic",
                "KA 04 MM 4511",
                "1984 cc TFSI Turbo with 12V MHEV (190 bhp)",
                "Flagship Audi A4 Technology with Matrix LED headlights, dynamic turn indicators, Audi Virtual Cockpit Plus, MMI navigation plus with MMI touch, Bang & Olufsen 3D sound, and 3-zone climate control.",
                json.dumps(["Matrix LED Headlights", "Virtual Cockpit Plus", "Bang & Olufsen 3D Sound", "MMI Navigation with Touch", "3-Zone Climate Control", "Park Assist"]),
                json.dumps([
                    "https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?auto=format&fit=crop&w=1000&q=80",
                    "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=80"
                ]),
                "Available",
                99,
                datetime.utcnow().isoformat()
            )
        ]
        cursor.executemany("""
        INSERT INTO vehicles (id, showroom_id, brand, model, variant, year, price, km_driven, fuel, transmission, owners, color, reg_number, engine_cc, description, features_json, images_json, status, inspection_score, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
        """, seed_cars)

    # Showroom Subscriptions table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS showroom_subscriptions (
        showroom_id TEXT PRIMARY KEY,
        plan_code TEXT NOT NULL DEFAULT 'yearly',
        plan_name TEXT NOT NULL DEFAULT 'Yearly Plan',
        billing_cycle TEXT NOT NULL DEFAULT 'Yearly',
        price_inr INTEGER NOT NULL DEFAULT 1500,
        max_listings INTEGER NOT NULL DEFAULT 250,
        status TEXT NOT NULL DEFAULT 'Active',
        started_at TEXT,
        renews_at TEXT,
        updated_at TEXT,
        FOREIGN KEY (showroom_id) REFERENCES showrooms(id)
    );
    """)
    cursor.execute("SELECT id FROM showrooms;")
    for s_row in cursor.fetchall():
        cursor.execute("SELECT showroom_id FROM showroom_subscriptions WHERE showroom_id = ?;", (s_row['id'],))
        if not cursor.fetchone():
            now_iso = datetime.utcnow().isoformat()
            renews_iso = f"{datetime.utcnow().year + 1}-{datetime.utcnow().month:02d}-{min(datetime.utcnow().day, 28):02d}"
            cursor.execute("""
            INSERT INTO showroom_subscriptions (showroom_id, plan_code, plan_name, billing_cycle, price_inr, max_listings, status, started_at, renews_at, updated_at)
            VALUES (?, 'yearly', 'Yearly Plan', 'Yearly', 1500, 250, 'Active', ?, ?, ?);
            """, (s_row['id'], now_iso[:10], renews_iso, now_iso))

    # Migrate any legacy default subscription plans to the updated 1 Month (125) / Yearly (1500) pricing
    cursor.execute("""
    UPDATE showroom_subscriptions
    SET plan_code = 'monthly', plan_name = '1 Month Plan', billing_cycle = '1 Month', price_inr = 125, max_listings = 50
    WHERE plan_code = 'starter' AND price_inr = 1999;
    """)
    cursor.execute("""
    UPDATE showroom_subscriptions
    SET plan_code = 'yearly', plan_name = 'Yearly Plan', billing_cycle = 'Yearly', price_inr = 1500, max_listings = 250
    WHERE plan_code IN ('pro', 'enterprise') AND price_inr IN (14999, 34999);
    """)

    conn.commit()
    conn.close()

# Initialize DB on import
init_db()

# -------------------------------------------------------------
# STATIC & FRONTEND ROUTING
# -------------------------------------------------------------
def get_local_network_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        try:
            return socket.gethostbyname(socket.gethostname())
        except Exception:
            return '127.0.0.1'

@app.route('/people')
@app.route('/buyer')
def serve_buyer_app():
    return send_from_directory(ROOT_DIR, 'index.html')

@app.route('/dealer')
@app.route('/showroom')
@app.route('/portal')
def serve_dealer_app():
    return send_from_directory(ROOT_DIR, 'index.html')

@app.route('/')
@app.route('/index.html')
@app.route('/mobile')
def serve_root():
    return send_from_directory(ROOT_DIR, 'index.html')

@app.route('/connect')
def serve_mobile_hub():
    return send_from_directory(ROOT_DIR, 'index.html')

@app.route('/sw.js')
def serve_service_worker():
    response = send_from_directory(ROOT_DIR, 'sw.js', mimetype='application/javascript')
    response.headers['Service-Worker-Allowed'] = '/'
    response.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    return response

@app.route('/manifest.json')
def serve_manifest():
    return send_from_directory(ROOT_DIR, 'manifest.json', mimetype='application/manifest+json')

@app.route('/manifest_buyer.json')
def serve_manifest_buyer():
    return send_from_directory(ROOT_DIR, 'manifest.json', mimetype='application/manifest+json')

@app.route('/manifest_showroom.json')
def serve_manifest_showroom():
    return send_from_directory(ROOT_DIR, 'manifest.json', mimetype='application/manifest+json')

def _serve_carzoo_apk():
    """Serve CarZoo.apk cleanly without SW caching or range stalls that cause repeated browser downloads."""
    resp = send_from_directory(
        ROOT_DIR,
        'CarZoo.apk',
        as_attachment=True,
        download_name='CarZoo.apk',
        mimetype='application/vnd.android.package-archive',
        conditional=True
    )
    resp.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    resp.headers['Pragma'] = 'no-cache'
    resp.headers['X-Content-Type-Options'] = 'nosniff'
    return resp

@app.route('/download/apk')
@app.route('/CarZoo.apk')
def download_unified_apk():
    return _serve_carzoo_apk()

@app.route('/download/buyer-apk')
@app.route('/CarZoo_Buyer.apk')
def download_buyer_apk():
    return _serve_carzoo_apk()

@app.route('/download/showroom-apk')
@app.route('/CarZoo_Showroom.apk')
def download_showroom_apk():
    return _serve_carzoo_apk()

@app.route('/api/app-version')
def api_app_version():
    ver_file = os.path.join(ROOT_DIR, 'app_version.json')
    apk_file = os.path.join(ROOT_DIR, 'CarZoo.apk')
    info = {'versionCode': 2, 'versionName': '2.0.2', 'packageId': 'com.autohub.marketplace'}
    if os.path.isfile(ver_file):
        try:
            with open(ver_file, 'r', encoding='utf-8') as f:
                info.update(json.load(f))
        except Exception:
            pass
    info['fileSize'] = os.path.getsize(apk_file) if os.path.isfile(apk_file) else 0
    info['apkUrl'] = f"/download/apk?v={info['versionCode']}"
    return jsonify(info)

@app.route('/api/server-info')
def api_server_info():
    ip = get_local_network_ip()
    port = int(os.environ.get("PORT", 5000))
    return jsonify({
        'success': True,
        'local_ip': ip,
        'port': port,
        'buyer_url': f"http://{ip}:{port}/",
        'showroom_url': f"http://{ip}:{port}/showroom",
        'mobile_hub_url': f"http://{ip}:{port}/mobile",
        'buyer_apk_url': f"http://{ip}:{port}/download/buyer-apk",
        'showroom_apk_url': f"http://{ip}:{port}/download/showroom-apk"
    })

@app.route('/static/<path:filename>')
def serve_static(filename):
    return send_from_directory(STATIC_DIR, filename)

ALLOWED_ROOT_FILES = {
    'index.html',
    'buyer.html',
    'dealer.html',
    'manifest.json',
    'manifest_buyer.json',
    'manifest_showroom.json',
    'sw.js',
    'favicon.ico',
}


@app.route('/<path:filename>')
def serve_root_files(filename):
    safe_name = os.path.basename(filename)
    if filename != safe_name or safe_name not in ALLOWED_ROOT_FILES:
        return jsonify({'error': 'Not found'}), 404
    full_path = os.path.join(ROOT_DIR, safe_name)
    if os.path.isfile(full_path):
        return send_from_directory(ROOT_DIR, safe_name)
    return jsonify({'error': 'Not found'}), 404


# -------------------------------------------------------------
# FIREBASE CONFIGURATION & VERIFICATION ENDPOINTS
# -------------------------------------------------------------
@app.route('/api/firebase-config', methods=['GET'])
def api_firebase_config():
    return jsonify(get_firebase_web_config())


@app.route('/api/auth/firebase/me', methods=['GET'])
@rate_limit(max_requests=30, window_seconds=60)
def api_firebase_me():
    """Verify Firebase ID token (even pre-verification) and return server-verified status."""
    token = _extract_bearer_token()
    fb_user, err = verify_firebase_id_token(token, require_verified=False)
    if err:
        code, msg, status = err
        return jsonify({'error': msg, 'code': code}), status
    return jsonify({
        'success': True,
        'uid': fb_user['uid'],
        'email': fb_user['email'],
        'email_verified': fb_user['email_verified'],
        'phone_number': fb_user['phone_number'],
        'phone_verified': fb_user['phone_verified'],
        'verified': bool(fb_user['email_verified'] or fb_user['phone_verified'])
    })


@app.route('/api/auth/logout', methods=['POST'])
@rate_limit(max_requests=30, window_seconds=60)
def api_auth_logout():
    """Revoke current signed session token (and Firebase refresh tokens if applicable)."""
    token = _extract_bearer_token()
    if not token:
        return jsonify({'success': True})
    payload = verify_signed_token(token)
    if payload:
        conn = get_db()
        cursor = conn.cursor()
        if payload.get('role') == 'showroom':
            cursor.execute("UPDATE showrooms SET token_version = COALESCE(token_version, 1) + 1 WHERE id = ?;", (payload['sub'],))
        elif payload.get('role') == 'buyer':
            cursor.execute("UPDATE buyers SET token_version = COALESCE(token_version, 1) + 1 WHERE id = ?;", (payload['sub'],))
        conn.commit()
        conn.close()
        fb_uid = payload.get('firebase_uid')
        if fb_uid and firebase_auth is not None and init_firebase():
            try:
                firebase_auth.revoke_refresh_tokens(fb_uid)
            except Exception:
                pass
        return jsonify({'success': True, 'revoked': True})

    fb_user, err = verify_firebase_id_token(token, require_verified=False)
    if fb_user and firebase_auth is not None and init_firebase():
        try:
            firebase_auth.revoke_refresh_tokens(fb_user['uid'])
        except Exception:
            pass
    return jsonify({'success': True, 'revoked': True})


# -------------------------------------------------------------
# PHOTO UPLOAD & AUTOMATIC SERVER COMPRESSION
# -------------------------------------------------------------
def _detect_image_extension(raw_bytes: bytes):
    if raw_bytes.startswith(b'\xff\xd8\xff'):
        return '.jpg'
    if raw_bytes.startswith(b'\x89PNG\r\n\x1a\n'):
        return '.png'
    if len(raw_bytes) >= 12 and raw_bytes[:4] == b'RIFF' and raw_bytes[8:12] == b'WEBP':
        return '.webp'
    return None


@app.route('/api/upload-photo', methods=['POST'])
@require_showroom_auth
@rate_limit(max_requests=30, window_seconds=60)
def upload_photo():
    """
    Accepts authenticated uploaded car photo, validates image format,
    compresses safely, and saves into static/uploads/.
    """
    try:
        raw_bytes = None
        if 'photo' in request.files:
            file = request.files['photo']
            if file.filename == '':
                return jsonify({'error': 'No selected file'}), 400
            raw_bytes = file.read(5 * 1024 * 1024 + 1)
        else:
            data = request.get_json(silent=True) or {}
            if 'base64' in data and isinstance(data['base64'], str):
                b64_str = data['base64']
                if ',' in b64_str:
                    b64_str = b64_str.split(',', 1)[1]
                raw_bytes = base64.b64decode(b64_str, validate=True)

        if raw_bytes is None:
            return jsonify({'error': 'No image data provided'}), 400
        if len(raw_bytes) > 5 * 1024 * 1024:
            return jsonify({'error': 'Image exceeds 5 MB upload limit.'}), 413

        try:
            from PIL import Image
            import io
            probe = Image.open(io.BytesIO(raw_bytes))
            probe.verify()
            img = Image.open(io.BytesIO(raw_bytes)).convert('RGB')
            max_dim = 1280
            if img.width > max_dim or img.height > max_dim:
                img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
            filename = f"car_{uuid.uuid4().hex[:12]}.jpg"
            filepath = os.path.join(UPLOADS_DIR, filename)
            img.save(filepath, 'JPEG', quality=80, optimize=True)
        except ImportError:
            ext = _detect_image_extension(raw_bytes)
            if not ext:
                return jsonify({'error': 'Invalid image format. Only JPEG, PNG, and WEBP are allowed.'}), 400
            filename = f"car_{uuid.uuid4().hex[:12]}{ext}"
            filepath = os.path.join(UPLOADS_DIR, filename)
            with open(filepath, 'wb') as f:
                f.write(raw_bytes)
        except Exception:
            return jsonify({'error': 'Invalid or corrupted image file.'}), 400

        size_bytes = os.path.getsize(filepath)
        size_kb = round(size_bytes / 1024, 1)

        return jsonify({
            'success': True,
            'url': f"/static/uploads/{filename}",
            'size_kb': size_kb,
            'message': f"Photo saved and compressed ({size_kb} KB)"
        })
    except Exception:
        return jsonify({'error': 'Failed to process uploaded image.'}), 400

# -------------------------------------------------------------
# SHOWROOM AUTHENTICATION (Firebase Verified + Hardened ID/Password)
# -------------------------------------------------------------
def _serialize_showroom(row) -> dict:
    return {
        'id': row['id'],
        'name': row['name'],
        'city': row['city'],
        'state': row['state'],
        'address': row['address'],
        'phone': row['phone'],
        'whatsapp': row['whatsapp'],
        'email': row['email'],
        'rating': row['rating'],
        'reviews_count': row['reviews_count'],
        'verified': bool(row['verified']),
        'logo_url': row['logo_url'],
        'image_url': row['image_url'],
        'email_verified': bool(row['email_verified']) if 'email_verified' in row.keys() else False,
        'phone_verified': bool(row['phone_verified']) if 'phone_verified' in row.keys() else False,
        'firebase_linked': bool(row['firebase_uid']) if 'firebase_uid' in row.keys() else False
    }


@app.route('/api/showroom/login', methods=['POST'])
@rate_limit(max_requests=15, window_seconds=60)
def showroom_login():
    data = request.get_json() or {}
    showroom_id = (data.get('showroom_id') or '').strip()
    password = (data.get('password') or '').strip()

    if not showroom_id or not password:
        return jsonify({'error': 'Showroom ID and Password are required.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT * FROM showrooms WHERE id = ?;
    """, (showroom_id,))
    row = cursor.fetchone()

    if not row:
        conn.close()
        return jsonify({'error': 'Invalid Showroom ID. Only pre-verified showrooms are authorized.'}), 401

    if not verify_password(row['password_hash'], password):
        conn.close()
        return jsonify({'error': 'Incorrect password for this showroom.'}), 401

    if not (row['password_hash'] or '').startswith(('pbkdf2:', 'scrypt:')):
        cursor.execute("UPDATE showrooms SET password_hash = ? WHERE id = ?;", (hash_password(password), row['id']))
        conn.commit()

    showroom_ver = int(row['token_version'] or 1) if 'token_version' in row.keys() else 1
    conn.close()

    showroom_data = _serialize_showroom(row)
    token = create_signed_token('showroom', row['id'], {'ver': showroom_ver})

    return jsonify({
        'success': True,
        'token': token,
        'showroom': showroom_data,
        'message': f"Welcome back, {row['name']}!"
    })


@app.route('/api/auth/firebase/showroom', methods=['POST'])
@rate_limit(max_requests=20, window_seconds=60)
def firebase_showroom_login():
    """
    Authenticate a verified showroom partner using a Firebase ID token (verified Email or Phone OTP).
    Supports optional showroom_id + password on first login to securely bind a pre-audited showroom to Firebase UID.
    """
    data = request.get_json(silent=True) or {}
    id_token = _extract_bearer_token() or (data.get('id_token') or '').strip()
    fb_user, err = verify_firebase_id_token(id_token, require_verified=True)
    if err:
        code, msg, status = err
        return jsonify({'error': msg, 'code': code}), status

    showroom_id = (data.get('showroom_id') or '').strip()
    password = (data.get('password') or '').strip()

    conn = get_db()
    cursor = conn.cursor()
    row = _match_showroom_by_firebase(cursor, fb_user)

    if not row and showroom_id and password:
        cursor.execute("SELECT * FROM showrooms WHERE id = ? AND verified = 1;", (showroom_id,))
        candidate = cursor.fetchone()
        if not candidate or not verify_password(candidate['password_hash'], password):
            conn.close()
            return jsonify({'error': 'Invalid Showroom Partner ID or Password for linking.'}), 401
        if candidate['firebase_uid'] and candidate['firebase_uid'] != fb_user['uid']:
            conn.close()
            return jsonify({'error': 'This showroom is already linked to another Firebase account.'}), 409
        row = candidate

    if not row:
        conn.close()
        return jsonify({
            'error': 'No pre-verified showroom matches this Firebase account. Enter your Showroom ID & Password once to link your verified dealership, or apply for onboarding.',
            'code': 'SHOWROOM_LINK_REQUIRED'
        }), 403

    cursor.execute(
        """
        UPDATE showrooms
        SET firebase_uid = COALESCE(firebase_uid, ?),
            email_verified = CASE WHEN ? = 1 THEN 1 ELSE email_verified END,
            phone_verified = CASE WHEN ? = 1 THEN 1 ELSE phone_verified END
        WHERE id = ?;
        """,
        (fb_user['uid'], int(fb_user['email_verified']), int(fb_user['phone_verified']), row['id'])
    )
    conn.commit()
    cursor.execute("SELECT * FROM showrooms WHERE id = ?;", (row['id'],))
    updated = cursor.fetchone()
    conn.close()

    updated_ver = int(updated['token_version'] or 1) if 'token_version' in updated.keys() else 1
    token = create_signed_token('showroom', updated['id'], {'firebase_uid': fb_user['uid'], 'ver': updated_ver})
    return jsonify({
        'success': True,
        'token': token,
        'showroom': _serialize_showroom(updated),
        'firebase': {
            'uid': fb_user['uid'],
            'email_verified': fb_user['email_verified'],
            'phone_verified': fb_user['phone_verified']
        },
        'message': f"Verified & logged in as {updated['name']}!"
    })


@app.route('/api/showroom/profile', methods=['GET', 'PUT'])
@require_showroom_auth
def showroom_profile():
    """
    Get or update authenticated showroom profile / seller details.
    """
    showroom_id = g.auth_showroom_id
    conn = get_db()
    cursor = conn.cursor()

    if request.method == 'GET':
        requested_id = (request.args.get('showroom_id') or '').strip()
        if requested_id and requested_id != showroom_id:
            conn.close()
            return jsonify({'error': 'Forbidden: cannot access another showroom profile.'}), 403
        cursor.execute("SELECT * FROM showrooms WHERE id = ?;", (showroom_id,))
        row = cursor.fetchone()
        conn.close()
        if not row:
            return jsonify({'error': 'Showroom not found.'}), 404
        return jsonify(_serialize_showroom(row)), 200

    data = request.get_json() or {}
    requested_id = (data.get('showroom_id') or '').strip()
    if requested_id and requested_id != showroom_id:
        conn.close()
        return jsonify({'error': 'Forbidden: cannot modify another showroom profile.'}), 403

    cursor.execute("SELECT * FROM showrooms WHERE id = ?;", (showroom_id,))
    existing = cursor.fetchone()
    if not existing:
        conn.close()
        return jsonify({'error': 'Showroom not found.'}), 404

    name = (data.get('name', existing['name']) or '').strip()
    city = (data.get('city', existing['city']) or '').strip()
    state = (data.get('state', existing['state']) or '').strip()
    address = (data.get('address', existing['address']) or '').strip()
    phone = (data.get('phone', existing['phone']) or '').strip()
    whatsapp = (data.get('whatsapp', existing['whatsapp'] or phone) or '').strip()
    email = (data.get('email', existing['email']) or '').strip()
    logo_url = (data.get('logo_url', existing['logo_url']) or '').strip()
    image_url = (data.get('image_url', existing['image_url']) or '').strip()

    if not name or not city or not address or not phone or not email:
        conn.close()
        return jsonify({'error': 'Name, city, address, phone, and email are required.'}), 400
    if not _is_safe_url(logo_url) or not _is_safe_url(image_url):
        conn.close()
        return jsonify({'error': 'Logo and banner URLs must be valid http(s) or /static/ paths.'}), 400

    email_changed = email.lower() != (existing['email'] or '').strip().lower()
    phone_changed = normalize_buyer_phone(phone) != normalize_buyer_phone(existing['phone'])

    new_password = (data.get('new_password') or '').strip()
    if new_password:
        if len(new_password) < 8:
            conn.close()
            return jsonify({'error': 'New password must be at least 8 characters long.'}), 400
        cursor.execute("""
        UPDATE showrooms
        SET name = ?, city = ?, state = ?, address = ?, phone = ?, whatsapp = ?, email = ?, logo_url = ?, image_url = ?, password_hash = ?,
            email_verified = CASE WHEN ? = 1 THEN 0 ELSE email_verified END,
            phone_verified = CASE WHEN ? = 1 THEN 0 ELSE phone_verified END,
            token_version = COALESCE(token_version, 1) + 1
        WHERE id = ?;
        """, (name, city, state, address, phone, whatsapp, email, logo_url, image_url, hash_password(new_password), int(email_changed), int(phone_changed), showroom_id))
    else:
        cursor.execute("""
        UPDATE showrooms
        SET name = ?, city = ?, state = ?, address = ?, phone = ?, whatsapp = ?, email = ?, logo_url = ?, image_url = ?,
            email_verified = CASE WHEN ? = 1 THEN 0 ELSE email_verified END,
            phone_verified = CASE WHEN ? = 1 THEN 0 ELSE phone_verified END
        WHERE id = ?;
        """, (name, city, state, address, phone, whatsapp, email, logo_url, image_url, int(email_changed), int(phone_changed), showroom_id))

    conn.commit()
    cursor.execute("SELECT * FROM showrooms WHERE id = ?;", (showroom_id,))
    updated = cursor.fetchone()
    conn.close()

    return jsonify({
        'success': True,
        'message': 'Showroom details updated successfully!',
        'showroom': _serialize_showroom(updated)
    }), 200

@app.route('/api/showroom/request-access', methods=['POST'])
@rate_limit(max_requests=10, window_seconds=300)
def showroom_request_access():
    """
    New showroom applies for official onboarding verification.
    """
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()[:120]
    city = (data.get('city') or '').strip()[:80]
    address = (data.get('address') or '').strip()[:250]
    owner = (data.get('owner') or '').strip()[:100]
    phone = (data.get('phone') or '').strip()[:30]
    email = (data.get('email') or '').strip()[:120]
    gst = (data.get('gst') or '').strip()[:40]

    if not name or not phone or not city:
        return jsonify({'error': 'Showroom name, city, and phone number are required.'}), 400

    req_id = f"REQ-{uuid.uuid4().hex[:6].upper()}"
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO showroom_requests (id, showroom_name, city, address, owner_name, phone, email, gst_or_license, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending_Vetting', ?);
    """, (req_id, name, city, address, owner, phone, email, gst, datetime.utcnow().isoformat()))
    conn.commit()
    conn.close()

    return jsonify({
        'success': True,
        'request_id': req_id,
        'message': 'Your showroom verification request has been registered. Our audit team will inspect your credentials within 24 hours and issue your official Showroom ID & Password.'
    }), 201

# -------------------------------------------------------------
# SHOWROOM INVENTORY & ENQUIRY MANAGEMENT (AUTHENTICATED & SCOPED)
# -------------------------------------------------------------
@app.route('/api/showroom/inventory', methods=['GET'])
@require_showroom_auth
def get_showroom_inventory():
    showroom_id = g.auth_showroom_id
    requested_id = (request.args.get('showroom_id') or '').strip()
    if requested_id and requested_id != showroom_id:
        return jsonify({'error': 'Forbidden: cannot access another showroom inventory.'}), 403

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT * FROM vehicles WHERE showroom_id = ? ORDER BY created_at DESC;
    """, (showroom_id,))
    rows = cursor.fetchall()

    cursor.execute("SELECT COUNT(*) FROM enquiries WHERE showroom_id = ? AND status = 'New';", (showroom_id,))
    new_enquiries_count = cursor.fetchone()[0]

    conn.close()

    vehicles = []
    for r in rows:
        vehicles.append({
            'id': r['id'],
            'showroomId': r['showroom_id'],
            'brand': r['brand'],
            'model': r['model'],
            'variant': r['variant'],
            'year': r['year'],
            'price': r['price'],
            'kmDriven': r['km_driven'],
            'fuel': r['fuel'],
            'transmission': r['transmission'],
            'owners': r['owners'],
            'color': r['color'],
            'regNumber': r['reg_number'],
            'engineCC': r['engine_cc'],
            'description': r['description'],
            'features': json.loads(r['features_json'] or '[]'),
            'images': json.loads(r['images_json'] or '[]'),
            'status': r['status'],
            'inspectionScore': r['inspection_score'],
            'createdAt': r['created_at']
        })

    return jsonify({
        'success': True,
        'vehicles': vehicles,
        'total': len(vehicles),
        'newEnquiries': new_enquiries_count
    })


@app.route('/api/showroom/vehicles', methods=['POST'])
@require_showroom_auth
def add_showroom_vehicle():
    data = request.get_json() or {}
    showroom_id = g.auth_showroom_id
    requested_id = (data.get('showroom_id') or '').strip()
    if requested_id and requested_id != showroom_id:
        return jsonify({'error': 'Forbidden: cannot publish vehicles for another showroom.'}), 403

    brand = (data.get('brand') or '').strip()
    model = (data.get('model') or '').strip()
    price = data.get('price')

    if not brand or not model or price is None:
        return jsonify({'error': 'Brand, model, and price are required.'}), 400

    try:
        year_val = int(data.get('year', 2023))
        price_val = float(price)
        km_val = int(data.get('km_driven', 20000))
        owners_val = int(data.get('owners', 1))
        score_val = max(0, min(100, int(data.get('inspection_score', 98))))
    except (TypeError, ValueError):
        return jsonify({'error': 'Invalid numeric value for year, price, km_driven, or owners.'}), 400

    if price_val < 0 or km_val < 0 or year_val < 1990 or year_val > 2030:
        return jsonify({'error': 'Vehicle year, price, or odometer value is out of valid range.'}), 400

    veh_id = f"veh-{uuid.uuid4().hex[:6]}"
    images = data.get('images', [])
    if isinstance(images, str):
        images = [images]
    images = [str(u).strip() for u in (images or []) if _is_safe_url(str(u).strip())][:5]
    if not images:
        images = ["https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=80"]

    features = data.get('features', [])
    if isinstance(features, str):
        features = [f.strip() for f in features.split(',') if f.strip()]

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO vehicles (
        id, showroom_id, brand, model, variant, year, price, km_driven, fuel, transmission,
        owners, color, reg_number, engine_cc, description, features_json, images_json, status,
        inspection_score, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Available', ?, ?);
    """, (
        veh_id,
        showroom_id,
        brand,
        model,
        str(data.get('variant', 'Standard')).strip(),
        year_val,
        price_val,
        km_val,
        str(data.get('fuel', 'Petrol')).strip(),
        str(data.get('transmission', 'Automatic')).strip(),
        owners_val,
        str(data.get('color', 'Classic White')).strip(),
        str(data.get('reg_number', 'KA 01 XX 0000')).strip(),
        str(data.get('engine_cc', '1500 cc')).strip(),
        str(data.get('description', 'Verified second-hand vehicle in excellent condition.')).strip(),
        json.dumps(features),
        json.dumps(images),
        score_val,
        datetime.utcnow().isoformat()
    ))
    conn.commit()
    conn.close()

    return jsonify({
        'success': True,
        'vehicle_id': veh_id,
        'message': f"{brand} {model} has been uploaded to your showroom inventory and published on CarZoo!"
    }), 201


ALLOWED_VEHICLE_STATUSES = {'Available', 'Reserved', 'Sold'}


@app.route('/api/showroom/vehicles/<veh_id>', methods=['PUT', 'DELETE'])
@require_showroom_auth
def manage_showroom_vehicle(veh_id):
    showroom_id = g.auth_showroom_id
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT showroom_id FROM vehicles WHERE id = ?;", (veh_id,))
    existing_veh = cursor.fetchone()
    if not existing_veh:
        conn.close()
        return jsonify({'error': 'Vehicle not found.'}), 404
    if existing_veh['showroom_id'] != showroom_id:
        conn.close()
        return jsonify({'error': 'Forbidden: you do not own this vehicle listing.'}), 403

    if request.method == 'DELETE':
        cursor.execute("DELETE FROM vehicles WHERE id = ? AND showroom_id = ?;", (veh_id, showroom_id))
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'message': 'Vehicle removed from inventory.'})

    data = request.get_json() or {}
    updates = []
    params = []

    str_fields = {
        'brand': 'brand',
        'model': 'model',
        'variant': 'variant',
        'fuel': 'fuel',
        'transmission': 'transmission',
        'color': 'color',
        'reg_number': 'reg_number',
        'engine_cc': 'engine_cc',
        'description': 'description',
        'status': 'status'
    }
    for key, col in str_fields.items():
        if key in data and data[key] is not None:
            val = str(data[key]).strip()
            if key == 'status' and val not in ALLOWED_VEHICLE_STATUSES:
                conn.close()
                return jsonify({'error': 'Invalid vehicle status.'}), 400
            updates.append(f"{col} = ?")
            params.append(val)

    try:
        if 'year' in data and data['year'] is not None:
            updates.append("year = ?")
            params.append(int(data['year']))
        if 'price' in data and data['price'] is not None:
            updates.append("price = ?")
            params.append(float(data['price']))
        if 'km_driven' in data and data['km_driven'] is not None:
            updates.append("km_driven = ?")
            params.append(int(data['km_driven']))
        if 'owners' in data and data['owners'] is not None:
            updates.append("owners = ?")
            params.append(int(data['owners']))
    except (TypeError, ValueError):
        conn.close()
        return jsonify({'error': 'Invalid numeric field in update payload.'}), 400

    if 'features' in data and data['features'] is not None:
        raw_feats = data['features']
        feats_list = [f.strip() for f in raw_feats.split(',') if f.strip()] if isinstance(raw_feats, str) else list(raw_feats)
        updates.append("features_json = ?")
        params.append(json.dumps(feats_list))
    if 'images' in data and data['images'] is not None:
        safe_imgs = [str(u).strip() for u in list(data['images']) if _is_safe_url(str(u).strip())][:5]
        updates.append("images_json = ?")
        params.append(json.dumps(safe_imgs))

    if updates:
        params.extend([veh_id, showroom_id])
        cursor.execute(f"UPDATE vehicles SET {', '.join(updates)} WHERE id = ? AND showroom_id = ?;", params)
        conn.commit()

    conn.close()
    return jsonify({'success': True, 'message': 'Vehicle updated successfully.'})


ALLOWED_ENQUIRY_STATUSES = {'New', 'Contacted', 'Test Drive Scheduled', 'Sale Closed'}


@app.route('/api/showroom/enquiries', methods=['GET', 'PUT'])
@require_showroom_auth
def showroom_enquiries():
    showroom_id = g.auth_showroom_id
    conn = get_db()
    cursor = conn.cursor()

    if request.method == 'PUT':
        data = request.get_json() or {}
        enq_id = (data.get('enquiry_id') or '').strip()
        new_status = (data.get('status') or 'Contacted').strip()
        if new_status not in ALLOWED_ENQUIRY_STATUSES:
            conn.close()
            return jsonify({'error': 'Invalid enquiry status.'}), 400
        if enq_id:
            cursor.execute("SELECT showroom_id FROM enquiries WHERE id = ?;", (enq_id,))
            erow = cursor.fetchone()
            if not erow:
                conn.close()
                return jsonify({'error': 'Enquiry not found.'}), 404
            if erow['showroom_id'] != showroom_id:
                conn.close()
                return jsonify({'error': 'Forbidden: enquiry belongs to another showroom.'}), 403
            cursor.execute("UPDATE enquiries SET status = ? WHERE id = ? AND showroom_id = ?;", (new_status, enq_id, showroom_id))
            conn.commit()
        conn.close()
        return jsonify({'success': True, 'message': 'Enquiry status updated.'})

    requested_id = (request.args.get('showroom_id') or '').strip()
    if requested_id and requested_id != showroom_id:
        conn.close()
        return jsonify({'error': 'Forbidden: cannot access another showroom enquiries.'}), 403

    cursor.execute("""
    SELECT e.id, e.vehicle_id, e.showroom_id, e.buyer_name, e.buyer_phone, e.buyer_email,
           e.preferred_date, e.message, e.status, e.created_at,
           v.brand, v.model, v.variant, v.price, v.images_json
    FROM enquiries e
    LEFT JOIN vehicles v ON e.vehicle_id = v.id
    WHERE e.showroom_id = ?
    ORDER BY e.created_at DESC;
    """, (showroom_id,))
    rows = cursor.fetchall()
    conn.close()

    enquiries = []
    for r in rows:
        car_images = json.loads(r['images_json'] or '[]')
        enquiries.append({
            'id': r['id'],
            'vehicleId': r['vehicle_id'],
            'showroomId': r['showroom_id'],
            'buyerName': r['buyer_name'],
            'buyerPhone': r['buyer_phone'],
            'buyerEmail': r['buyer_email'],
            'preferredDate': r['preferred_date'],
            'message': r['message'],
            'status': r['status'],
            'createdAt': r['created_at'],
            'carTitle': f"{r['brand'] or ''} {r['model'] or ''} {r['variant'] or ''}".strip(),
            'carPrice': r['price'],
            'carThumb': car_images[0] if car_images else 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=400&q=80'
        })

    return jsonify({'success': True, 'enquiries': enquiries, 'total': len(enquiries)})

# -------------------------------------------------------------
# PUBLIC MARKETPLACE (Buyer App APIs)
# -------------------------------------------------------------
@app.route('/api/public/vehicles', methods=['GET'])
def get_public_vehicles():
    brand = request.args.get('brand')
    fuel = request.args.get('fuel')
    trans = request.args.get('transmission')
    city = request.args.get('city')
    showroom_id = request.args.get('showroom_id')
    query = request.args.get('q', '').strip().lower()

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT v.*, s.name as showroom_name, s.city as showroom_city, s.phone as showroom_phone, s.whatsapp as showroom_whatsapp, s.rating as showroom_rating
    FROM vehicles v
    JOIN showrooms s ON v.showroom_id = s.id
    ORDER BY v.created_at DESC;
    """)
    rows = cursor.fetchall()
    conn.close()

    vehicles = []
    for r in rows:
        v_data = {
            'id': r['id'],
            'showroomId': r['showroom_id'],
            'showroomName': r['showroom_name'],
            'showroomCity': r['showroom_city'],
            'showroomPhone': r['showroom_phone'],
            'showroomWhatsapp': r['showroom_whatsapp'],
            'showroomRating': r['showroom_rating'],
            'brand': r['brand'],
            'model': r['model'],
            'variant': r['variant'],
            'year': r['year'],
            'price': r['price'],
            'kmDriven': r['km_driven'],
            'fuel': r['fuel'],
            'transmission': r['transmission'],
            'owners': r['owners'],
            'color': r['color'],
            'regNumber': r['reg_number'],
            'engineCC': r['engine_cc'],
            'description': r['description'],
            'features': json.loads(r['features_json'] or '[]'),
            'images': json.loads(r['images_json'] or '[]'),
            'status': r['status'],
            'inspectionScore': r['inspection_score'],
            'createdAt': r['created_at']
        }

        # Filter criteria
        if brand and brand.lower() != 'all' and v_data['brand'].lower() != brand.lower():
            continue
        if fuel and fuel.lower() != 'all' and v_data['fuel'].lower() != fuel.lower():
            continue
        if trans and trans.lower() != 'all' and v_data['transmission'].lower() != trans.lower():
            continue
        if city and city.lower() != 'all' and v_data['showroomCity'].lower() != city.lower():
            continue
        if showroom_id and showroom_id.lower() != 'all' and v_data['showroomId'] != showroom_id:
            continue
        if query:
            combined = f"{v_data['brand']} {v_data['model']} {v_data['variant']} {v_data['showroomCity']} {v_data['showroomName']}".lower()
            if query not in combined:
                continue

        vehicles.append(v_data)

    return jsonify({'success': True, 'vehicles': vehicles, 'total': len(vehicles)})

@app.route('/api/public/vehicles/<veh_id>', methods=['GET'])
def get_public_vehicle_detail(veh_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT v.*, s.name as showroom_name, s.city as showroom_city, s.address as showroom_address,
           s.phone as showroom_phone, s.whatsapp as showroom_whatsapp, s.rating as showroom_rating,
           s.reviews_count as showroom_reviews, s.verified as showroom_verified, s.logo_url as showroom_logo
    FROM vehicles v
    JOIN showrooms s ON v.showroom_id = s.id
    WHERE v.id = ?;
    """, (veh_id,))
    r = cursor.fetchone()
    conn.close()

    if not r:
        return jsonify({'error': 'Vehicle not found'}), 404

    return jsonify({
        'success': True,
        'vehicle': {
            'id': r['id'],
            'showroomId': r['showroom_id'],
            'showroom': {
                'id': r['showroom_id'],
                'name': r['showroom_name'],
                'city': r['showroom_city'],
                'address': r['showroom_address'],
                'phone': r['showroom_phone'],
                'whatsapp': r['showroom_whatsapp'],
                'rating': r['showroom_rating'],
                'reviewsCount': r['showroom_reviews'],
                'verified': bool(r['showroom_verified']),
                'logo': r['showroom_logo']
            },
            'brand': r['brand'],
            'model': r['model'],
            'variant': r['variant'],
            'year': r['year'],
            'price': r['price'],
            'kmDriven': r['km_driven'],
            'fuel': r['fuel'],
            'transmission': r['transmission'],
            'owners': r['owners'],
            'color': r['color'],
            'regNumber': r['reg_number'],
            'engineCC': r['engine_cc'],
            'description': r['description'],
            'features': json.loads(r['features_json'] or '[]'),
            'images': json.loads(r['images_json'] or '[]'),
            'status': r['status'],
            'inspectionScore': r['inspection_score'],
            'createdAt': r['created_at']
        }
    })

@app.route('/api/public/showrooms', methods=['GET'])
def get_public_showrooms():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT s.*, (SELECT COUNT(*) FROM vehicles v WHERE v.showroom_id = s.id AND v.status = 'Available') as live_stock
    FROM showrooms s
    ORDER BY s.rating DESC;
    """)
    rows = cursor.fetchall()
    conn.close()

    showrooms = []
    for r in rows:
        showrooms.append({
            'id': r['id'],
            'name': r['name'],
            'city': r['city'],
            'state': r['state'],
            'address': r['address'],
            'phone': r['phone'],
            'whatsapp': r['whatsapp'],
            'email': r['email'],
            'rating': r['rating'],
            'reviewsCount': r['reviews_count'],
            'verified': bool(r['verified']),
            'logo': r['logo_url'],
            'image': r['image_url'],
            'liveStock': r['live_stock']
        })

    return jsonify({'success': True, 'showrooms': showrooms, 'total': len(showrooms)})

def normalize_buyer_phone(raw_phone: str) -> str:
    digits = ''.join(c for c in (raw_phone or '') if c.isdigit())
    return digits[-10:] if len(digits) > 10 else digits


def _serialize_buyer(row) -> dict:
    keys = row.keys()
    return {
        'id': row['id'],
        'name': row['name'],
        'phone': row['phone'],
        'email': row['email'],
        'created_at': row['created_at'] or '',
        'last_login_at': row['last_login_at'] or '',
        'email_verified': bool(row['email_verified']) if 'email_verified' in keys else False,
        'phone_verified': bool(row['phone_verified']) if 'phone_verified' in keys else False,
        'firebase_linked': bool(row['firebase_uid']) if 'firebase_uid' in keys else False
    }


def _find_buyer_for_firebase(cursor, fb_user: dict):
    cursor.execute("SELECT * FROM buyers WHERE firebase_uid = ?;", (fb_user['uid'],))
    row = cursor.fetchone()
    if row:
        return row
    if fb_user.get('email_verified') and fb_user.get('email'):
        cursor.execute("SELECT * FROM buyers WHERE LOWER(TRIM(email)) = LOWER(?);", (fb_user['email'],))
        row = cursor.fetchone()
        if row:
            return row
    if fb_user.get('phone_verified') and fb_user.get('phone_number'):
        digits = normalize_buyer_phone(fb_user['phone_number'])
        if len(digits) >= 10:
            cursor.execute("SELECT * FROM buyers;")
            for candidate in cursor.fetchall():
                if normalize_buyer_phone(candidate['phone']) == digits:
                    return candidate
    return None


@app.route('/api/auth/firebase/buyer', methods=['POST'])
@rate_limit(max_requests=25, window_seconds=60)
def firebase_buyer_auth():
    """
    Authenticate/Register a Buyer using a verified Firebase ID Token (Email Verification or Phone OTP).
    """
    data = request.get_json(silent=True) or {}
    id_token = _extract_bearer_token() or (data.get('id_token') or '').strip()
    fb_user, err = verify_firebase_id_token(id_token, require_verified=True)
    if err:
        code, msg, status = err
        return jsonify({'error': msg, 'code': code}), status

    conn = get_db()
    cursor = conn.cursor()
    row = _find_buyer_for_firebase(cursor, fb_user)
    now = datetime.utcnow().isoformat()

    if row:
        cursor.execute(
            """
            UPDATE buyers
            SET firebase_uid = COALESCE(firebase_uid, ?),
                email_verified = CASE WHEN ? = 1 THEN 1 ELSE email_verified END,
                phone_verified = CASE WHEN ? = 1 THEN 1 ELSE phone_verified END,
                last_login_at = ?
            WHERE id = ?;
            """,
            (fb_user['uid'], int(fb_user['email_verified']), int(fb_user['phone_verified']), now, row['id'])
        )
        conn.commit()
        cursor.execute("SELECT * FROM buyers WHERE id = ?;", (row['id'],))
        updated = cursor.fetchone()
        conn.close()
        updated_ver = int(updated['token_version'] or 1) if 'token_version' in updated.keys() else 1
        token = create_signed_token('buyer', updated['id'], {'firebase_uid': fb_user['uid'], 'ver': updated_ver})
        return jsonify({'success': True, 'token': token, 'buyer': _serialize_buyer(updated)})

    name = (data.get('name') or fb_user.get('name') or '').strip()
    raw_phone = fb_user['phone_number'] if fb_user['phone_verified'] else (data.get('phone') or '').strip()
    phone_digits = normalize_buyer_phone(raw_phone)
    email = (fb_user['email'] if fb_user['email_verified'] else (data.get('email') or '').strip().lower())

    if not name or len(phone_digits) < 10 or '@' not in email or '.' not in email.split('@')[-1]:
        conn.close()
        return jsonify({
            'success': False,
            'needs_profile_completion': True,
            'code': 'PROFILE_COMPLETION_REQUIRED',
            'verified_phone': phone_digits,
            'verified_email': email,
            'error': 'Please complete your Name, 10-digit Phone Number, and Email Address to finish registration.'
        }), 200

    cursor.execute("SELECT id, phone, email, firebase_uid FROM buyers;")
    for existing in cursor.fetchall():
        if normalize_buyer_phone(existing['phone']) == phone_digits or (existing['email'] or '').strip().lower() == email:
            if existing['firebase_uid'] and existing['firebase_uid'] != fb_user['uid']:
                conn.close()
                return jsonify({'error': 'An account with this phone number or email already exists.'}), 409
            cursor.execute(
                """
                UPDATE buyers
                SET firebase_uid = ?,
                    email_verified = CASE WHEN ? = 1 THEN 1 ELSE email_verified END,
                    phone_verified = CASE WHEN ? = 1 THEN 1 ELSE phone_verified END,
                    last_login_at = ?
                WHERE id = ?;
                """,
                (fb_user['uid'], int(fb_user['email_verified']), int(fb_user['phone_verified']), now, existing['id'])
            )
            conn.commit()
            cursor.execute("SELECT * FROM buyers WHERE id = ?;", (existing['id'],))
            linked = cursor.fetchone()
            conn.close()
            linked_ver = int(linked['token_version'] or 1) if 'token_version' in linked.keys() else 1
            token = create_signed_token('buyer', linked['id'], {'firebase_uid': fb_user['uid'], 'ver': linked_ver})
            return jsonify({'success': True, 'token': token, 'buyer': _serialize_buyer(linked)})

    buyer_id = f"buy-{uuid.uuid4().hex[:6]}"
    cursor.execute(
        """
        INSERT INTO buyers (id, name, phone, email, password_hash, created_at, last_login_at, firebase_uid, email_verified, phone_verified)
        VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?);
        """,
        (
            buyer_id, name, phone_digits, email, now, now,
            fb_user['uid'], int(fb_user['email_verified']), int(fb_user['phone_verified'])
        )
    )
    conn.commit()
    cursor.execute("SELECT * FROM buyers WHERE id = ?;", (buyer_id,))
    created = cursor.fetchone()
    conn.close()

    created_ver = int(created['token_version'] or 1) if 'token_version' in created.keys() else 1
    token = create_signed_token('buyer', created['id'], {'firebase_uid': fb_user['uid'], 'ver': created_ver})
    return jsonify({'success': True, 'token': token, 'buyer': _serialize_buyer(created)}), 201


@app.route('/api/buyer/signup', methods=['POST'])
@rate_limit(max_requests=10, window_seconds=60)
def buyer_signup():
    if get_firebase_web_config()['configured'] or os.environ.get('CARZOO_STRICT_FIREBASE', '0') == '1':
        return jsonify({
            'error': 'Please sign up via Firebase Email Verification or Phone OTP.',
            'code': 'USE_FIREBASE_AUTH'
        }), 400

    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    phone = (data.get('phone') or '').strip()
    email = (data.get('email') or '').strip()
    password = (data.get('password') or '').strip()

    digits = normalize_buyer_phone(phone)
    if not name or len(digits) < 10 or '@' not in email or '.' not in email.split('@')[-1]:
        return jsonify({'error': 'Please provide a valid full name, 10-digit phone number, and email address.'}), 400
    if len(password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters long.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, phone, email FROM buyers;")
    for existing in cursor.fetchall():
        if normalize_buyer_phone(existing['phone']) == digits or (existing['email'] or '').strip().lower() == email.lower():
            conn.close()
            return jsonify({'error': 'An account with this phone number or email already exists. Please login instead.', 'code': 'ALREADY_EXISTS'}), 409

    now = datetime.utcnow().isoformat()
    buyer_id = f"buy-{uuid.uuid4().hex[:6]}"
    cursor.execute(
        "INSERT INTO buyers (id, name, phone, email, password_hash, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, ?, ?);",
        (buyer_id, name, digits, email.lower(), hash_password(password), now, now)
    )
    conn.commit()
    cursor.execute("SELECT * FROM buyers WHERE id = ?;", (buyer_id,))
    created = cursor.fetchone()
    conn.close()

    token = create_signed_token('buyer', buyer_id, {'ver': 1})
    return jsonify({
        'success': True,
        'token': token,
        'buyer': _serialize_buyer(created)
    }), 201


@app.route('/api/buyer/login', methods=['POST'])
@rate_limit(max_requests=15, window_seconds=60)
def buyer_login():
    if get_firebase_web_config()['configured'] or os.environ.get('CARZOO_STRICT_FIREBASE', '0') == '1':
        return jsonify({
            'error': 'Please log in via Firebase Email Verification or Phone OTP.',
            'code': 'USE_FIREBASE_AUTH'
        }), 400

    data = request.get_json() or {}
    identifier = (data.get('identifier') or data.get('email') or data.get('phone') or '').strip()
    password = (data.get('password') or '').strip()

    if not identifier:
        return jsonify({'error': 'Please enter your registered phone number or email.'}), 400
    if len(password) < 4:
        return jsonify({'error': 'Please enter your password.'}), 400

    id_digits = normalize_buyer_phone(identifier)
    is_email = '@' in identifier

    conn = get_db()
    cursor = conn.cursor()
    row = None
    if is_email:
        cursor.execute("SELECT * FROM buyers WHERE LOWER(TRIM(email)) = LOWER(?);", (identifier,))
        row = cursor.fetchone()
    else:
        if len(id_digits) < 10:
            conn.close()
            return jsonify({'error': 'Please enter a valid 10-digit phone number or email address.'}), 400
        cursor.execute("SELECT * FROM buyers;")
        for candidate in cursor.fetchall():
            if normalize_buyer_phone(candidate['phone']) == id_digits:
                row = candidate
                break

    if not row:
        conn.close()
        return jsonify({'error': 'No account found with that phone or email. Please Sign Up first.', 'code': 'NOT_FOUND'}), 404

    stored_hash = row['password_hash'] if 'password_hash' in row.keys() else None
    if not stored_hash:
        conn.close()
        return jsonify({'error': 'Account requires Firebase verification to sign in.', 'code': 'USE_FIREBASE_AUTH'}), 403

    if not verify_password(stored_hash, password):
        conn.close()
        return jsonify({'error': 'Incorrect password. Please try again.'}), 401

    now = datetime.utcnow().isoformat()
    if not stored_hash.startswith(('pbkdf2:', 'scrypt:')):
        cursor.execute("UPDATE buyers SET password_hash = ?, last_login_at = ? WHERE id = ?;", (hash_password(password), now, row['id']))
    else:
        cursor.execute("UPDATE buyers SET last_login_at = ? WHERE id = ?;", (now, row['id']))
    conn.commit()
    cursor.execute("SELECT * FROM buyers WHERE id = ?;", (row['id'],))
    updated = cursor.fetchone()
    conn.close()

    updated_ver = int(updated['token_version'] or 1) if 'token_version' in updated.keys() else 1
    token = create_signed_token('buyer', updated['id'], {'ver': updated_ver})
    return jsonify({
        'success': True,
        'token': token,
        'buyer': _serialize_buyer(updated)
    })


@app.route('/api/buyer/reset-password', methods=['POST'])
@rate_limit(max_requests=10, window_seconds=60)
def buyer_reset_password():
    """Disabled unauthenticated password reset; requires Firebase password reset email or Phone OTP verification."""
    return jsonify({
        'error': 'Direct unauthenticated password reset is disabled for security. Use Firebase Forgot Password email link or Phone OTP login.',
        'code': 'FIREBASE_RESET_REQUIRED'
    }), 403


def _find_buyer_row(cursor, buyer_id='', phone='', email=''):
    """Locate a buyer record by id, normalized 10-digit phone, or trimmed lowercase email."""
    if buyer_id:
        cursor.execute("SELECT * FROM buyers WHERE id = ?;", (buyer_id.strip(),))
        row = cursor.fetchone()
        if row:
            return row
    digits = normalize_buyer_phone(phone)
    if len(digits) >= 10:
        cursor.execute("SELECT * FROM buyers;")
        for candidate in cursor.fetchall():
            if normalize_buyer_phone(candidate['phone']) == digits:
                return candidate
    if email and '@' in email:
        cursor.execute("SELECT * FROM buyers WHERE LOWER(TRIM(email)) = LOWER(?);", (email.strip(),))
        return cursor.fetchone()
    return None


@app.route('/api/buyer/profile', methods=['GET', 'PUT'])
@require_buyer_auth
def buyer_profile():
    auth_buyer_id = g.auth_buyer_id
    conn = get_db()
    cursor = conn.cursor()

    row = _find_buyer_row(cursor, buyer_id=auth_buyer_id)
    if not row:
        conn.close()
        return jsonify({'error': 'Buyer account not found.'}), 404

    if request.method == 'GET':
        requested_id = (request.args.get('buyer_id') or '').strip()
        if requested_id and requested_id != auth_buyer_id:
            conn.close()
            return jsonify({'error': 'Forbidden: cannot view another buyer profile.'}), 403

        lookup_phone = normalize_buyer_phone(row['phone'])
        lookup_email = (row['email'] or '').strip().lower()

        cursor.execute("""
            SELECT e.id, e.vehicle_id, e.showroom_id, e.buyer_name, e.buyer_phone,
                   e.buyer_email, e.preferred_date, e.message, e.status, e.created_at,
                   v.brand AS vehicle_brand, v.model AS vehicle_model, v.year AS vehicle_year,
                   v.price AS vehicle_price,
                   s.name AS showroom_name, s.phone AS showroom_phone, s.city AS showroom_city
            FROM enquiries e
            LEFT JOIN vehicles v ON e.vehicle_id = v.id
            LEFT JOIN showrooms s ON e.showroom_id = s.id
            ORDER BY e.created_at DESC
            LIMIT 100;
        """)
        enquiries = []
        for erow in cursor.fetchall():
            ephone = normalize_buyer_phone(erow['buyer_phone'] or '')
            eemail = (erow['buyer_email'] or '').strip().lower()
            phone_match = bool(lookup_phone and len(lookup_phone) >= 10 and ephone == lookup_phone)
            email_match = bool(lookup_email and '@' in lookup_email and eemail == lookup_email)
            if not (phone_match or email_match):
                continue
            v_title = ' '.join(
                str(x) for x in [erow['vehicle_year'] or '', erow['vehicle_brand'] or '', erow['vehicle_model'] or ''] if x
            ).strip()
            enquiries.append({
                'id': erow['id'],
                'vehicle_id': erow['vehicle_id'],
                'vehicle_title': v_title or erow['vehicle_id'],
                'vehicle_price': erow['vehicle_price'],
                'showroom_id': erow['showroom_id'],
                'showroom_name': erow['showroom_name'] or 'Verified Showroom',
                'showroom_phone': erow['showroom_phone'] or '',
                'showroom_city': erow['showroom_city'] or '',
                'preferred_date': erow['preferred_date'] or '',
                'message': erow['message'] or '',
                'status': erow['status'] or 'New',
                'created_at': erow['created_at'] or ''
            })
            if len(enquiries) >= 25:
                break

        conn.close()
        return jsonify({'success': True, 'buyer': _serialize_buyer(row), 'enquiries': enquiries})

    data = request.get_json() or {}
    requested_id = (data.get('buyer_id') or data.get('id') or '').strip()
    if requested_id and requested_id != auth_buyer_id:
        conn.close()
        return jsonify({'error': 'Forbidden: cannot modify another buyer profile.'}), 403

    name = (data.get('name') or '').strip()
    phone = (data.get('phone') or '').strip()
    email = (data.get('email') or '').strip().lower()

    digits = normalize_buyer_phone(phone)
    if not name or len(digits) < 10 or '@' not in email or '.' not in email.split('@')[-1]:
        conn.close()
        return jsonify({'error': 'Please provide a valid full name, 10-digit phone number, and email address.'}), 400

    cursor.execute("SELECT id, phone, email FROM buyers WHERE id != ?;", (row['id'],))
    for other in cursor.fetchall():
        if normalize_buyer_phone(other['phone']) == digits or (other['email'] or '').strip().lower() == email:
            conn.close()
            return jsonify({'error': 'Another account already uses that phone number or email address.'}), 409

    email_changed = email != (row['email'] or '').strip().lower()
    phone_changed = digits != normalize_buyer_phone(row['phone'])

    cursor.execute(
        """
        UPDATE buyers
        SET name = ?, phone = ?, email = ?,
            email_verified = CASE WHEN ? = 1 THEN 0 ELSE email_verified END,
            phone_verified = CASE WHEN ? = 1 THEN 0 ELSE phone_verified END
        WHERE id = ?;
        """,
        (name, digits, email, int(email_changed), int(phone_changed), row['id'])
    )
    conn.commit()
    cursor.execute("SELECT * FROM buyers WHERE id = ?;", (row['id'],))
    updated = cursor.fetchone()
    conn.close()

    return jsonify({'success': True, 'buyer': _serialize_buyer(updated)})


SUBSCRIPTION_PLANS = {
    'monthly': {
        'plan_code': 'monthly',
        'plan_name': '1 Month Plan',
        'billing_cycle': '1 Month',
        'price_inr': 125,
        'max_listings': 50
    },
    'yearly': {
        'plan_code': 'yearly',
        'plan_name': 'Yearly Plan',
        'billing_cycle': 'Yearly',
        'price_inr': 1500,
        'max_listings': 250
    }
}


@app.route('/api/showroom/subscription', methods=['GET', 'POST'])
@require_showroom_auth
def showroom_subscription():
    showroom_id = g.auth_showroom_id
    if request.method == 'GET':
        requested_id = (request.args.get('showroom_id') or '').strip()
        if requested_id and requested_id != showroom_id:
            return jsonify({'error': 'Forbidden: cannot access another showroom subscription.'}), 403
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM showroom_subscriptions WHERE showroom_id = ?;", (showroom_id,))
        row = cursor.fetchone()
        if not row:
            now_iso = datetime.utcnow().isoformat()
            renews_iso = f"{datetime.utcnow().year + 1}-{datetime.utcnow().month:02d}-{min(datetime.utcnow().day, 28):02d}"
            cursor.execute("""
            INSERT INTO showroom_subscriptions (showroom_id, plan_code, plan_name, billing_cycle, price_inr, max_listings, status, started_at, renews_at, updated_at)
            VALUES (?, 'yearly', 'Yearly Plan', 'Yearly', 1500, 250, 'Active', ?, ?, ?);
            """, (showroom_id, now_iso[:10], renews_iso, now_iso))
            conn.commit()
            cursor.execute("SELECT * FROM showroom_subscriptions WHERE showroom_id = ?;", (showroom_id,))
            row = cursor.fetchone()
        conn.close()
        return jsonify({'success': True, 'subscription': dict(row), 'plans': list(SUBSCRIPTION_PLANS.values())})

    data = request.get_json() or {}
    requested_id = (data.get('showroom_id') or '').strip()
    if requested_id and requested_id != showroom_id:
        return jsonify({'error': 'Forbidden: cannot modify another showroom subscription.'}), 403
    plan_code = (data.get('plan_code') or '').strip().lower()
    if plan_code not in SUBSCRIPTION_PLANS:
        return jsonify({'error': 'Valid plan_code is required.'}), 400

    plan = SUBSCRIPTION_PLANS[plan_code]
    now = datetime.utcnow()
    now_iso = now.isoformat()
    if plan['billing_cycle'] in ('Monthly', '1 Month'):
        next_m = (now.month % 12) + 1
        next_y = now.year + (1 if now.month == 12 else 0)
        renews_iso = f"{next_y}-{next_m:02d}-{min(now.day, 28):02d}"
    else:
        renews_iso = f"{now.year + 1}-{now.month:02d}-{min(now.day, 28):02d}"

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO showroom_subscriptions (showroom_id, plan_code, plan_name, billing_cycle, price_inr, max_listings, status, started_at, renews_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'Active', ?, ?, ?)
    ON CONFLICT(showroom_id) DO UPDATE SET
        plan_code = excluded.plan_code,
        plan_name = excluded.plan_name,
        billing_cycle = excluded.billing_cycle,
        price_inr = excluded.price_inr,
        max_listings = excluded.max_listings,
        status = 'Active',
        started_at = excluded.started_at,
        renews_at = excluded.renews_at,
        updated_at = excluded.updated_at;
    """, (showroom_id, plan['plan_code'], plan['plan_name'], plan['billing_cycle'], plan['price_inr'], plan['max_listings'], now_iso[:10], renews_iso, now_iso))
    conn.commit()
    cursor.execute("SELECT * FROM showroom_subscriptions WHERE showroom_id = ?;", (showroom_id,))
    updated = dict(cursor.fetchone())
    conn.close()
    return jsonify({'success': True, 'subscription': updated, 'message': f"Subscribed to {plan['plan_name']} successfully!"})


@app.route('/api/public/enquire', methods=['POST'])
@rate_limit(max_requests=12, window_seconds=60)
def submit_buyer_enquiry():
    data = request.get_json() or {}
    vehicle_id = (data.get('vehicle_id') or '').strip()
    buyer_name = (data.get('buyer_name') or '').strip()[:100]
    buyer_phone = (data.get('buyer_phone') or '').strip()[:25]
    buyer_email = (data.get('buyer_email') or '').strip()[:120]
    message = (data.get('message') or '').strip()[:500]
    preferred_date = (data.get('preferred_date') or '').strip()[:40]

    if not vehicle_id or not buyer_name or len(normalize_buyer_phone(buyer_phone)) < 10:
        return jsonify({'error': 'Vehicle ID, your name, and a valid 10-digit mobile number are required.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    # Find showroom_id from vehicle
    cursor.execute("SELECT showroom_id FROM vehicles WHERE id = ?;", (vehicle_id,))
    v_row = cursor.fetchone()
    if not v_row:
        conn.close()
        return jsonify({'error': 'Vehicle not found.'}), 404

    showroom_id = v_row['showroom_id']
    enq_id = f"enq-{uuid.uuid4().hex[:6]}"

    cursor.execute("""
    INSERT INTO enquiries (id, vehicle_id, showroom_id, buyer_name, buyer_phone, buyer_email, preferred_date, message, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'New', ?);
    """, (
        enq_id,
        vehicle_id,
        showroom_id,
        buyer_name,
        buyer_phone,
        buyer_email,
        preferred_date,
        message or 'Interested in this vehicle. Please call with inspection details.',
        datetime.utcnow().isoformat()
    ))
    conn.commit()

    # Get showroom phone/whatsapp to return to buyer
    cursor.execute("SELECT name, phone, whatsapp FROM showrooms WHERE id = ?;", (showroom_id,))
    s_row = cursor.fetchone()
    conn.close()

    return jsonify({
        'success': True,
        'enquiry_id': enq_id,
        'showroom': {
            'name': s_row['name'],
            'phone': s_row['phone'],
            'whatsapp': s_row['whatsapp']
        },
        'message': f"Your enquiry has been delivered directly to {s_row['name']}! You can also call them directly."
    }), 201

# -------------------------------------------------------------
# MAIN LAUNCHER
# -------------------------------------------------------------
def run_server(port: int = None):
    port = int(port or os.environ.get("PORT", 5000))
    ip = get_local_network_ip()
    debug_mode = os.environ.get("FLASK_DEBUG", "0") == "1"
    use_wsgi = (not debug_mode) and os.environ.get("CARZOO_WSGI", "1") == "1"
    print("=============================================================")
    print("  CARZOO: Two Connected Platforms Running on One Backend")
    print("=============================================================")
    print(f"  [1] Public Buyer Marketplace: http://127.0.0.1:{port}/people")
    print(f"  [2] Showroom Partner Portal:  http://127.0.0.1:{port}/dealer")
    print("-------------------------------------------------------------")
    print("  MOBILE PHONE WI-FI ACCESS (Open on phone browser):")
    print(f"  >> Buyer App:    http://{ip}:{port}/people")
    print(f"  >> Showroom App: http://{ip}:{port}/dealer")
    print(f"  >> Mobile Hub:   http://{ip}:{port}/mobile")
    print("=============================================================")
    if use_wsgi:
        try:
            from waitress import serve
            print(f"  Serving via Waitress production WSGI on 0.0.0.0:{port}")
            serve(app, host='0.0.0.0', port=port, threads=8)
            return
        except ImportError:
            pass
    app.run(host='0.0.0.0', port=port, debug=debug_mode)


if __name__ == '__main__':
    run_server()

