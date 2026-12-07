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
from flask import Flask, request, jsonify, send_from_directory, redirect, g, make_response
from flask_cors import CORS

import security_core
from security_core import (
    hash_password,
    verify_password,
    verify_dummy_password,
    needs_password_rehash,
    enforce_login_timing,
    make_generic_login_failure,
    make_neutral_email_response,
    make_plain_404,
    constant_time_equals,
    verify_totp_code,
    get_client_ip,
    get_device_fp,
    sanitize_text as _sanitize_text,
    is_valid_email as _is_valid_email,
    is_decoy_identifier,
    is_hostile_probe_path,
    record_security_event,
    get_risk_escalation,
    sign_scoped_payload,
    verify_scoped_payload,
    issue_challenge,
    verify_challenge,
    create_ctrl_session,
    get_valid_ctrl_session,
    record_ctrl_audit,
    HOT_CACHE,
)
from upload_worker import UploadProcessingQueue, detect_image_mime, strip_metadata_and_save

try:
    from dotenv import load_dotenv
except ImportError:
    load_dotenv = None

try:
    import razorpay
    from razorpay import errors as razorpay_errors
except ImportError:
    razorpay = None
    razorpay_errors = None

try:
    import firebase_admin
    from firebase_admin import credentials as firebase_credentials, auth as firebase_auth
except ImportError:
    firebase_admin = None
    firebase_credentials = None
    firebase_auth = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)

if load_dotenv is not None:
    load_dotenv(os.path.join(ROOT_DIR, '.env'))
    load_dotenv(os.path.join(BASE_DIR, '.env'))
STATIC_DIR = os.path.join(ROOT_DIR, 'static')
UPLOADS_DIR = os.path.join(STATIC_DIR, 'uploads')
DB_PATH = os.path.join(BASE_DIR, 'carzoo.db')
SECRET_KEY_PATH = os.path.join(BASE_DIR, '.secret_key')
DEFAULT_FIREBASE_SA_PATH = os.path.join(BASE_DIR, 'firebase-service-account.json')
FIREBASE_WEB_CONFIG_PATH = os.path.join(BASE_DIR, 'firebase-web-config.json')

os.makedirs(UPLOADS_DIR, exist_ok=True)
UPLOAD_WORKER = UploadProcessingQueue(UPLOADS_DIR, num_workers=4)

app = Flask(__name__, static_folder=STATIC_DIR)
app.config['MAX_CONTENT_LENGTH'] = 6 * 1024 * 1024  # 6 MB max request payload
app.config['DEBUG'] = False
app.config['TESTING'] = False
app.config['PROPAGATE_EXCEPTIONS'] = False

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
app.config['CORS_ALLOW_PRIVATE_NETWORK'] = True
CORS(
    app,
    resources={
        r"/api/*": {
            "origins": _cors_origins,
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization", "Idempotency-Key", "X-Device-ID", "X-Captcha-Token", "X-Captcha-Answer"],
            "allow_private_network": True,
            "max_age": 600,
        }
    },
)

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
_CREATED_ORDERS_CACHE = {}


def _get_razorpay_credentials():
    """Load Razorpay credentials strictly from environment variables."""
    key_id = os.environ.get('RAZORPAY_KEY_ID', '').strip()
    key_secret = os.environ.get('RAZORPAY_KEY_SECRET', '').strip()
    return key_id, key_secret


def _get_razorpay_client():
    """Return configured Razorpay SDK client or (None, key_id, error_msg)."""
    key_id, key_secret = _get_razorpay_credentials()
    if razorpay is None:
        return None, key_id, 'Razorpay SDK is not installed on the server.'
    if not key_id or not key_secret:
        return None, key_id, 'Razorpay API keys are not configured on the server.'
    return razorpay.Client(auth=(key_id, key_secret)), key_id, None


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
    return {'configured': configured, 'config': cfg, 'sdk_ready': FIREBASE_READY}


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
    """Verify a Firebase ID token and optionally enforce email/phone verification."""
    if not init_firebase() or firebase_auth is None:
        return None, ('FIREBASE_UNAVAILABLE', 'Verification SDK is not configured on the server.', 503)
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


def _sanitize_text(val, max_len: int = 250) -> str:
    """Strip null bytes and control characters, trim whitespace, and enforce maximum length."""
    if val is None:
        return ''
    cleaned = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', str(val))
    return cleaned.strip()[:max_len]


def _is_valid_email(email: str) -> bool:
    if not email or len(email) > 120:
        return False
    return bool(re.fullmatch(r'[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+', email))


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


def rate_limit(max_requests: int = 20, window_seconds: int = 60):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            client_ip = get_client_ip()
            key = f"{fn.__name__}:{client_ip}"
            if not HOT_CACHE.check_rate_limit(key, max_requests, window_seconds):
                return jsonify({'error': 'Too many requests. Please wait a moment and try again.'}), 429
            return fn(*args, **kwargs)
        return wrapper
    return decorator


_CSP_POLICY = (
    "default-src 'self'; "
    "script-src 'self' 'unsafe-inline' https://www.gstatic.com https://apis.google.com https://checkout.razorpay.com https://www.google.com https://www.recaptcha.net; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "font-src 'self' data: https://fonts.gstatic.com; "
    "img-src 'self' data: blob: https:; "
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://api.razorpay.com https://lumberjack.razorpay.com https://checkout.razorpay.com; "
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.firebaseapp.com https://www.google.com https://www.recaptcha.net; "
    "worker-src 'self'; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "form-action 'self' https://api.razorpay.com; "
    "frame-ancestors 'self'"
)


@app.before_request
def enforce_https_and_block_sourcemaps():
    if request.path.endswith('.map'):
        return make_plain_404()
    if os.environ.get('CARZOO_FORCE_HTTPS', '0') == '1':
        proto = request.headers.get('X-Forwarded-Proto', 'http').split(',')[0].strip().lower()
        if not request.is_secure and proto != 'https' and request.path != '/health':
            return redirect(request.url.replace('http://', 'https://', 1), code=301)


@app.after_request
def apply_security_headers(response):
    response.headers.setdefault('Content-Security-Policy', _CSP_POLICY)
    response.headers.setdefault('X-Content-Type-Options', 'nosniff')
    response.headers.setdefault('X-Frame-Options', 'SAMEORIGIN')
    response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.headers.setdefault('Permissions-Policy', 'geolocation=(), microphone=()')
    response.headers.setdefault('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
    response.headers.setdefault('X-Permitted-Cross-Domain-Policies', 'none')
    if request.path.startswith('/api/'):
        response.headers.setdefault('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        response.headers.setdefault('Pragma', 'no-cache')
    if request.is_secure or os.environ.get('CARZOO_FORCE_HTTPS', '0') == '1':
        response.headers.setdefault('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    return response


def _log_probe_and_plain_404():
    """Return identical plain 404 while silently logging hostile probe paths."""
    if is_hostile_probe_path(request.path):
        conn = None
        try:
            conn = get_db()
            record_security_event(
                conn,
                get_client_ip(),
                get_device_fp(),
                request.headers.get('User-Agent', ''),
                request.path,
                f"probe_path:{request.path[:64]}",
                3,
                "plain_404_logged",
            )
        except Exception:
            pass
        finally:
            if conn is not None:
                try:
                    conn.close()
                except Exception:
                    pass
    return make_plain_404()


@app.errorhandler(404)
def handle_not_found(err):
    return _log_probe_and_plain_404()


@app.errorhandler(405)
def handle_method_not_allowed(err):
    return jsonify({'error': 'Method not allowed.'}), 405


@app.errorhandler(413)
def handle_payload_too_large(err):
    return jsonify({'error': 'Request payload exceeds maximum allowed size (6 MB).'}), 413


@app.errorhandler(500)
def handle_internal_error(err):
    return jsonify({'error': 'An internal server error occurred.'}), 500


# -------------------------------------------------------------
# DATABASE SETUP & INITIAL SEEDING
# -------------------------------------------------------------
def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 10000;")
    return conn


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
            cursor.execute("SELECT id, verified, COALESCE(status, 'Active') AS status, COALESCE(token_version, 1) AS token_version FROM showrooms WHERE id = ?;", (payload['sub'],))
            row = cursor.fetchone()
            conn.close()
            if not row or not row['verified'] or row['status'] != 'Active':
                return jsonify({'error': 'Showroom account not available.'}), 403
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
        if not row or (row['status'] if 'status' in row.keys() else 'Active') != 'Active':
            return jsonify({'error': 'No active verified showroom account is linked to this user.'}), 403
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
            cursor.execute("SELECT id, COALESCE(status, 'Active') AS status, COALESCE(token_version, 1) AS token_version FROM buyers WHERE id = ?;", (payload['sub'],))
            row = cursor.fetchone()
            conn.close()
            if not row or row['status'] != 'Active':
                return jsonify({'error': 'Buyer account not available.'}), 403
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
        if not row or (row['status'] if 'status' in row.keys() else 'Active') != 'Active':
            return jsonify({'error': 'Active buyer profile not found for this verified account.'}), 404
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
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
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
        status TEXT DEFAULT 'Active',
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
    if 'status' not in showroom_cols:
        cursor.execute("ALTER TABLE showrooms ADD COLUMN status TEXT DEFAULT 'Active';")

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

    # Add governance/lifecycle columns cleanly if missing
    cursor.execute("PRAGMA table_info(vehicles);")
    veh_cols = {r[1] for r in cursor.fetchall()}
    if 'removed_reason' not in veh_cols:
        cursor.execute("ALTER TABLE vehicles ADD COLUMN removed_reason TEXT;")

    cursor.execute("PRAGMA table_info(showroom_requests);")
    req_cols = {r[1] for r in cursor.fetchall()}
    if 'proof_doc_url' not in req_cols:
        cursor.execute("ALTER TABLE showroom_requests ADD COLUMN proof_doc_url TEXT;")
    if 'decision_reason' not in req_cols:
        cursor.execute("ALTER TABLE showroom_requests ADD COLUMN decision_reason TEXT;")
    if 'decided_at' not in req_cols:
        cursor.execute("ALTER TABLE showroom_requests ADD COLUMN decided_at TEXT;")
    if 'password_hash' not in req_cols:
        cursor.execute("ALTER TABLE showroom_requests ADD COLUMN password_hash TEXT;")

    cursor.execute("PRAGMA table_info(buyers);")
    b_cols = {r[1] for r in cursor.fetchall()}
    if 'status' not in b_cols:
        cursor.execute("ALTER TABLE buyers ADD COLUMN status TEXT DEFAULT 'Active';")

    # Security logs & per-IP/device risk escalation tables
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS security_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        created_at TEXT NOT NULL,
        ip TEXT NOT NULL,
        device_fp TEXT,
        user_agent TEXT,
        path TEXT,
        decoy_hit TEXT,
        risk_score INTEGER DEFAULT 0,
        action_taken TEXT
    );
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS security_risk_profiles (
        profile_key TEXT PRIMARY KEY,
        ip TEXT NOT NULL,
        device_fp TEXT NOT NULL,
        risk_score INTEGER DEFAULT 0,
        blocked_until REAL DEFAULT 0,
        last_event_ts REAL DEFAULT 0
    );
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS decoy_accounts (
        identifier TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
    );
    """)
    for decoy_name in security_core.DECOY_IDENTIFIERS:
        cursor.execute("SELECT identifier FROM decoy_accounts WHERE identifier = ?;", (decoy_name,))
        if not cursor.fetchone():
            cursor.execute(
                "INSERT INTO decoy_accounts (identifier, password_hash, created_at) VALUES (?, ?, ?);",
                (decoy_name, hash_password(secrets.token_urlsafe(32)), datetime.utcnow().isoformat())
            )

    # Hidden oversight operators, sessions, and audit logs (credentials strictly from env vars)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS ctrl_operators (
        id TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        totp_secret TEXT,
        role TEXT NOT NULL DEFAULT 'ctrl',
        status TEXT NOT NULL DEFAULT 'Active',
        created_at TEXT NOT NULL
    );
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS ctrl_sessions (
        sid_hash TEXT PRIMARY KEY,
        operator_id TEXT NOT NULL,
        csrf_token TEXT NOT NULL,
        ip TEXT,
        user_agent TEXT,
        created_at TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        revoked INTEGER DEFAULT 0
    );
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS ctrl_audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_id TEXT NOT NULL,
        action TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        reason TEXT,
        details_json TEXT,
        ip TEXT,
        created_at TEXT NOT NULL
    );
    """)

    ctrl_id = os.environ.get('CARZOO_CTRL_ID', '').strip()
    ctrl_pw = os.environ.get('CARZOO_CTRL_PASSWORD', '').strip()
    ctrl_totp = os.environ.get('CARZOO_CTRL_TOTP_SECRET', '').strip()
    if ctrl_id and ctrl_pw and ctrl_id.lower() not in security_core.DECOY_IDENTIFIERS:
        cursor.execute("SELECT id, password_hash, totp_secret FROM ctrl_operators WHERE id = ?;", (ctrl_id,))
        op_row = cursor.fetchone()
        if not op_row:
            cursor.execute(
                "INSERT INTO ctrl_operators (id, password_hash, totp_secret, role, status, created_at) VALUES (?, ?, ?, 'ctrl', 'Active', ?);",
                (ctrl_id, hash_password(ctrl_pw), ctrl_totp, datetime.utcnow().isoformat())
            )
        else:
            if not verify_password(op_row['password_hash'], ctrl_pw):
                cursor.execute("UPDATE ctrl_operators SET password_hash = ? WHERE id = ?;", (hash_password(ctrl_pw), ctrl_id))
            if ctrl_totp and not constant_time_equals(op_row['totp_secret'] or '', ctrl_totp):
                cursor.execute("UPDATE ctrl_operators SET totp_secret = ? WHERE id = ?;", (ctrl_totp, ctrl_id))

    # Verified payment transactions, chat, idempotency, and presigned uploads
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS payment_transactions (
        order_id TEXT PRIMARY KEY,
        payment_id TEXT NOT NULL,
        showroom_id TEXT NOT NULL,
        plan_code TEXT,
        amount_inr INTEGER NOT NULL,
        currency TEXT NOT NULL DEFAULT 'INR',
        status TEXT NOT NULL DEFAULT 'Verified',
        created_at TEXT NOT NULL
    );
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY,
        vehicle_id TEXT NOT NULL,
        showroom_id TEXT NOT NULL,
        buyer_id TEXT,
        sender_role TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL
    );
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS idempotency_keys (
        idem_key TEXT PRIMARY KEY,
        showroom_id TEXT NOT NULL,
        status_code INTEGER NOT NULL,
        response_json TEXT NOT NULL,
        created_at TEXT NOT NULL
    );
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS upload_presigns (
        upload_id TEXT PRIMARY KEY,
        showroom_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        used INTEGER DEFAULT 0
    );
    """)

    # Performance & scaling indexes
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_vehicles_showroom_created ON vehicles(showroom_id, created_at DESC);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_vehicles_brand_price_status ON vehicles(brand, price, status);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_vehicles_status_created ON vehicles(status, created_at DESC);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_showrooms_city_status ON showrooms(city, status, verified);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_buyers_email_status ON buyers(email, status);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_buyers_phone ON buyers(phone);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_enquiries_showroom_created ON enquiries(showroom_id, created_at DESC);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_sec_logs_created_ip ON security_logs(created_at DESC, ip);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_chat_veh_created ON chat_messages(vehicle_id, created_at DESC);")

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
@rate_limit(max_requests=60, window_seconds=60)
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
@rate_limit(max_requests=30, window_seconds=60)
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


@app.route('/robots.txt')
def serve_robots_txt():
    return app.response_class("User-agent: *\nAllow: /\nAllow: /buyer\nAllow: /dealer\n", status=200, mimetype='text/plain')


@app.route('/sitemap.xml')
def serve_sitemap_xml():
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        '<url><loc>/</loc></url>'
        '<url><loc>/buyer</loc></url>'
        '<url><loc>/dealer</loc></url>'
        '</urlset>'
    )
    return app.response_class(xml, status=200, mimetype='application/xml')


@app.route('/health', methods=['GET'])
def health_check():
    """Unlinked health endpoint verifying DB connectivity, cache mode, and worker queue."""
    conn = None
    try:
        conn = get_db()
        conn.execute("SELECT 1;").fetchone()
        return jsonify({
            'status': 'ok',
            'db': 'ok',
            'cache': HOT_CACHE.backend_mode(),
            'upload_queue': UPLOAD_WORKER.queue_depth()
        }), 200
    except Exception:
        return jsonify({'status': 'degraded'}), 503
    finally:
        if conn is not None:
            try:
                conn.close()
            except Exception:
                pass


@app.route('/<path:filename>')
def serve_root_files(filename):
    safe_name = os.path.basename(filename)
    if filename != safe_name or safe_name not in ALLOWED_ROOT_FILES:
        return _log_probe_and_plain_404()
    full_path = os.path.join(ROOT_DIR, safe_name)
    if os.path.isfile(full_path):
        return send_from_directory(ROOT_DIR, safe_name)
    return _log_probe_and_plain_404()


# -------------------------------------------------------------
# FIREBASE CONFIGURATION & VERIFICATION ENDPOINTS
# -------------------------------------------------------------
@app.route('/api/firebase-config', methods=['GET'])
@rate_limit(max_requests=60, window_seconds=60)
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


@app.route('/api/uploads/presign', methods=['POST'])
@require_showroom_auth
@rate_limit(max_requests=60, window_seconds=60)
def presign_vehicle_upload():
    """Issue short-lived HMAC-signed direct upload URL (with S3/Cloud hook or direct local target)."""
    showroom_id = g.auth_showroom_id
    upload_id = f"upl-{uuid.uuid4().hex[:12]}"
    conn = get_db()
    conn.execute(
        "INSERT INTO upload_presigns (upload_id, showroom_id, created_at, used) VALUES (?, ?, ?, 0);",
        (upload_id, showroom_id, datetime.utcnow().isoformat())
    )
    conn.commit()
    conn.close()

    tok = sign_scoped_payload(_SIGNING_SECRET, 'direct_upload', {'uid': upload_id, 'sid': showroom_id}, ttl_seconds=300)
    return jsonify({
        'success': True,
        'upload_id': upload_id,
        'upload_url': f"/api/uploads/direct/{upload_id}?sig={tok}",
        'method': 'PUT',
        'expires_in': 300,
        'max_bytes': 5 * 1024 * 1024
    })


@app.route('/api/uploads/direct/<upload_id>', methods=['PUT', 'POST'])
@rate_limit(max_requests=60, window_seconds=60)
def direct_vehicle_upload(upload_id):
    """Accept presigned direct image upload, strip EXIF metadata, and queue thumbnail worker."""
    sig = (request.args.get('sig') or '').strip()
    payload = verify_scoped_payload(_SIGNING_SECRET, sig, 'direct_upload')
    if not payload or not constant_time_equals(payload.get('uid', ''), upload_id):
        return jsonify({'error': 'Invalid or expired upload signature.'}), 403

    showroom_id = payload.get('sid', '')
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT showroom_id, used FROM upload_presigns WHERE upload_id = ?;", (upload_id,))
    row = cursor.fetchone()
    if not row or row['showroom_id'] != showroom_id or int(row['used'] or 0) == 1:
        conn.close()
        return jsonify({'error': 'Upload URL already used or invalid.'}), 403

    raw_bytes = None
    if 'photo' in request.files:
        raw_bytes = request.files['photo'].read(5 * 1024 * 1024 + 1)
    elif request.data:
        raw_bytes = request.data[:5 * 1024 * 1024 + 1]
    else:
        data = request.get_json(silent=True) or {}
        if isinstance(data.get('base64'), str):
            b64_str = data['base64'].split(',', 1)[-1]
            try:
                raw_bytes = base64.b64decode(b64_str, validate=True)
            except Exception:
                raw_bytes = None

    if not raw_bytes:
        conn.close()
        return jsonify({'error': 'No image data provided.'}), 400
    if len(raw_bytes) > 5 * 1024 * 1024:
        conn.close()
        return jsonify({'error': 'Image exceeds 5 MB upload limit.'}), 413
    if not detect_image_mime(raw_bytes):
        conn.close()
        return jsonify({'error': 'Invalid image format. Only JPEG, PNG, and WEBP are allowed.'}), 400

    cursor.execute("UPDATE upload_presigns SET used = 1 WHERE upload_id = ?;", (upload_id,))
    conn.commit()
    conn.close()

    try:
        job = UPLOAD_WORKER.submit_sync_and_thumb(raw_bytes, showroom_id, upload_id=upload_id)
        return jsonify({'success': True, **job}), 200
    except Exception:
        return jsonify({'error': 'Invalid or corrupted image file.'}), 400


@app.route('/api/uploads/status/<job_id>', methods=['GET'])
@require_showroom_auth
@rate_limit(max_requests=60, window_seconds=60)
def get_upload_job_status(job_id):
    job = UPLOAD_WORKER.get_status(job_id)
    if not job or job.get('showroom_id') != g.auth_showroom_id:
        return jsonify({'error': 'Upload job not found.'}), 404
    return jsonify({'success': True, 'job': job})


@app.route('/api/upload-photo', methods=['POST'])
@require_showroom_auth
@rate_limit(max_requests=40, window_seconds=60)
def upload_photo():
    """
    Accepts authenticated uploaded car photo, validates magic bytes,
    strips EXIF/GPS metadata, compresses safely, and enqueues thumbnails.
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
        if not detect_image_mime(raw_bytes):
            return jsonify({'error': 'Invalid image format. Only JPEG, PNG, and WEBP are allowed.'}), 400

        job = UPLOAD_WORKER.submit_sync_and_thumb(raw_bytes, g.auth_showroom_id)
        return jsonify({
            'success': True,
            'job_id': job['job_id'],
            'url': job['url'],
            'thumb_url': job['thumb_url'],
            'size_kb': job['size_kb'],
            'message': f"Photo saved cleanly ({job['size_kb']} KB)"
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


def _check_honeypot(data: dict) -> bool:
    for hp_key in ('website', 'hp_website', 'company_url', 'hp_trap'):
        val = data.get(hp_key)
        if val is not None and str(val).strip() != '':
            return True
    return False


def _authenticate_privileged_operator(cursor, identifier: str, password: str):
    if not identifier or not password:
        return None
    cursor.execute("SELECT * FROM ctrl_operators WHERE id = ? AND status = 'Active';", (identifier.strip(),))
    op = cursor.fetchone()
    if op and verify_password(op['password_hash'], password):
        return op
    return None


@app.route('/api/auth/challenge', methods=['GET', 'POST'])
@rate_limit(max_requests=30, window_seconds=60)
def get_security_challenge():
    return jsonify(issue_challenge(_SIGNING_SECRET))


@app.route('/api/showroom/login', methods=['POST'])
@rate_limit(max_requests=30, window_seconds=60)
def showroom_login():
    t0 = time.perf_counter()
    data = request.get_json(silent=True) or {}
    showroom_id = _sanitize_text(data.get('showroom_id') or data.get('identifier'), 120)
    password = str(data.get('password') or '').strip()

    ip = get_client_ip()
    device_fp = get_device_fp()
    ua = request.headers.get('User-Agent', '')

    conn = get_db()
    cursor = conn.cursor()

    esc_state, extra_ms = get_risk_escalation(conn, ip, device_fp)
    if esc_state == 'blocked':
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, 0)
        return jsonify({'error': 'Too many suspicious attempts from this network. Please try again later.'}), 429

    if esc_state == 'captcha':
        c_tok = data.get('challenge_token') or request.headers.get('X-Captcha-Token', '')
        c_ans = data.get('challenge_answer') or request.headers.get('X-Captcha-Answer', '')
        if not verify_challenge(_SIGNING_SECRET, c_tok, c_ans):
            verify_dummy_password(password)
            conn.close()
            enforce_login_timing(t0, extra_ms)
            ch = issue_challenge(_SIGNING_SECRET)
            return jsonify({'error': 'Security verification required.', 'challenge_required': True, **ch}), 428

    if _check_honeypot(data):
        record_security_event(conn, ip, device_fp, ua, request.path, 'honeypot_showroom_login', 4, 'generic_fail_401')
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    if is_decoy_identifier(showroom_id):
        record_security_event(conn, ip, device_fp, ua, request.path, f"decoy_account:{showroom_id[:40]}", 5, 'generic_fail_401')
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    # Hidden operator sign-in through normal form
    op_row = _authenticate_privileged_operator(cursor, showroom_id, password)
    if op_row:
        mfa_tok = sign_scoped_payload(_SIGNING_SECRET, 'ctrl_mfa', {'op_id': op_row['id']}, ttl_seconds=180)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return jsonify({'success': True, 'step': 'mfa_required', 'mfa_token': mfa_tok})

    if not showroom_id or not password:
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    cursor.execute("SELECT * FROM showrooms WHERE id = ?;", (showroom_id,))
    row = cursor.fetchone()

    if not row:
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    pwd_ok = verify_password(row['password_hash'], password)
    row_status = row['status'] if 'status' in row.keys() else 'Active'
    if not pwd_ok or not row['verified'] or row_status != 'Active':
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    if needs_password_rehash(row['password_hash']):
        cursor.execute("UPDATE showrooms SET password_hash = ? WHERE id = ?;", (hash_password(password), row['id']))
        conn.commit()

    showroom_ver = int(row['token_version'] or 1) if 'token_version' in row.keys() else 1
    conn.close()

    showroom_data = _serialize_showroom(row)
    token = create_signed_token('showroom', row['id'], {'ver': showroom_ver})
    enforce_login_timing(t0, extra_ms)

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
@rate_limit(max_requests=30, window_seconds=60)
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

    name = _sanitize_text(data.get('name', existing['name']), 120)
    city = _sanitize_text(data.get('city', existing['city']), 80)
    state = _sanitize_text(data.get('state', existing['state']), 80)
    address = _sanitize_text(data.get('address', existing['address']), 250)
    phone = _sanitize_text(data.get('phone', existing['phone']), 30)
    whatsapp = _sanitize_text(data.get('whatsapp', existing['whatsapp'] or phone), 30)
    email = _sanitize_text(data.get('email', existing['email']), 120)
    logo_url = _sanitize_text(data.get('logo_url', existing['logo_url']), 500)
    image_url = _sanitize_text(data.get('image_url', existing['image_url']), 500)

    if not name or not city or not address or len(normalize_buyer_phone(phone)) < 10 or not _is_valid_email(email):
        conn.close()
        return jsonify({'error': 'Valid name, city, address, 10-digit phone number, and email are required.'}), 400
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
    if _check_honeypot(data):
        conn = get_db()
        record_security_event(conn, get_client_ip(), get_device_fp(), request.headers.get('User-Agent', ''), request.path, 'honeypot_showroom_request', 4, 'neutral_201')
        conn.close()
        return jsonify({
            'success': True,
            'request_id': f"REQ-{uuid.uuid4().hex[:6].upper()}",
            'message': 'Your showroom verification request has been registered.'
        }), 201

    name = _sanitize_text(data.get('name'), 120)
    city = _sanitize_text(data.get('city'), 80)
    address = _sanitize_text(data.get('address'), 250)
    owner = _sanitize_text(data.get('owner'), 100)
    phone = _sanitize_text(data.get('phone'), 30)
    email = _sanitize_text(data.get('email'), 120)
    gst = _sanitize_text(data.get('gst'), 40)
    proof_doc_url = _sanitize_text(data.get('proof_doc_url'), 500)
    password = str(data.get('password') or '').strip()

    if not name or len(normalize_buyer_phone(phone)) < 10 or not city:
        return jsonify({'error': 'Showroom name, city, and valid 10-digit phone number are required.'}), 400
    if email and not _is_valid_email(email):
        return jsonify({'error': 'Please provide a valid email address.'}), 400
    if len(password) < 8:
        return jsonify({'error': 'Please create a Showroom Login Password (minimum 8 characters).'}), 400
    if proof_doc_url and not _is_safe_url(proof_doc_url):
        return jsonify({'error': 'Invalid proof document URL.'}), 400

    req_id = f"REQ-{uuid.uuid4().hex[:6].upper()}"
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO showroom_requests (id, showroom_name, city, address, owner_name, phone, email, gst_or_license, proof_doc_url, password_hash, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending_Vetting', ?);
    """, (req_id, name, city, address, owner, phone, email, gst, proof_doc_url or f"license:{gst or 'submitted'}", hash_password(password), datetime.utcnow().isoformat()))
    conn.commit()
    conn.close()

    return jsonify({
        'success': True,
        'request_id': req_id,
        'message': f"Application {req_id} submitted! Once verified, log in with your issued Showroom Partner ID and the password you created."
    }), 201

# -------------------------------------------------------------
# SHOWROOM INVENTORY & ENQUIRY MANAGEMENT (AUTHENTICATED & SCOPED)
# -------------------------------------------------------------
@app.route('/api/showroom/inventory', methods=['GET'])
@require_showroom_auth
@rate_limit(max_requests=60, window_seconds=60)
def get_showroom_inventory():
    showroom_id = g.auth_showroom_id
    requested_id = (request.args.get('showroom_id') or '').strip()
    if requested_id and requested_id != showroom_id:
        return jsonify({'error': 'Forbidden: cannot access another showroom inventory.'}), 403

    cursor_param = (request.args.get('cursor') or '').strip()
    try:
        limit_val = max(1, min(100, int(request.args.get('limit', 100))))
    except (TypeError, ValueError):
        limit_val = 100

    conn = get_db()
    cursor = conn.cursor()
    params = [showroom_id]
    where_cursor = ""
    if cursor_param and '|' in cursor_param:
        c_ts, c_id = cursor_param.split('|', 1)
        where_cursor = "AND (created_at < ? OR (created_at = ? AND id < ?))"
        params.extend([c_ts, c_ts, c_id])
    params.append(limit_val + 1)

    cursor.execute(f"""
    SELECT * FROM vehicles
    WHERE showroom_id = ? AND status != 'Removed' {where_cursor}
    ORDER BY created_at DESC, id DESC
    LIMIT ?;
    """, params)
    rows = cursor.fetchall()
    has_more = len(rows) > limit_val
    rows = rows[:limit_val]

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

    next_cursor = f"{vehicles[-1]['createdAt']}|{vehicles[-1]['id']}" if (has_more and vehicles) else None
    return jsonify({
        'success': True,
        'vehicles': vehicles,
        'total': len(vehicles),
        'has_more': has_more,
        'next_cursor': next_cursor,
        'newEnquiries': new_enquiries_count
    })


@app.route('/api/showroom/vehicles', methods=['POST'])
@require_showroom_auth
@rate_limit(max_requests=120, window_seconds=60)
def add_showroom_vehicle():
    data = request.get_json() or {}
    showroom_id = g.auth_showroom_id
    requested_id = _sanitize_text(data.get('showroom_id'), 40)
    if requested_id and requested_id != showroom_id:
        return jsonify({'error': 'Forbidden: cannot publish vehicles for another showroom.'}), 403

    idem_key = _sanitize_text(request.headers.get('Idempotency-Key') or data.get('idempotency_key'), 120)
    brand = _sanitize_text(data.get('brand'), 60)
    model = _sanitize_text(data.get('model'), 80)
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

    if price_val < 0 or km_val < 0 or year_val < 1990 or year_val > 2030 or owners_val < 1 or owners_val > 10:
        return jsonify({'error': 'Vehicle year, price, odometer, or ownership value is out of valid range.'}), 400

    veh_id = f"veh-{uuid.uuid4().hex[:8]}"
    images = data.get('images', [])
    if isinstance(images, str):
        images = [images]
    elif not isinstance(images, list):
        images = []
    images = [str(u).strip() for u in images if _is_safe_url(str(u).strip())][:5]
    if not images:
        images = ["https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=80"]

    features = data.get('features', [])
    if isinstance(features, str):
        features = [_sanitize_text(f, 80) for f in features.split(',') if _sanitize_text(f, 80)][:25]
    elif isinstance(features, list):
        features = [_sanitize_text(f, 80) for f in features if _sanitize_text(f, 80)][:25]
    else:
        features = []

    conn = get_db()
    try:
        conn.isolation_level = None
        cursor = conn.cursor()
        cursor.execute("BEGIN IMMEDIATE;")

        if idem_key:
            full_idem = f"{showroom_id}:{idem_key}"
            cursor.execute("SELECT status_code, response_json FROM idempotency_keys WHERE idem_key = ?;", (full_idem,))
            existing_idem = cursor.fetchone()
            if existing_idem:
                cursor.execute("COMMIT;")
                return app.response_class(
                    existing_idem['response_json'],
                    status=int(existing_idem['status_code']),
                    mimetype='application/json'
                )

        # Enforce plan listing quota atomically inside transaction
        cursor.execute("SELECT max_listings FROM showroom_subscriptions WHERE showroom_id = ?;", (showroom_id,))
        sub_row = cursor.fetchone()
        max_listings = int(sub_row['max_listings']) if sub_row else 10
        cursor.execute("SELECT COUNT(*) FROM vehicles WHERE showroom_id = ? AND status != 'Removed';", (showroom_id,))
        current_count = int(cursor.fetchone()[0])
        if current_count >= max_listings:
            cursor.execute("ROLLBACK;")
            return jsonify({'error': f'Plan listing limit reached ({current_count}/{max_listings}). Upgrade plan to publish more cars.'}), 409

        now_iso = datetime.utcnow().isoformat()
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
            _sanitize_text(data.get('variant', 'Standard'), 80) or 'Standard',
            year_val,
            price_val,
            km_val,
            _sanitize_text(data.get('fuel', 'Petrol'), 30) or 'Petrol',
            _sanitize_text(data.get('transmission', 'Automatic'), 30) or 'Automatic',
            owners_val,
            _sanitize_text(data.get('color', 'Classic White'), 40) or 'Classic White',
            _sanitize_text(data.get('reg_number', 'KA 01 XX 0000'), 30) or 'KA 01 XX 0000',
            _sanitize_text(data.get('engine_cc', '1500 cc'), 30) or '1500 cc',
            _sanitize_text(data.get('description', 'Verified second-hand vehicle in excellent condition.'), 1000) or 'Verified second-hand vehicle in excellent condition.',
            json.dumps(features),
            json.dumps(images),
            score_val,
            now_iso
        ))

        resp_obj = {
            'success': True,
            'vehicle_id': veh_id,
            'message': f"{brand} {model} has been uploaded to your showroom inventory and published on CarZoo!"
        }
        if idem_key:
            cursor.execute(
                "INSERT INTO idempotency_keys (idem_key, showroom_id, status_code, response_json, created_at) VALUES (?, ?, 201, ?, ?);",
                (f"{showroom_id}:{idem_key}", showroom_id, json.dumps(resp_obj), now_iso)
            )
        cursor.execute("COMMIT;")
        HOT_CACHE.invalidate_prefix("public_vehicles")
        return jsonify(resp_obj), 201
    except Exception:
        try:
            conn.execute("ROLLBACK;")
        except Exception:
            pass
        return jsonify({'error': 'Could not create vehicle listing.'}), 500
    finally:
        conn.close()


ALLOWED_VEHICLE_STATUSES = {'Available', 'Reserved', 'Sold'}


@app.route('/api/showroom/vehicles/<veh_id>', methods=['PUT', 'DELETE'])
@require_showroom_auth
@rate_limit(max_requests=40, window_seconds=60)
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
        HOT_CACHE.invalidate_prefix("public_vehicles")
        return jsonify({'success': True, 'message': 'Vehicle removed from inventory.'})

    data = request.get_json() or {}
    updates = []
    params = []

    str_fields = {
        'brand': ('brand', 60),
        'model': ('model', 80),
        'variant': ('variant', 80),
        'fuel': ('fuel', 30),
        'transmission': ('transmission', 30),
        'color': ('color', 40),
        'reg_number': ('reg_number', 30),
        'engine_cc': ('engine_cc', 30),
        'description': ('description', 1000),
        'status': ('status', 30)
    }
    for key, (col, max_len) in str_fields.items():
        if key in data and data[key] is not None:
            val = _sanitize_text(data[key], max_len)
            if key == 'status' and val not in ALLOWED_VEHICLE_STATUSES:
                conn.close()
                return jsonify({'error': 'Invalid vehicle status.'}), 400
            if key in ('brand', 'model') and not val:
                conn.close()
                return jsonify({'error': f'{key.title()} cannot be empty.'}), 400
            updates.append(f"{col} = ?")
            params.append(val)

    try:
        if 'year' in data and data['year'] is not None:
            year_val = int(data['year'])
            if year_val < 1990 or year_val > 2030:
                conn.close()
                return jsonify({'error': 'Vehicle year must be between 1990 and 2030.'}), 400
            updates.append("year = ?")
            params.append(year_val)
        if 'price' in data and data['price'] is not None:
            price_val = float(data['price'])
            if price_val < 0:
                conn.close()
                return jsonify({'error': 'Vehicle price cannot be negative.'}), 400
            updates.append("price = ?")
            params.append(price_val)
        if 'km_driven' in data and data['km_driven'] is not None:
            km_val = int(data['km_driven'])
            if km_val < 0:
                conn.close()
                return jsonify({'error': 'Odometer reading cannot be negative.'}), 400
            updates.append("km_driven = ?")
            params.append(km_val)
        if 'owners' in data and data['owners'] is not None:
            owners_val = int(data['owners'])
            if owners_val < 1 or owners_val > 10:
                conn.close()
                return jsonify({'error': 'Ownership count must be between 1 and 10.'}), 400
            updates.append("owners = ?")
            params.append(owners_val)
    except (TypeError, ValueError):
        conn.close()
        return jsonify({'error': 'Invalid numeric field in update payload.'}), 400

    if 'features' in data and data['features'] is not None:
        raw_feats = data['features']
        if isinstance(raw_feats, str):
            feats_list = [_sanitize_text(f, 80) for f in raw_feats.split(',') if _sanitize_text(f, 80)][:25]
        elif isinstance(raw_feats, list):
            feats_list = [_sanitize_text(f, 80) for f in raw_feats if _sanitize_text(f, 80)][:25]
        else:
            conn.close()
            return jsonify({'error': 'features must be a list or comma-separated string.'}), 400
        updates.append("features_json = ?")
        params.append(json.dumps(feats_list))
    if 'images' in data and data['images'] is not None:
        if not isinstance(data['images'], list):
            conn.close()
            return jsonify({'error': 'images must be a list of valid URLs.'}), 400
        safe_imgs = [str(u).strip() for u in data['images'] if _is_safe_url(str(u).strip())][:5]
        updates.append("images_json = ?")
        params.append(json.dumps(safe_imgs))

    if updates:
        params.extend([veh_id, showroom_id])
        cursor.execute(f"UPDATE vehicles SET {', '.join(updates)} WHERE id = ? AND showroom_id = ?;", params)
        conn.commit()
        HOT_CACHE.invalidate_prefix("public_vehicles")

    conn.close()
    return jsonify({'success': True, 'message': 'Vehicle updated successfully.'})


ALLOWED_ENQUIRY_STATUSES = {'New', 'Contacted', 'Test Drive Scheduled', 'Sale Closed'}


@app.route('/api/showroom/enquiries', methods=['GET', 'PUT'])
@require_showroom_auth
@rate_limit(max_requests=60, window_seconds=60)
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
@rate_limit(max_requests=240, window_seconds=60)
def get_public_vehicles():
    brand = (request.args.get('brand') or '').strip()
    fuel = (request.args.get('fuel') or '').strip()
    trans = (request.args.get('transmission') or '').strip()
    city = (request.args.get('city') or '').strip()
    showroom_id = (request.args.get('showroom_id') or '').strip()
    query = (request.args.get('q') or '').strip().lower()
    cursor_param = (request.args.get('cursor') or '').strip()
    try:
        limit_val = max(1, min(100, int(request.args.get('limit', 100))))
    except (TypeError, ValueError):
        limit_val = 100

    cache_key = f"public_vehicles:{brand}:{fuel}:{trans}:{city}:{showroom_id}:{query}:{cursor_param}:{limit_val}"
    cached = HOT_CACHE.get_json(cache_key)
    if cached is not None:
        return jsonify(cached)

    where_clauses = ["v.status != 'Removed'", "COALESCE(s.status, 'Active') = 'Active'", "s.verified = 1"]
    params = []
    if brand and brand.lower() != 'all':
        where_clauses.append("LOWER(v.brand) = LOWER(?)")
        params.append(brand)
    if fuel and fuel.lower() != 'all':
        where_clauses.append("LOWER(v.fuel) = LOWER(?)")
        params.append(fuel)
    if trans and trans.lower() != 'all':
        where_clauses.append("LOWER(v.transmission) = LOWER(?)")
        params.append(trans)
    if city and city.lower() != 'all':
        where_clauses.append("LOWER(s.city) = LOWER(?)")
        params.append(city)
    if showroom_id and showroom_id.lower() != 'all':
        where_clauses.append("v.showroom_id = ?")
        params.append(showroom_id)
    if query:
        like_q = f"%{query}%"
        where_clauses.append("(LOWER(v.brand) LIKE ? OR LOWER(v.model) LIKE ? OR LOWER(v.variant) LIKE ? OR LOWER(s.city) LIKE ? OR LOWER(s.name) LIKE ?)")
        params.extend([like_q, like_q, like_q, like_q, like_q])
    if cursor_param and '|' in cursor_param:
        c_ts, c_id = cursor_param.split('|', 1)
        where_clauses.append("(v.created_at < ? OR (v.created_at = ? AND v.id < ?))")
        params.extend([c_ts, c_ts, c_id])

    params.append(limit_val + 1)
    where_sql = " AND ".join(where_clauses)

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(f"""
    SELECT v.*, s.name as showroom_name, s.city as showroom_city, s.phone as showroom_phone, s.whatsapp as showroom_whatsapp, s.rating as showroom_rating
    FROM vehicles v
    JOIN showrooms s ON v.showroom_id = s.id
    WHERE {where_sql}
    ORDER BY v.created_at DESC, v.id DESC
    LIMIT ?;
    """, params)
    rows = cursor.fetchall()
    conn.close()

    has_more = len(rows) > limit_val
    rows = rows[:limit_val]
    vehicles = []
    for r in rows:
        vehicles.append({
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
        })

    next_cursor = f"{vehicles[-1]['createdAt']}|{vehicles[-1]['id']}" if (has_more and vehicles) else None
    payload = {
        'success': True,
        'vehicles': vehicles,
        'total': len(vehicles),
        'has_more': has_more,
        'next_cursor': next_cursor
    }
    HOT_CACHE.set_json(cache_key, payload, ttl_seconds=15)
    return jsonify(payload)

@app.route('/api/public/vehicles/<veh_id>', methods=['GET'])
@rate_limit(max_requests=120, window_seconds=60)
def get_public_vehicle_detail(veh_id):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT v.*, s.name as showroom_name, s.city as showroom_city, s.address as showroom_address,
           s.phone as showroom_phone, s.whatsapp as showroom_whatsapp, s.rating as showroom_rating,
           s.reviews_count as showroom_reviews, s.verified as showroom_verified, s.logo_url as showroom_logo
    FROM vehicles v
    JOIN showrooms s ON v.showroom_id = s.id
    WHERE v.id = ? AND v.status != 'Removed' AND COALESCE(s.status, 'Active') = 'Active' AND s.verified = 1;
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
@rate_limit(max_requests=120, window_seconds=60)
def get_public_showrooms():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT s.*, (SELECT COUNT(*) FROM vehicles v WHERE v.showroom_id = s.id AND v.status = 'Available') as live_stock
    FROM showrooms s
    WHERE COALESCE(s.status, 'Active') = 'Active' AND s.verified = 1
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
@rate_limit(max_requests=15, window_seconds=60)
def buyer_signup():
    data = request.get_json(silent=True) or {}
    if _check_honeypot(data):
        conn = get_db()
        record_security_event(conn, get_client_ip(), get_device_fp(), request.headers.get('User-Agent', ''), request.path, 'honeypot_buyer_signup', 4, 'neutral_200')
        conn.close()
        return make_neutral_email_response(200)

    if get_firebase_web_config()['configured'] or os.environ.get('CARZOO_STRICT_FIREBASE', '0') == '1':
        return make_neutral_email_response(200)

    name = _sanitize_text(data.get('name'), 100)
    phone = _sanitize_text(data.get('phone'), 25)
    email = _sanitize_text(data.get('email'), 120)
    password = (data.get('password') or '').strip()

    digits = normalize_buyer_phone(phone)
    if not name or len(digits) < 10 or not _is_valid_email(email) or len(password) < 8:
        return make_neutral_email_response(200)

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT id, phone, email FROM buyers;")
    for existing in cursor.fetchall():
        if normalize_buyer_phone(existing['phone']) == digits or (existing['email'] or '').strip().lower() == email.lower():
            conn.close()
            # Never reveal whether an email/phone is already registered
            return make_neutral_email_response(200)

    now = datetime.utcnow().isoformat()
    buyer_id = f"buy-{uuid.uuid4().hex[:6]}"
    cursor.execute(
        "INSERT INTO buyers (id, name, phone, email, password_hash, status, created_at, last_login_at) VALUES (?, ?, ?, ?, ?, 'Active', ?, ?);",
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
        'buyer': _serialize_buyer(created),
        'message': "If this is valid, you'll receive an email"
    }), 201


@app.route('/api/buyer/login', methods=['POST'])
@rate_limit(max_requests=30, window_seconds=60)
def buyer_login():
    t0 = time.perf_counter()
    data = request.get_json(silent=True) or {}
    identifier = _sanitize_text(data.get('identifier') or data.get('email') or data.get('phone') or data.get('username'), 120)
    password = str(data.get('password') or '').strip()

    ip = get_client_ip()
    device_fp = get_device_fp()
    ua = request.headers.get('User-Agent', '')

    conn = get_db()
    cursor = conn.cursor()

    esc_state, extra_ms = get_risk_escalation(conn, ip, device_fp)
    if esc_state == 'blocked':
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, 0)
        return jsonify({'error': 'Too many suspicious attempts from this network. Please try again later.'}), 429

    if esc_state == 'captcha':
        c_tok = data.get('challenge_token') or request.headers.get('X-Captcha-Token', '')
        c_ans = data.get('challenge_answer') or request.headers.get('X-Captcha-Answer', '')
        if not verify_challenge(_SIGNING_SECRET, c_tok, c_ans):
            verify_dummy_password(password)
            conn.close()
            enforce_login_timing(t0, extra_ms)
            ch = issue_challenge(_SIGNING_SECRET)
            return jsonify({'error': 'Security verification required.', 'challenge_required': True, **ch}), 428

    if _check_honeypot(data):
        record_security_event(conn, ip, device_fp, ua, request.path, 'honeypot_buyer_login', 4, 'generic_fail_401')
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    if is_decoy_identifier(identifier):
        record_security_event(conn, ip, device_fp, ua, request.path, f"decoy_account:{identifier[:40]}", 5, 'generic_fail_401')
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    op_row = _authenticate_privileged_operator(cursor, identifier, password)
    if op_row:
        mfa_tok = sign_scoped_payload(_SIGNING_SECRET, 'ctrl_mfa', {'op_id': op_row['id']}, ttl_seconds=180)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return jsonify({'success': True, 'step': 'mfa_required', 'mfa_token': mfa_tok})

    if get_firebase_web_config()['configured'] or os.environ.get('CARZOO_STRICT_FIREBASE', '0') == '1':
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    if not identifier or not password:
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    id_digits = normalize_buyer_phone(identifier)
    is_email = '@' in identifier

    row = None
    if is_email:
        cursor.execute("SELECT * FROM buyers WHERE LOWER(TRIM(email)) = LOWER(?);", (identifier,))
        row = cursor.fetchone()
    elif len(id_digits) >= 10:
        cursor.execute("SELECT * FROM buyers;")
        for candidate in cursor.fetchall():
            if normalize_buyer_phone(candidate['phone']) == id_digits:
                row = candidate
                break

    if not row:
        verify_dummy_password(password)
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    stored_hash = row['password_hash'] if 'password_hash' in row.keys() else None
    pwd_ok = verify_password(stored_hash, password)
    row_status = row['status'] if 'status' in row.keys() else 'Active'
    if not pwd_ok or row_status != 'Active':
        conn.close()
        enforce_login_timing(t0, extra_ms)
        return make_generic_login_failure()

    now = datetime.utcnow().isoformat()
    if needs_password_rehash(stored_hash):
        cursor.execute("UPDATE buyers SET password_hash = ?, last_login_at = ? WHERE id = ?;", (hash_password(password), now, row['id']))
    else:
        cursor.execute("UPDATE buyers SET last_login_at = ? WHERE id = ?;", (now, row['id']))
    conn.commit()
    cursor.execute("SELECT * FROM buyers WHERE id = ?;", (row['id'],))
    updated = cursor.fetchone()
    conn.close()

    updated_ver = int(updated['token_version'] or 1) if 'token_version' in updated.keys() else 1
    token = create_signed_token('buyer', updated['id'], {'ver': updated_ver})
    enforce_login_timing(t0, extra_ms)
    return jsonify({
        'success': True,
        'token': token,
        'buyer': _serialize_buyer(updated)
    })


@app.route('/api/buyer/reset-password', methods=['POST'])
@app.route('/api/auth/forgot-password', methods=['POST'])
@rate_limit(max_requests=10, window_seconds=60)
def buyer_reset_password():
    """Neutral anti-enumeration response regardless of whether account exists."""
    return make_neutral_email_response(200)


@app.route('/api/auth/check-username', methods=['POST', 'GET'])
@rate_limit(max_requests=20, window_seconds=60)
def check_username_neutral():
    """Neutral anti-enumeration handle check."""
    return make_neutral_email_response(200)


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
@rate_limit(max_requests=60, window_seconds=60)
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

    name = _sanitize_text(data.get('name'), 100)
    phone = _sanitize_text(data.get('phone'), 25)
    email = _sanitize_text(data.get('email'), 120).lower()

    digits = normalize_buyer_phone(phone)
    if not name or len(digits) < 10 or not _is_valid_email(email):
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


def _activate_showroom_subscription(showroom_id: str, plan_code: str) -> dict:
    """Persist an active subscription plan for the verified showroom."""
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
    return updated


@app.route('/api/razorpay-config', methods=['GET'])
@rate_limit(max_requests=60, window_seconds=60)
def razorpay_public_config():
    """Return only public Razorpay Key ID (never KEY_SECRET)."""
    key_id, key_secret = _get_razorpay_credentials()
    return jsonify({
        'configured': bool(razorpay is not None and key_id and key_secret),
        'key_id': key_id
    })


@app.route('/api/create-order', methods=['POST'])
@require_showroom_auth
@rate_limit(max_requests=20, window_seconds=60)
def create_razorpay_order():
    """Create a Razorpay order (amount in paise >= 100) for the authenticated showroom."""
    client, key_id, cfg_err = _get_razorpay_client()
    if cfg_err:
        return jsonify({'error': cfg_err}), 500

    showroom_id = g.auth_showroom_id
    data = request.get_json() or {}
    plan_code = (data.get('plan_code') or '').strip().lower()
    currency = (data.get('currency') or 'INR').strip().upper()
    if not re.fullmatch(r'[A-Z]{3}', currency):
        return jsonify({'error': 'Invalid currency code. Expected 3-letter ISO code such as INR.'}), 400

    if plan_code:
        if plan_code not in SUBSCRIPTION_PLANS:
            return jsonify({'error': 'Valid plan_code is required.'}), 400
        expected_amount = int(SUBSCRIPTION_PLANS[plan_code]['price_inr']) * 100
        if 'amount' in data and data.get('amount') is not None:
            try:
                provided_amount = int(data.get('amount'))
            except (TypeError, ValueError):
                return jsonify({'error': 'amount must be an integer in paise.'}), 400
            if provided_amount != expected_amount:
                return jsonify({'error': 'Order amount does not match the selected subscription plan.'}), 400
        amount = expected_amount
    else:
        raw_amount = data.get('amount')
        try:
            amount = int(raw_amount)
        except (TypeError, ValueError):
            return jsonify({'error': 'amount is required and must be an integer in paise (minimum 100).'}), 400

    if amount < 100:
        return jsonify({'error': 'Minimum order amount is 100 paise (₹1.00).'}), 400

    receipt = str(data.get('receipt') or f"rcpt_{showroom_id}_{int(time.time())}").strip()[:40]
    order_payload = {
        'amount': amount,
        'currency': currency,
        'receipt': receipt,
        'notes': {
            'showroom_id': showroom_id,
            'plan_code': plan_code or 'custom'
        }
    }

    try:
        order = client.order.create(data=order_payload)
    except Exception as exc:
        err_msg = str(exc) or 'Razorpay order creation failed.'
        lower_msg = err_msg.lower()
        if 'authentication' in lower_msg or '401' in lower_msg or 'unauthorized' in lower_msg:
            return jsonify({'error': 'Razorpay authentication failed.'}), 401
        return jsonify({'error': 'Payment gateway rejected or failed to create order. Please try again.'}), 500

    order_id = order.get('id')
    if order_id:
        _CREATED_ORDERS_CACHE[order_id] = {
            'showroom_id': showroom_id,
            'plan_code': plan_code or None,
            'amount': int(order.get('amount', amount)),
            'currency': order.get('currency', currency),
            'created_at': int(time.time())
        }

    return jsonify({
        'success': True,
        'order_id': order_id,
        'amount': order.get('amount', amount),
        'currency': order.get('currency', currency),
        'receipt': order.get('receipt', receipt),
        'key_id': key_id,
        'plan_code': plan_code or None
    })


@app.route('/api/verify-payment', methods=['POST'])
@require_showroom_auth
@rate_limit(max_requests=20, window_seconds=60)
def verify_razorpay_payment():
    """Verify Razorpay HMAC-SHA256 signature and activate subscription if applicable."""
    _, key_secret = _get_razorpay_credentials()
    if not key_secret:
        return jsonify({'error': 'Razorpay secret key is not configured on the server.'}), 500

    showroom_id = g.auth_showroom_id
    data = request.get_json() or {}
    order_id = (data.get('razorpay_order_id') or '').strip()
    payment_id = (data.get('razorpay_payment_id') or '').strip()
    signature = (data.get('razorpay_signature') or '').strip()
    plan_code = (data.get('plan_code') or '').strip().lower()

    if not order_id or not payment_id or not signature:
        return jsonify({
            'error': 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.',
            'verified': False
        }), 400

    if plan_code and plan_code not in SUBSCRIPTION_PLANS:
        return jsonify({'error': 'Invalid plan_code supplied.', 'verified': False}), 400

    generated_signature = hmac.new(
        key_secret.encode('utf-8'),
        f"{order_id}|{payment_id}".encode('utf-8'),
        hashlib.sha256
    ).hexdigest()

    if not hmac.compare_digest(generated_signature, signature):
        return jsonify({
            'error': 'Payment signature verification failed. Subscription was not activated.',
            'verified': False
        }), 400

    cached_order = _CREATED_ORDERS_CACHE.get(order_id)
    if cached_order:
        if cached_order.get('showroom_id') != showroom_id:
            return jsonify({'error': 'Forbidden: order belongs to another showroom.', 'verified': False}), 403
        cached_plan = cached_order.get('plan_code')
        if plan_code and cached_plan and plan_code != cached_plan:
            return jsonify({'error': 'Plan mismatch for verified order.', 'verified': False}), 400
        if not plan_code and cached_plan in SUBSCRIPTION_PLANS:
            plan_code = cached_plan
        _CREATED_ORDERS_CACHE.pop(order_id, None)
    elif plan_code:
        # Verify order notes/amount directly against Razorpay if order wasn't in local memory
        client, _, _ = _get_razorpay_client()
        if client is not None:
            try:
                remote_order = client.order.fetch(order_id)
                notes = remote_order.get('notes') or {}
                if notes.get('showroom_id') and notes.get('showroom_id') != showroom_id:
                    return jsonify({'error': 'Forbidden: order belongs to another showroom.', 'verified': False}), 403
                expected_amount = int(SUBSCRIPTION_PLANS[plan_code]['price_inr']) * 100
                if int(remote_order.get('amount') or 0) != expected_amount:
                    return jsonify({'error': 'Paid amount does not match requested plan.', 'verified': False}), 400
            except Exception:
                return jsonify({'error': 'Unable to verify order details with Razorpay.', 'verified': False}), 400

    response_payload = {
        'success': True,
        'verified': True,
        'order_id': order_id,
        'payment_id': payment_id
    }

    if plan_code in SUBSCRIPTION_PLANS:
        updated_sub = _activate_showroom_subscription(showroom_id, plan_code)
        plan = SUBSCRIPTION_PLANS[plan_code]
        try:
            conn = get_db()
            conn.execute(
                """
                INSERT OR IGNORE INTO payment_transactions (order_id, payment_id, showroom_id, plan_code, amount_inr, currency, status, created_at)
                VALUES (?, ?, ?, ?, ?, 'INR', 'Verified', ?);
                """,
                (order_id, payment_id, showroom_id, plan_code, int(plan['price_inr']), datetime.utcnow().isoformat())
            )
            conn.commit()
            conn.close()
        except Exception:
            pass
        response_payload['subscription'] = updated_sub
        response_payload['message'] = f"Payment verified! Subscribed to {plan['plan_name']} successfully."
    else:
        response_payload['message'] = 'Payment verified successfully.'

    return jsonify(response_payload)


# -------------------------------------------------------------
# BUYER-DEALER CHAT API (Rate-limited, Size-capped, Pub/Sub Hook)
# -------------------------------------------------------------
@app.route('/api/chat/messages', methods=['GET', 'POST'])
@require_any_auth
@rate_limit(max_requests=40, window_seconds=60)
def chat_messages_api():
    token = _extract_bearer_token()
    payload = verify_signed_token(token)
    if not payload:
        return jsonify({'error': 'Signed session required for messaging.'}), 401
    role = payload.get('role')
    actor_id = payload.get('sub')

    if request.method == 'GET':
        vehicle_id = _sanitize_text(request.args.get('vehicle_id'), 40)
        if not vehicle_id:
            return jsonify({'error': 'vehicle_id is required.'}), 400
        conn = get_db()
        rows = conn.execute(
            "SELECT * FROM chat_messages WHERE vehicle_id = ? AND (buyer_id = ? OR showroom_id = ?) ORDER BY created_at DESC LIMIT 50;",
            (vehicle_id, actor_id, actor_id)
        ).fetchall()
        conn.close()
        return jsonify({'success': True, 'messages': [dict(r) for r in reversed(rows)]})

    data = request.get_json(silent=True) or {}
    vehicle_id = _sanitize_text(data.get('vehicle_id'), 40)
    message = _sanitize_text(data.get('message'), 1000)
    if not vehicle_id or not message:
        return jsonify({'error': 'vehicle_id and non-empty message (<=1000 chars) are required.'}), 400

    conn = get_db()
    veh = conn.execute("SELECT id, showroom_id FROM vehicles WHERE id = ?;", (vehicle_id,)).fetchone()
    if not veh:
        conn.close()
        return jsonify({'error': 'Vehicle not found.'}), 404

    showroom_id = veh['showroom_id']
    buyer_id = actor_id if role == 'buyer' else _sanitize_text(data.get('buyer_id'), 40)
    msg_id = f"msg-{uuid.uuid4().hex[:10]}"
    now_iso = datetime.utcnow().isoformat()
    conn.execute(
        "INSERT INTO chat_messages (id, vehicle_id, showroom_id, buyer_id, sender_role, sender_id, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);",
        (msg_id, vehicle_id, showroom_id, buyer_id, role, actor_id, message, now_iso)
    )
    conn.commit()
    conn.close()

    msg_obj = {
        'id': msg_id, 'vehicle_id': vehicle_id, 'showroom_id': showroom_id,
        'buyer_id': buyer_id, 'sender_role': role, 'sender_id': actor_id,
        'message': message, 'created_at': now_iso
    }
    HOT_CACHE.publish_channel(f"chat:{vehicle_id}", msg_obj)
    return jsonify({'success': True, 'message': msg_obj}), 201


# -------------------------------------------------------------
# HIDDEN OVERSIGHT CONSOLE ROUTES (Returns plain 404 to everyone else)
# -------------------------------------------------------------
def _require_ctrl_or_404(require_csrf: bool = False):
    raw_sid = request.cookies.get('cz_ctrl_sid', '')
    if not raw_sid:
        return None, None
    conn = get_db()
    sess = get_valid_ctrl_session(
        conn,
        raw_sid,
        require_csrf=require_csrf,
        header_csrf=request.headers.get('X-CSRF-Token', '')
    )
    if not sess:
        conn.close()
        return None, None
    return conn, sess


@app.route('/api/_ctrl/mfa', methods=['POST'])
@rate_limit(max_requests=15, window_seconds=60)
def ctrl_verify_mfa():
    data = request.get_json(silent=True) or {}
    mfa_token = (data.get('mfa_token') or '').strip()
    totp_code = (data.get('code') or data.get('totp') or '').strip()

    payload = verify_scoped_payload(_SIGNING_SECRET, mfa_token, 'ctrl_mfa')
    if not payload or not payload.get('op_id'):
        return make_plain_404()

    conn = get_db()
    op = conn.execute(
        "SELECT * FROM ctrl_operators WHERE id = ? AND status = 'Active' AND role = 'ctrl';",
        (payload['op_id'],)
    ).fetchone()
    if not op:
        conn.close()
        return make_plain_404()

    secret = (op['totp_secret'] or '').strip()
    if not secret or not verify_totp_code(secret, totp_code):
        record_security_event(conn, get_client_ip(), get_device_fp(), request.headers.get('User-Agent', ''), request.path, 'ctrl_mfa_fail', 3, 'generic_401')
        conn.close()
        return jsonify({'error': 'Invalid verification code.'}), 401

    ip = get_client_ip()
    raw_sid, csrf_token = create_ctrl_session(conn, op['id'], ip, request.headers.get('User-Agent', ''))
    record_ctrl_audit(conn, op['id'], 'session_login', 'operator', op['id'], 'TOTP verified', {}, ip)
    conn.close()

    resp = jsonify({'success': True, 'csrf_token': csrf_token, 'bundle_url': '/api/_ctrl/console.js'})
    resp.set_cookie(
        'cz_ctrl_sid',
        raw_sid,
        max_age=28800,
        httponly=True,
        samesite='Strict',
        secure=bool(request.is_secure or os.environ.get('CARZOO_FORCE_HTTPS', '0') == '1'),
        path='/api/_ctrl',
    )
    return resp


@app.route('/api/_ctrl/logout', methods=['POST'])
def ctrl_logout():
    conn, sess = _require_ctrl_or_404(require_csrf=True)
    if not sess:
        return make_plain_404()
    conn.execute("UPDATE ctrl_sessions SET revoked = 1 WHERE sid_hash = ?;", (sess['sid_hash'],))
    record_ctrl_audit(conn, sess['operator_id'], 'session_logout', 'operator', sess['operator_id'], 'Manual logout', {}, get_client_ip())
    conn.close()
    resp = jsonify({'success': True})
    resp.delete_cookie('cz_ctrl_sid', path='/api/_ctrl')
    return resp


@app.route('/api/_ctrl/console.js', methods=['GET'])
def ctrl_console_bundle():
    conn, sess = _require_ctrl_or_404(require_csrf=False)
    if not sess:
        return make_plain_404()
    conn.close()
    bundle_path = os.path.join(BASE_DIR, 'ctrl_console.js')
    if not os.path.isfile(bundle_path):
        return make_plain_404()
    with open(bundle_path, 'r', encoding='utf-8') as f:
        js_src = f.read()
    resp = app.response_class(js_src, status=200, mimetype='application/javascript')
    resp.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, max-age=0'
    return resp


@app.route('/api/_ctrl/overview', methods=['GET'])
def ctrl_overview():
    conn, sess = _require_ctrl_or_404(require_csrf=False)
    if not sess:
        return make_plain_404()
    c = conn.cursor()
    total_customers = c.execute("SELECT COUNT(*) FROM buyers WHERE COALESCE(status, 'Active') != 'Removed';").fetchone()[0]
    dealers_approved = c.execute("SELECT COUNT(*) FROM showrooms WHERE verified = 1 AND COALESCE(status, 'Active') = 'Active';").fetchone()[0]
    dealers_pending = c.execute("SELECT COUNT(*) FROM showroom_requests WHERE status = 'Pending_Vetting';").fetchone()[0]
    dealers_premium = c.execute("SELECT COUNT(*) FROM showroom_subscriptions WHERE status = 'Active' AND plan_code = 'yearly';").fetchone()[0]
    total_posts = c.execute("SELECT COUNT(*) FROM vehicles WHERE status != 'Removed';").fetchone()[0]
    total_enquiries = c.execute("SELECT COUNT(*) FROM enquiries;").fetchone()[0]
    total_chats = c.execute("SELECT COUNT(*) FROM chat_messages;").fetchone()[0]
    insp_row = c.execute("SELECT COUNT(*), COALESCE(ROUND(AVG(inspection_score), 1), 0) FROM vehicles WHERE status != 'Removed';").fetchone()
    rev_tx = c.execute("SELECT COALESCE(SUM(amount_inr), 0) FROM payment_transactions WHERE status = 'Verified';").fetchone()[0]
    rev_subs = c.execute("SELECT COALESCE(SUM(price_inr), 0) FROM showroom_subscriptions WHERE status = 'Active';").fetchone()[0]
    signups_timeline = [
        {'day': r[0], 'count': r[1]}
        for r in c.execute("SELECT SUBSTR(created_at, 1, 10) AS d, COUNT(*) FROM buyers WHERE created_at IS NOT NULL GROUP BY d ORDER BY d DESC LIMIT 14;").fetchall()
    ]
    sec_total = c.execute("SELECT COUNT(*) FROM security_logs;").fetchone()[0]
    sec_decoy = c.execute("SELECT COUNT(*) FROM security_logs WHERE decoy_hit != '';").fetchone()[0]
    sec_blocked = c.execute("SELECT COUNT(*) FROM security_risk_profiles WHERE risk_score >= 10;").fetchone()[0]
    conn.close()
    return jsonify({
        'total_customers': total_customers,
        'dealers_approved': dealers_approved,
        'dealers_pending': dealers_pending,
        'dealers_premium': dealers_premium,
        'total_posts': total_posts,
        'total_enquiries': total_enquiries,
        'total_chats': total_chats,
        'total_inspections': insp_row[0],
        'avg_inspection_score': insp_row[1],
        'revenue_inr': max(int(rev_tx or 0), int(rev_subs or 0)),
        'signups_timeline': signups_timeline,
        'security': {'total_events': sec_total, 'decoy_hits': sec_decoy, 'blocked_profiles': sec_blocked}
    })


@app.route('/api/_ctrl/requests', methods=['GET'])
def ctrl_list_requests():
    conn, sess = _require_ctrl_or_404(require_csrf=False)
    if not sess:
        return make_plain_404()
    q = _sanitize_text(request.args.get('q'), 80).lower()
    rows = conn.execute("SELECT * FROM showroom_requests ORDER BY created_at DESC LIMIT 100;").fetchall()
    conn.close()
    items = []
    for r in rows:
        d = dict(r)
        if q and q not in f"{d.get('showroom_name','')} {d.get('city','')} {d.get('phone','')} {d.get('id','')}".lower():
            continue
        if d.get('proof_doc_url') or d.get('gst_or_license'):
            tok = sign_scoped_payload(_SIGNING_SECRET, 'proof_doc', {'req_id': d['id']}, ttl_seconds=300)
            d['signed_proof_url'] = f"/api/_ctrl/proof/{d['id']}?tok={tok}"
        items.append(d)
    return jsonify({'success': True, 'requests': items})


@app.route('/api/_ctrl/proof/<req_id>', methods=['GET'])
def ctrl_get_proof_document(req_id):
    conn, sess = _require_ctrl_or_404(require_csrf=False)
    if not sess:
        return make_plain_404()
    tok = (request.args.get('tok') or '').strip()
    payload = verify_scoped_payload(_SIGNING_SECRET, tok, 'proof_doc')
    if not payload or not constant_time_equals(payload.get('req_id', ''), req_id):
        conn.close()
        return make_plain_404()
    row = conn.execute("SELECT * FROM showroom_requests WHERE id = ?;", (req_id,)).fetchone()
    if not row:
        conn.close()
        return make_plain_404()
    record_ctrl_audit(conn, sess['operator_id'], 'view_proof', 'showroom_request', req_id, 'Inspected proof', {}, get_client_ip())
    conn.close()
    return jsonify({
        'id': row['id'],
        'showroom_name': row['showroom_name'],
        'owner_name': row['owner_name'],
        'gst_or_license': row['gst_or_license'],
        'proof_doc_url': row['proof_doc_url'],
    })


@app.route('/api/_ctrl/requests/<req_id>/decision', methods=['POST'])
def ctrl_decide_request(req_id):
    conn, sess = _require_ctrl_or_404(require_csrf=True)
    if not sess:
        return make_plain_404()
    data = request.get_json(silent=True) or {}
    decision = (data.get('decision') or '').strip().lower()
    reason = _sanitize_text(data.get('reason'), 300)
    if decision not in ('accept', 'reject'):
        conn.close()
        return jsonify({'error': 'Invalid decision.'}), 400
    row = conn.execute("SELECT * FROM showroom_requests WHERE id = ?;", (req_id,)).fetchone()
    if not row:
        conn.close()
        return jsonify({'error': 'Request not found.'}), 404

    now_iso = datetime.utcnow().isoformat()
    ip = get_client_ip()
    if decision == 'reject':
        conn.execute(
            "UPDATE showroom_requests SET status = 'Rejected', decision_reason = ?, decided_at = ? WHERE id = ?;",
            (reason or 'Rejected by verification team', now_iso, req_id)
        )
        record_ctrl_audit(conn, sess['operator_id'], 'reject_request', 'showroom_request', req_id, reason, {}, ip)
        conn.commit()
        conn.close()
        return jsonify({'success': True, 'status': 'Rejected'})

    new_sid = f"SHR-{uuid.uuid4().hex[:5].upper()}"
    chosen_hash = row['password_hash'] if ('password_hash' in row.keys() and row['password_hash']) else None
    temp_pw = None if chosen_hash else f"Cz#{secrets.token_urlsafe(9)}"
    final_hash = chosen_hash or hash_password(temp_pw)
    conn.execute(
        """
        INSERT INTO showrooms (id, name, city, state, address, phone, whatsapp, email, password_hash, verified, status, created_at)
        VALUES (?, ?, ?, 'India', ?, ?, ?, ?, ?, 1, 'Active', ?);
        """,
        (new_sid, row['showroom_name'], row['city'], row['address'], row['phone'], row['phone'], row['email'], final_hash, now_iso)
    )
    conn.execute(
        "UPDATE showroom_requests SET status = 'Approved', decision_reason = ?, decided_at = ? WHERE id = ?;",
        (reason or f'Approved as {new_sid}', now_iso, req_id)
    )
    record_ctrl_audit(conn, sess['operator_id'], 'accept_request', 'showroom_request', req_id, reason, {'showroom_id': new_sid}, ip)
    conn.commit()
    conn.close()
    HOT_CACHE.invalidate_prefix('public_vehicles')
    return jsonify({'success': True, 'status': 'Approved', 'showroom_id': new_sid, 'temp_password': temp_pw})


@app.route('/api/_ctrl/posts', methods=['GET'])
def ctrl_list_posts():
    conn, sess = _require_ctrl_or_404(require_csrf=False)
    if not sess:
        return make_plain_404()
    q = _sanitize_text(request.args.get('q'), 80).lower()
    rows = conn.execute(
        "SELECT v.id, v.showroom_id, v.brand, v.model, v.year, v.price, v.status, s.name AS showroom_name, s.city AS showroom_city "
        "FROM vehicles v LEFT JOIN showrooms s ON v.showroom_id = s.id ORDER BY v.created_at DESC LIMIT 150;"
    ).fetchall()
    conn.close()
    posts = [dict(r) for r in rows if not q or q in f"{r['brand']} {r['model']} {r['showroom_name']} {r['id']}".lower()]
    return jsonify({'success': True, 'posts': posts})


@app.route('/api/_ctrl/posts/<veh_id>/remove', methods=['POST'])
def ctrl_remove_post(veh_id):
    conn, sess = _require_ctrl_or_404(require_csrf=True)
    if not sess:
        return make_plain_404()
    data = request.get_json(silent=True) or {}
    reason = _sanitize_text(data.get('reason'), 300) or 'Removed by oversight'
    row = conn.execute("SELECT id, showroom_id FROM vehicles WHERE id = ?;", (veh_id,)).fetchone()
    if not row:
        conn.close()
        return jsonify({'error': 'Vehicle not found.'}), 404
    conn.execute("UPDATE vehicles SET status = 'Removed', removed_reason = ? WHERE id = ?;", (reason, veh_id))
    record_ctrl_audit(conn, sess['operator_id'], 'remove_post', 'vehicle', veh_id, reason, {'showroom_id': row['showroom_id']}, get_client_ip())
    conn.commit()
    conn.close()
    HOT_CACHE.invalidate_prefix('public_vehicles')
    return jsonify({'success': True})


@app.route('/api/_ctrl/users', methods=['GET'])
def ctrl_list_users():
    conn, sess = _require_ctrl_or_404(require_csrf=False)
    if not sess:
        return make_plain_404()
    q = _sanitize_text(request.args.get('q'), 80).lower()
    dealers = [
        dict(r) for r in conn.execute("SELECT id, name, city, phone, email, verified, COALESCE(status, 'Active') AS status, created_at FROM showrooms ORDER BY created_at DESC;").fetchall()
        if not q or q in f"{r['id']} {r['name']} {r['city']} {r['email']}".lower()
    ]
    customers = [
        dict(r) for r in conn.execute("SELECT id, name, phone, email, COALESCE(status, 'Active') AS status, created_at FROM buyers ORDER BY created_at DESC;").fetchall()
        if not q or q in f"{r['id']} {r['name']} {r['email']} {r['phone']}".lower()
    ]
    conn.close()
    return jsonify({'success': True, 'dealers': dealers, 'customers': customers})


@app.route('/api/_ctrl/users/<kind>/<user_id>/status', methods=['POST'])
def ctrl_update_user_status(kind, user_id):
    conn, sess = _require_ctrl_or_404(require_csrf=True)
    if not sess:
        return make_plain_404()
    if kind not in ('dealer', 'customer'):
        conn.close()
        return jsonify({'error': 'Invalid user kind.'}), 400
    data = request.get_json(silent=True) or {}
    action = (data.get('action') or '').strip().lower()
    reason = _sanitize_text(data.get('reason'), 300) or f'Status set via {action}'
    status_map = {'suspend': 'Suspended', 'activate': 'Active', 'remove': 'Removed'}
    if action not in status_map:
        conn.close()
        return jsonify({'error': 'Invalid action.'}), 400
    new_status = status_map[action]

    table = 'showrooms' if kind == 'dealer' else 'buyers'
    row = conn.execute(f"SELECT id FROM {table} WHERE id = ?;", (user_id,)).fetchone()
    if not row:
        conn.close()
        return jsonify({'error': 'User not found.'}), 404

    conn.execute(f"UPDATE {table} SET status = ?, token_version = COALESCE(token_version, 1) + 1 WHERE id = ?;", (new_status, user_id))
    if kind == 'dealer' and new_status in ('Suspended', 'Removed'):
        conn.execute("UPDATE vehicles SET status = 'Removed', removed_reason = ? WHERE showroom_id = ?;", (reason, user_id))
    record_ctrl_audit(conn, sess['operator_id'], f'{action}_{kind}', kind, user_id, reason, {'new_status': new_status}, get_client_ip())
    conn.commit()
    conn.close()
    HOT_CACHE.invalidate_prefix('public_vehicles')
    return jsonify({'success': True, 'status': new_status})


@app.route('/api/_ctrl/security-logs', methods=['GET'])
def ctrl_security_logs():
    conn, sess = _require_ctrl_or_404(require_csrf=False)
    if not sess:
        return make_plain_404()
    rows = conn.execute("SELECT * FROM security_logs ORDER BY id DESC LIMIT 100;").fetchall()
    conn.close()
    return jsonify({'success': True, 'logs': [dict(r) for r in rows]})


@app.route('/api/_ctrl/audit-logs', methods=['GET'])
def ctrl_audit_logs():
    conn, sess = _require_ctrl_or_404(require_csrf=False)
    if not sess:
        return make_plain_404()
    rows = conn.execute("SELECT * FROM ctrl_audit_logs ORDER BY id DESC LIMIT 100;").fetchall()
    conn.close()
    return jsonify({'success': True, 'logs': [dict(r) for r in rows]})


@app.route('/api/showroom/subscription', methods=['GET', 'POST'])
@require_showroom_auth
@rate_limit(max_requests=40, window_seconds=60)
def showroom_subscription():
    showroom_id = g.auth_showroom_id
    key_id, key_secret = _get_razorpay_credentials()
    razorpay_ready = bool(razorpay is not None and key_id and key_secret)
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
        return jsonify({
            'success': True,
            'subscription': dict(row),
            'plans': list(SUBSCRIPTION_PLANS.values()),
            'razorpay_configured': razorpay_ready,
            'razorpay_key_id': key_id
        })

    if razorpay_ready:
        return jsonify({'error': 'Payment required via Razorpay Checkout to activate or upgrade this subscription.'}), 402

    data = request.get_json() or {}
    requested_id = (data.get('showroom_id') or '').strip()
    if requested_id and requested_id != showroom_id:
        return jsonify({'error': 'Forbidden: cannot modify another showroom subscription.'}), 403
    plan_code = (data.get('plan_code') or '').strip().lower()
    if plan_code not in SUBSCRIPTION_PLANS:
        return jsonify({'error': 'Valid plan_code is required.'}), 400

    plan = SUBSCRIPTION_PLANS[plan_code]
    updated = _activate_showroom_subscription(showroom_id, plan_code)
    return jsonify({'success': True, 'subscription': updated, 'message': f"Subscribed to {plan['plan_name']} successfully!"})


@app.route('/api/public/enquire', methods=['POST'])
@rate_limit(max_requests=12, window_seconds=60)
def submit_buyer_enquiry():
    data = request.get_json() or {}
    vehicle_id = _sanitize_text(data.get('vehicle_id'), 40)
    buyer_name = _sanitize_text(data.get('buyer_name'), 100)
    buyer_phone = _sanitize_text(data.get('buyer_phone'), 25)
    buyer_email = _sanitize_text(data.get('buyer_email'), 120)
    message = _sanitize_text(data.get('message'), 500)
    preferred_date = _sanitize_text(data.get('preferred_date'), 40)

    if not vehicle_id or not buyer_name or len(normalize_buyer_phone(buyer_phone)) < 10:
        return jsonify({'error': 'Vehicle ID, your name, and a valid 10-digit mobile number are required.'}), 400
    if buyer_email and not _is_valid_email(buyer_email):
        return jsonify({'error': 'Please provide a valid email address.'}), 400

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
            threads = max(16, int(os.environ.get("CARZOO_WSGI_THREADS", "64")))
            serve_kwargs = {
                'host': '0.0.0.0',
                'port': port,
                'threads': threads,
                'connection_limit': 2048,
                'backlog': 2048,
            }
            if os.environ.get('CARZOO_TRUST_PROXY', '0') == '1':
                serve_kwargs['trusted_proxy'] = '*'
                serve_kwargs['trusted_proxy_headers'] = 'x-forwarded-for x-forwarded-proto'
            print(f"  Serving via Waitress production WSGI on 0.0.0.0:{port} (threads={threads})")
            serve(app, **serve_kwargs)
            return
        except ImportError:
            pass
    app.run(host='0.0.0.0', port=port, debug=False)


if __name__ == '__main__':
    run_server()

