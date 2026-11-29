# Root launcher for CarZoo platform
import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(BASE_DIR, 'backend')
sys.path.insert(0, BACKEND_DIR)

from server import app, get_local_network_ip

if __name__ == '__main__':
    port = int(os.environ.get("PORT", 5000))
    ip = get_local_network_ip()
    print("=============================================================")
    print("  CARZOO: Two Connected Platforms Running on One Backend")
    print("=============================================================")
    print(f"  [1] Public Buyer Marketplace: http://127.0.0.1:{port}/people")
    print(f"  [2] Showroom Partner Portal:  http://127.0.0.1:{port}/dealer")
    print("-------------------------------------------------------------")
    print(f"  MOBILE PHONE WI-FI ACCESS (Open on mobile browser):")
    print(f"  >> Buyer App:    http://{ip}:{port}/people")
    print(f"  >> Showroom App: http://{ip}:{port}/dealer")
    print(f"  >> Mobile Hub:   http://{ip}:{port}/mobile")
    print("=============================================================")
    app.run(host='0.0.0.0', port=port, debug=True)

