import os
import sys
import json
import sqlite3
import uuid
import hashlib
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory, redirect
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)
STATIC_DIR = os.path.join(ROOT_DIR, 'static')
UPLOADS_DIR = os.path.join(STATIC_DIR, 'uploads')
DB_PATH = os.path.join(BASE_DIR, 'carzoo.db')

os.makedirs(UPLOADS_DIR, exist_ok=True)

app = Flask(__name__, static_folder=STATIC_DIR)
CORS(app)

# -------------------------------------------------------------
# DATABASE SETUP & INITIAL SEEDING
# -------------------------------------------------------------
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def hash_password(pwd: str) -> str:
    return hashlib.sha256(pwd.encode('utf-8')).hexdigest()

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
        created_at TEXT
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
        last_login_at TEXT
    );
    """)
    cursor.execute("PRAGMA table_info(buyers);")
    buyer_cols = {r[1] for r in cursor.fetchall()}
    if 'password_hash' not in buyer_cols:
        cursor.execute("ALTER TABLE buyers ADD COLUMN password_hash TEXT;")

    # Pre-seed verified showrooms if empty
    cursor.execute("SELECT COUNT(*) FROM showrooms;")
    if cursor.fetchone()[0] == 0:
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
                hash_password("password123"),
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
                hash_password("password123"),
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
                hash_password("password123"),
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
                hash_password("password123"),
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
                hash_password("password123"),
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
        plan_code TEXT NOT NULL DEFAULT 'pro',
        plan_name TEXT NOT NULL DEFAULT 'CarZoo Pro Partner',
        billing_cycle TEXT NOT NULL DEFAULT 'Annual',
        price_inr INTEGER NOT NULL DEFAULT 14999,
        max_listings INTEGER NOT NULL DEFAULT 50,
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
            VALUES (?, 'pro', 'CarZoo Pro Partner', 'Annual', 14999, 50, 'Active', ?, ?, ?);
            """, (s_row['id'], now_iso[:10], renews_iso, now_iso))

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

@app.route('/<path:filename>')
def serve_root_files(filename):
    full_path = os.path.join(ROOT_DIR, filename)
    if os.path.isfile(full_path):
        return send_from_directory(ROOT_DIR, filename)
    return send_from_directory(ROOT_DIR, 'buyer.html')

# -------------------------------------------------------------
# PHOTO UPLOAD & AUTOMATIC SERVER COMPRESSION
# -------------------------------------------------------------
@app.route('/api/upload-photo', methods=['POST'])
def upload_photo():
    """
    Accepts uploaded car photo, ensures file size is kept compact (~0.5 MB / 500 KB or less),
    and saves into static/uploads/.
    """
    try:
        # Check multipart file
        if 'photo' in request.files:
            file = request.files['photo']
            if file.filename == '':
                return jsonify({'error': 'No selected file'}), 400
            ext = os.path.splitext(file.filename)[1].lower() or '.jpg'
            filename = f"car_{uuid.uuid4().hex[:12]}{ext}"
            filepath = os.path.join(UPLOADS_DIR, filename)

            # Try to compress using Pillow if available
            try:
                from PIL import Image
                img = Image.open(file.stream)
                img = img.convert('RGB')
                # Resize if larger than 1280px width
                max_dim = 1280
                if img.width > max_dim or img.height > max_dim:
                    img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
                # Save optimized JPEG
                filename = f"car_{uuid.uuid4().hex[:12]}.jpg"
                filepath = os.path.join(UPLOADS_DIR, filename)
                img.save(filepath, 'JPEG', quality=80, optimize=True)
            except Exception:
                # If Pillow is not available, save stream directly
                file.seek(0)
                file.save(filepath)

            size_bytes = os.path.getsize(filepath)
            size_kb = round(size_bytes / 1024, 1)

            return jsonify({
                'success': True,
                'url': f"/static/uploads/{filename}",
                'size_kb': size_kb,
                'message': f"Photo saved and compressed ({size_kb} KB)"
            })

        # Check JSON base64 upload
        data = request.get_json(silent=True) or {}
        if 'base64' in data:
            import base64
            b64_str = data['base64']
            if ',' in b64_str:
                b64_str = b64_str.split(',', 1)[1]
            raw_bytes = base64.b64decode(b64_str)
            filename = f"car_{uuid.uuid4().hex[:12]}.jpg"
            filepath = os.path.join(UPLOADS_DIR, filename)
            with open(filepath, 'wb') as f:
                f.write(raw_bytes)
            size_kb = round(len(raw_bytes) / 1024, 1)
            return jsonify({
                'success': True,
                'url': f"/static/uploads/{filename}",
                'size_kb': size_kb,
                'message': f"Photo saved ({size_kb} KB)"
            })

        return jsonify({'error': 'No image data provided'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# -------------------------------------------------------------
# SHOWROOM AUTHENTICATION (Strict ID + Password Login)
# -------------------------------------------------------------
@app.route('/api/showroom/login', methods=['POST'])
def showroom_login():
    data = request.get_json() or {}
    showroom_id = data.get('showroom_id', '').strip()
    password = data.get('password', '').strip()

    if not showroom_id or not password:
        return jsonify({'error': 'Showroom ID and Password are required.'}), 400

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
    SELECT id, name, city, state, address, phone, whatsapp, email, rating, reviews_count, verified, logo_url, image_url, password_hash
    FROM showrooms WHERE id = ?;
    """, (showroom_id,))
    row = cursor.fetchone()
    conn.close()

    if not row:
        return jsonify({'error': 'Invalid Showroom ID. Only pre-verified showrooms are authorized.'}), 401

    if row['password_hash'] != hash_password(password):
        return jsonify({'error': 'Incorrect password for this showroom.'}), 401

    showroom_data = {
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
        'image_url': row['image_url']
    }

    # Generate session token (simple reproducible token for portal)
    token = hashlib.sha256(f"{showroom_id}-{password}".encode()).hexdigest()

    return jsonify({
        'success': True,
        'token': token,
        'showroom': showroom_data,
        'message': f"Welcome back, {row['name']}!"
    })

@app.route('/api/showroom/profile', methods=['GET', 'PUT'])
def showroom_profile():
    """
    Get or update showroom profile / seller details (name, contact phone, whatsapp, address, logo, password).
    """
    conn = get_db()
    cursor = conn.cursor()

    if request.method == 'GET':
        showroom_id = request.args.get('showroom_id', '').strip()
        if not showroom_id:
            conn.close()
            return jsonify({'error': 'Showroom ID parameter is required.'}), 400
        cursor.execute("""
        SELECT id, name, city, state, address, phone, whatsapp, email, rating, reviews_count, verified, logo_url, image_url
        FROM showrooms WHERE id = ?;
        """, (showroom_id,))
        row = cursor.fetchone()
        conn.close()
        if not row:
            return jsonify({'error': 'Showroom not found.'}), 404
        d = dict(row)
        d['verified'] = bool(d['verified'])
        return jsonify(d), 200

    if request.method == 'PUT':
        data = request.get_json() or {}
        showroom_id = data.get('showroom_id', '').strip()
        if not showroom_id:
            conn.close()
            return jsonify({'error': 'Showroom ID is required.'}), 400

        cursor.execute("SELECT * FROM showrooms WHERE id = ?;", (showroom_id,))
        existing = cursor.fetchone()
        if not existing:
            conn.close()
            return jsonify({'error': 'Showroom not found.'}), 404

        name = data.get('name', existing['name']).strip()
        city = data.get('city', existing['city']).strip()
        state = data.get('state', existing['state']).strip()
        address = data.get('address', existing['address']).strip()
        phone = data.get('phone', existing['phone']).strip()
        whatsapp = data.get('whatsapp', existing['whatsapp'] or phone).strip()
        email = data.get('email', existing['email']).strip()
        logo_url = data.get('logo_url', existing['logo_url'])
        image_url = data.get('image_url', existing['image_url'])

        new_password = data.get('new_password', '').strip()
        if new_password:
            cursor.execute("""
            UPDATE showrooms
            SET name = ?, city = ?, state = ?, address = ?, phone = ?, whatsapp = ?, email = ?, logo_url = ?, image_url = ?, password_hash = ?
            WHERE id = ?;
            """, (name, city, state, address, phone, whatsapp, email, logo_url, image_url, hash_password(new_password), showroom_id))
        else:
            cursor.execute("""
            UPDATE showrooms
            SET name = ?, city = ?, state = ?, address = ?, phone = ?, whatsapp = ?, email = ?, logo_url = ?, image_url = ?
            WHERE id = ?;
            """, (name, city, state, address, phone, whatsapp, email, logo_url, image_url, showroom_id))

        conn.commit()

        cursor.execute("""
        SELECT id, name, city, state, address, phone, whatsapp, email, rating, reviews_count, verified, logo_url, image_url
        FROM showrooms WHERE id = ?;
        """, (showroom_id,))
        updated = cursor.fetchone()
        conn.close()

        updated_dict = dict(updated)
        updated_dict['verified'] = bool(updated_dict['verified'])
        return jsonify({
            'success': True,
            'message': 'Showroom details updated successfully!',
            'showroom': updated_dict
        }), 200

@app.route('/api/showroom/request-access', methods=['POST'])
def showroom_request_access():
    """
    New showroom applies for official onboarding verification.
    """
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    city = data.get('city', '').strip()
    address = data.get('address', '').strip()
    owner = data.get('owner', '').strip()
    phone = data.get('phone', '').strip()
    email = data.get('email', '').strip()
    gst = data.get('gst', '').strip()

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
# SHOWROOM INVENTORY & ENQUIRY MANAGEMENT
# -------------------------------------------------------------
@app.route('/api/showroom/inventory', methods=['GET'])
def get_showroom_inventory():
    showroom_id = request.args.get('showroom_id')
    if not showroom_id:
        return jsonify({'error': 'Showroom ID parameter is required.'}), 400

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
def add_showroom_vehicle():
    data = request.get_json() or {}
    showroom_id = data.get('showroom_id')
    brand = data.get('brand', '').strip()
    model = data.get('model', '').strip()
    price = data.get('price')

    if not showroom_id or not brand or not model or price is None:
        return jsonify({'error': 'Showroom ID, brand, model, and price are required.'}), 400

    veh_id = f"veh-{uuid.uuid4().hex[:6]}"
    images = data.get('images', [])
    if isinstance(images, str):
        images = [images]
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
        data.get('variant', 'Standard'),
        int(data.get('year', 2023)),
        float(price),
        int(data.get('km_driven', 20000)),
        data.get('fuel', 'Petrol'),
        data.get('transmission', 'Automatic'),
        int(data.get('owners', 1)),
        data.get('color', 'Classic White'),
        data.get('reg_number', 'KA 01 XX 0000'),
        data.get('engine_cc', '1500 cc'),
        data.get('description', 'Verified second-hand vehicle in excellent condition.'),
        json.dumps(features),
        json.dumps(images),
        int(data.get('inspection_score', 98)),
        datetime.utcnow().isoformat()
    ))
    conn.commit()
    conn.close()

    return jsonify({
        'success': True,
        'vehicle_id': veh_id,
        'message': f"{brand} {model} has been uploaded to your showroom inventory and published on CarZoo!"
    }), 201

@app.route('/api/showroom/vehicles/<veh_id>', methods=['PUT', 'DELETE'])
def manage_showroom_vehicle(veh_id):
    conn = get_db()
    cursor = conn.cursor()

    if request.method == 'DELETE':
        cursor.execute("DELETE FROM vehicles WHERE id = ?;", (veh_id,))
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
            updates.append(f"{col} = ?")
            params.append(str(data[key]).strip())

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
    if 'features' in data and data['features'] is not None:
        raw_feats = data['features']
        feats_list = [f.strip() for f in raw_feats.split(',') if f.strip()] if isinstance(raw_feats, str) else list(raw_feats)
        updates.append("features_json = ?")
        params.append(json.dumps(feats_list))
    if 'images' in data and data['images'] is not None:
        updates.append("images_json = ?")
        params.append(json.dumps(list(data['images'])))

    if updates:
        params.append(veh_id)
        cursor.execute(f"UPDATE vehicles SET {', '.join(updates)} WHERE id = ?;", params)
        conn.commit()

    conn.close()
    return jsonify({'success': True, 'message': 'Vehicle updated successfully.'})

@app.route('/api/showroom/enquiries', methods=['GET', 'PUT'])
def showroom_enquiries():
    conn = get_db()
    cursor = conn.cursor()

    if request.method == 'PUT':
        data = request.get_json() or {}
        enq_id = data.get('enquiry_id')
        new_status = data.get('status', 'Contacted')
        if enq_id:
            cursor.execute("UPDATE enquiries SET status = ? WHERE id = ?;", (new_status, enq_id))
            conn.commit()
        conn.close()
        return jsonify({'success': True, 'message': 'Enquiry status updated.'})

    showroom_id = request.args.get('showroom_id')
    if not showroom_id:
        conn.close()
        return jsonify({'error': 'Showroom ID parameter is required.'}), 400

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


@app.route('/api/buyer/signup', methods=['POST'])
def buyer_signup():
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    phone = (data.get('phone') or '').strip()
    email = (data.get('email') or '').strip()
    password = (data.get('password') or '').strip()

    digits = normalize_buyer_phone(phone)
    if not name or len(digits) < 10 or '@' not in email or '.' not in email.split('@')[-1]:
        return jsonify({'error': 'Please provide a valid full name, 10-digit phone number, and email address.'}), 400
    if len(password) < 4:
        return jsonify({'error': 'Password must be at least 4 characters long.'}), 400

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
    conn.close()

    return jsonify({
        'success': True,
        'buyer': {
            'id': buyer_id,
            'name': name,
            'phone': digits,
            'email': email.lower()
        }
    }), 201


@app.route('/api/buyer/login', methods=['POST'])
def buyer_login():
    data = request.get_json() or {}
    identifier = (data.get('identifier') or data.get('email') or data.get('phone') or '').strip()
    password = (data.get('password') or '').strip()

    if not identifier:
        return jsonify({'error': 'Please enter your registered phone number or email.'}), 400
    if len(password) < 4:
        return jsonify({'error': 'Please enter your password (minimum 4 characters).'}), 400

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
    if stored_hash:
        if hash_password(password) != stored_hash:
            conn.close()
            return jsonify({'error': 'Incorrect password. Please try again.'}), 401
    else:
        # Upgrade legacy pre-password buyer row seamlessly on first password login
        cursor.execute("UPDATE buyers SET password_hash = ? WHERE id = ?;", (hash_password(password), row['id']))

    now = datetime.utcnow().isoformat()
    cursor.execute("UPDATE buyers SET last_login_at = ? WHERE id = ?;", (now, row['id']))
    conn.commit()
    conn.close()

    return jsonify({
        'success': True,
        'buyer': {
            'id': row['id'],
            'name': row['name'],
            'phone': row['phone'],
            'email': row['email']
        }
    })


@app.route('/api/buyer/reset-password', methods=['POST'])
def buyer_reset_password():
    data = request.get_json() or {}
    identifier = (data.get('identifier') or data.get('phone') or data.get('email') or '').strip()
    email_alt = (data.get('email') or '').strip()
    new_password = (data.get('new_password') or '').strip()

    if not identifier:
        return jsonify({'error': 'Please enter your registered phone number or email address.'}), 400
    if len(new_password) < 4:
        return jsonify({'error': 'New password must be at least 4 characters long.'}), 400

    id_digits = normalize_buyer_phone(identifier)
    conn = get_db()
    cursor = conn.cursor()
    row = None

    if '@' in identifier:
        cursor.execute("SELECT * FROM buyers WHERE LOWER(TRIM(email)) = LOWER(?);", (identifier,))
        row = cursor.fetchone()
    if not row and len(id_digits) >= 10:
        cursor.execute("SELECT * FROM buyers;")
        for candidate in cursor.fetchall():
            if normalize_buyer_phone(candidate['phone']) == id_digits:
                row = candidate
                break
    if not row and email_alt and '@' in email_alt:
        cursor.execute("SELECT * FROM buyers WHERE LOWER(TRIM(email)) = LOWER(?);", (email_alt,))
        row = cursor.fetchone()

    if not row:
        conn.close()
        return jsonify({'error': 'No registered buyer account found for that phone number or email.'}), 404

    now = datetime.utcnow().isoformat()
    cursor.execute(
        "UPDATE buyers SET password_hash = ?, last_login_at = ? WHERE id = ?;",
        (hash_password(new_password), now, row['id'])
    )
    conn.commit()
    conn.close()

    return jsonify({
        'success': True,
        'buyer': {
            'id': row['id'],
            'name': row['name'],
            'phone': row['phone'],
            'email': row['email']
        }
    })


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
def buyer_profile():
    conn = get_db()
    cursor = conn.cursor()

    if request.method == 'GET':
        buyer_id = (request.args.get('buyer_id') or '').strip()
        phone = (request.args.get('phone') or '').strip()
        email = (request.args.get('email') or '').strip()

        row = _find_buyer_row(cursor, buyer_id=buyer_id, phone=phone, email=email)
        lookup_phone = normalize_buyer_phone(row['phone'] if row else phone)
        lookup_email = (row['email'] if row else email).strip().lower()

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

        buyer_payload = None
        if row:
            buyer_payload = {
                'id': row['id'],
                'name': row['name'],
                'phone': row['phone'],
                'email': row['email'],
                'created_at': row['created_at'] or '',
                'last_login_at': row['last_login_at'] or ''
            }
        conn.close()
        return jsonify({'success': True, 'buyer': buyer_payload, 'enquiries': enquiries})

    # PUT: Update buyer profile details
    data = request.get_json() or {}
    buyer_id = (data.get('buyer_id') or data.get('id') or '').strip()
    name = (data.get('name') or '').strip()
    phone = (data.get('phone') or '').strip()
    email = (data.get('email') or '').strip().lower()

    digits = normalize_buyer_phone(phone)
    if not name or len(digits) < 10 or '@' not in email or '.' not in email.split('@')[-1]:
        conn.close()
        return jsonify({'error': 'Please provide a valid full name, 10-digit phone number, and email address.'}), 400

    row = _find_buyer_row(cursor, buyer_id=buyer_id, phone=digits, email=email)
    if not row:
        conn.close()
        return jsonify({'error': 'Buyer account not found.'}), 404

    cursor.execute("SELECT id, phone, email FROM buyers WHERE id != ?;", (row['id'],))
    for other in cursor.fetchall():
        if normalize_buyer_phone(other['phone']) == digits or (other['email'] or '').strip().lower() == email:
            conn.close()
            return jsonify({'error': 'Another account already uses that phone number or email address.'}), 409

    cursor.execute(
        "UPDATE buyers SET name = ?, phone = ?, email = ? WHERE id = ?;",
        (name, digits, email, row['id'])
    )
    conn.commit()
    cursor.execute("SELECT id, name, phone, email, created_at, last_login_at FROM buyers WHERE id = ?;", (row['id'],))
    updated = cursor.fetchone()
    conn.close()

    return jsonify({
        'success': True,
        'buyer': {
            'id': updated['id'],
            'name': updated['name'],
            'phone': updated['phone'],
            'email': updated['email'],
            'created_at': updated['created_at'] or '',
            'last_login_at': updated['last_login_at'] or ''
        }
    })


SUBSCRIPTION_PLANS = {
    'starter': {
        'plan_code': 'starter',
        'plan_name': 'Starter Showroom',
        'billing_cycle': 'Monthly',
        'price_inr': 1999,
        'max_listings': 10
    },
    'pro': {
        'plan_code': 'pro',
        'plan_name': 'CarZoo Pro Partner',
        'billing_cycle': 'Annual',
        'price_inr': 14999,
        'max_listings': 50
    },
    'enterprise': {
        'plan_code': 'enterprise',
        'plan_name': 'Enterprise Multi-Hub',
        'billing_cycle': 'Annual',
        'price_inr': 34999,
        'max_listings': 250
    }
}


@app.route('/api/showroom/subscription', methods=['GET', 'POST'])
def showroom_subscription():
    if request.method == 'GET':
        showroom_id = request.args.get('showroom_id')
        if not showroom_id:
            return jsonify({'error': 'showroom_id is required'}), 400
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM showroom_subscriptions WHERE showroom_id = ?;", (showroom_id,))
        row = cursor.fetchone()
        if not row:
            now_iso = datetime.utcnow().isoformat()
            renews_iso = f"{datetime.utcnow().year + 1}-{datetime.utcnow().month:02d}-{min(datetime.utcnow().day, 28):02d}"
            cursor.execute("""
            INSERT INTO showroom_subscriptions (showroom_id, plan_code, plan_name, billing_cycle, price_inr, max_listings, status, started_at, renews_at, updated_at)
            VALUES (?, 'pro', 'CarZoo Pro Partner', 'Annual', 14999, 50, 'Active', ?, ?, ?);
            """, (showroom_id, now_iso[:10], renews_iso, now_iso))
            conn.commit()
            cursor.execute("SELECT * FROM showroom_subscriptions WHERE showroom_id = ?;", (showroom_id,))
            row = cursor.fetchone()
        conn.close()
        return jsonify({'success': True, 'subscription': dict(row), 'plans': list(SUBSCRIPTION_PLANS.values())})

    data = request.get_json() or {}
    showroom_id = data.get('showroom_id')
    plan_code = (data.get('plan_code') or '').strip().lower()
    if not showroom_id or plan_code not in SUBSCRIPTION_PLANS:
        return jsonify({'error': 'Valid showroom_id and plan_code are required.'}), 400

    plan = SUBSCRIPTION_PLANS[plan_code]
    now = datetime.utcnow()
    now_iso = now.isoformat()
    if plan['billing_cycle'] == 'Monthly':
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
def submit_buyer_enquiry():
    data = request.get_json() or {}
    vehicle_id = data.get('vehicle_id')
    buyer_name = data.get('buyer_name', '').strip()
    buyer_phone = data.get('buyer_phone', '').strip()
    message = data.get('message', '').strip()
    preferred_date = data.get('preferred_date', '')

    if not vehicle_id or not buyer_name or not buyer_phone:
        return jsonify({'error': 'Vehicle ID, your name, and your mobile number are required.'}), 400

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
        data.get('buyer_email', ''),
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
if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    ip = get_local_network_ip()
    print("=============================================================")
    print("  CARZOO: Two Connected Platforms Running on One Backend")
    print("=============================================================")
    print(f"  [1] Public Buyer Marketplace: http://127.0.0.1:{port}/")
    print(f"  [2] Showroom Partner Portal:  http://127.0.0.1:{port}/showroom")
    print("-------------------------------------------------------------")
    print(f"  MOBILE PHONE WI-FI ACCESS (Open on phone browser):")
    print(f"  >> Buyer App:    http://{ip}:{port}/")
    print(f"  >> Showroom App: http://{ip}:{port}/showroom")
    print(f"  >> Mobile Hub:   http://{ip}:{port}/mobile")
    print("=============================================================")
    app.run(host='0.0.0.0', port=port, debug=True)

