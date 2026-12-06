# Root launcher for CarZoo platform
import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(BASE_DIR, 'backend')
sys.path.insert(0, BACKEND_DIR)

from server import app, get_local_network_ip, run_server

if __name__ == '__main__':
    run_server()

