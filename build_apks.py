import os
import sys
import zipfile
import struct
import io
import json
import glob
import tempfile
import subprocess
from PIL import Image

try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env'))
except ImportError:
    pass

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_APK = os.path.join(BASE_DIR, 'original_base.apk')
VERSION_FILE = os.path.join(BASE_DIR, 'app_version.json')
KEYSTORE = os.path.join(BASE_DIR, 'carzoo_release.keystore')


def _find_android_sdk():
    for candidate in (
        os.environ.get('ANDROID_SDK_ROOT', ''),
        os.environ.get('ANDROID_HOME', ''),
        os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Android', 'Sdk'),
        r"C:\Users\bluef\AppData\Local\Android\Sdk",
    ):
        if candidate and os.path.isdir(candidate):
            return candidate
    return r"C:\Users\bluef\AppData\Local\Android\Sdk"


def _find_latest_build_tools(sdk_root):
    bt_root = os.path.join(sdk_root, 'build-tools')
    if os.path.isdir(bt_root):
        versions = sorted(
            [d for d in os.listdir(bt_root) if os.path.isdir(os.path.join(bt_root, d))],
            reverse=True,
        )
        if versions:
            return os.path.join(bt_root, versions[0])
    return os.path.join(sdk_root, 'build-tools', '35.0.0')


def _find_latest_platform_jar(sdk_root):
    platforms_root = os.path.join(sdk_root, 'platforms')
    if os.path.isdir(platforms_root):
        for preferred in ('android-34', 'android-35', 'android-36'):
            jar = os.path.join(platforms_root, preferred, 'android.jar')
            if os.path.isfile(jar):
                return jar
        for d in sorted(os.listdir(platforms_root), reverse=True):
            jar = os.path.join(platforms_root, d, 'android.jar')
            if os.path.isfile(jar):
                return jar
    return os.path.join(sdk_root, 'platforms', 'android-34', 'android.jar')


_SDK_ROOT = _find_android_sdk()
ANDROID_BUILD_TOOLS = _find_latest_build_tools(_SDK_ROOT)
ANDROID_PLATFORM_JAR = _find_latest_platform_jar(_SDK_ROOT)
ZIPALIGN = os.path.join(ANDROID_BUILD_TOOLS, "zipalign.exe")
APKSIGNER = os.path.join(ANDROID_BUILD_TOOLS, "apksigner.bat")
D8_TOOL = os.path.join(ANDROID_BUILD_TOOLS, "d8.bat")


def get_current_lan_ip():
    try:
        import socket
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return '10.214.25.198'


def bump_app_version():
    """Increment monotonic versionCode so Android updates installed CarZoo cleanly in-place or installs fresh."""
    vcode = 2
    if os.path.isfile(VERSION_FILE):
        try:
            with open(VERSION_FILE, 'r', encoding='utf-8') as f:
                vcode = int(json.load(f).get('versionCode', 1)) + 1
        except Exception:
            vcode = 2
    vname = f"2.0.{vcode}"
    lan_ip = get_current_lan_ip()
    data = {'versionCode': vcode, 'versionName': vname, 'packageId': 'com.autohub.marketplace', 'serverIp': lan_ip}
    with open(VERSION_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2)
    app_ver_js = os.path.join(BASE_DIR, 'static', 'js', 'app_version.js')
    with open(app_ver_js, 'w', encoding='utf-8') as f:
        f.write(f"window.CARZOO_APP_VERSION = {json.dumps(data)};\nwindow.CARZOO_SERVER_IP = {json.dumps(lan_ip)};\n")
    return vcode, vname


def patch_sdk_versions(b, target_sdk=34, version_code=2):
    """
    Patches compileSdkVersion, platformBuildVersionCode, targetSdkVersion, and versionCode.
    Ensures release compatibility and seamless in-place Android upgrades across all devices.
    """
    b = bytearray(b)
    sp_size = struct.unpack_from('<I', b, 12)[0]
    rm_size = struct.unpack_from('<I', b, 8 + sp_size + 4)[0]
    p = 8 + sp_size + rm_size

    sp_type, sp_sz = struct.unpack_from('<II', b, 8)
    sc, stc, flags, s_start, st_start = struct.unpack_from('<IIIII', b, 16)
    offsets = [struct.unpack_from('<I', b, 36 + i*4)[0] for i in range(sc)]
    strings = []
    for off in offsets:
        pos = 8 + s_start + off
        l = struct.unpack_from('<H', b, pos)[0]
        strings.append(b[pos+2 : pos+2+l*2].decode('utf-16le', errors='replace'))

    while p < len(b):
        ctype, csize = struct.unpack_from('<II', b, p)
        if ctype == 0x00100102:
            line, comm, ns, name = struct.unpack_from('<IIII', b, p+8)
            elem = strings[name]
            a_start, a_size, a_count = struct.unpack_from('<HHH', b, p+24)[:3]
            attr_p = p + 16 + a_start
            for i in range(a_count):
                entry_p = attr_p + i*20
                ns_i, name_i, raw_val, val_size, val_res0, val_type, val_data = struct.unpack('<IIIHBB I', b[entry_p : entry_p + 20])
                name_s = strings[name_i] if name_i < len(strings) else f'res_{name_i}'
                if name_s in ['targetSdkVersion', 'compileSdkVersion', 'platformBuildVersionCode', 'platformBuildVersionName']:
                    struct.pack_into('<I', b, entry_p + 16, target_sdk)
                elif name_s == 'versionCode':
                    struct.pack_into('<I', b, entry_p + 16, version_code)
        p += csize
    return bytes(b)


def reconstruct_axml(axml_data, string_replacements=None, version_code=2):
    """
    Reconstructs Android binary XML (AXML) with string replacements.
    Guarantees exact alignment and valid format.
    """
    if string_replacements is None:
        string_replacements = {}
    
    sp_type, sp_size = struct.unpack_from('<II', axml_data, 8)
    string_count, style_count, flags, strings_start, styles_start = struct.unpack_from('<IIIII', axml_data, 16)
    
    orig_offsets = [struct.unpack_from('<I', axml_data, 36 + i*4)[0] for i in range(string_count)]
    orig_strings_data_start = 8 + strings_start
    
    strings = []
    for off in orig_offsets:
        p = orig_strings_data_start + off
        length = struct.unpack_from('<H', axml_data, p)[0]
        s = axml_data[p+2 : p+2+length*2].decode('utf-16le')
        strings.append(s)
    
    # Apply replacements
    new_strings = [string_replacements.get(s, s) for s in strings]
    
    # Build new string pool data
    new_string_bytes = bytearray()
    new_offsets = []
    for s in new_strings:
        new_offsets.append(len(new_string_bytes))
        u16 = s.encode('utf-16le')
        new_string_bytes += struct.pack('<H', len(s)) + u16 + b'\x00\x00'
    
    offsets_size = string_count * 4
    new_strings_start = 28 + offsets_size
    
    # Pad new_string_bytes so whole string pool chunk is 4-byte aligned
    chunk_content_size = new_strings_start + len(new_string_bytes)
    pad = (4 - (chunk_content_size % 4)) % 4
    new_string_bytes += b'\x00' * pad
    new_sp_size = new_strings_start + len(new_string_bytes)
    
    new_sp_header = struct.pack('<IIIIIII',
        0x001c0001,
        new_sp_size,
        string_count,
        0, # style count
        0, # flags (utf-16)
        new_strings_start,
        0  # styles start
    )
    
    new_offsets_bytes = bytearray()
    for off in new_offsets:
        new_offsets_bytes += struct.pack('<I', off)
        
    new_sp_chunk = new_sp_header + new_offsets_bytes + new_string_bytes
    rest_data = axml_data[8 + sp_size:]
    
    total_size = 8 + len(new_sp_chunk) + len(rest_data)
    new_root_header = struct.pack('<II', 0x00080003, total_size)
    
    rebuilt = new_root_header + new_sp_chunk + rest_data
    patched = patch_sdk_versions(rebuilt, target_sdk=34, version_code=version_code)
    return inject_cleartext_traffic_axml(patched)


def inject_cleartext_traffic_axml(axml_bytes):
    """
    Inject android:usesCleartextTraffic="true" (0x010104ec) on <application> in binary AXML
    so Capacitor WebView can reach local LAN HTTP servers (http://<LAN-IP>:5000) on Android 9+.
    """
    sp_type, sp_size = struct.unpack_from('<II', axml_bytes, 8)
    string_count, style_count, flags, strings_start, styles_start = struct.unpack_from('<IIIII', axml_bytes, 16)
    orig_offsets = [struct.unpack_from('<I', axml_bytes, 36 + i * 4)[0] for i in range(string_count)]
    orig_strings_data_start = 8 + strings_start

    strings = []
    for off in orig_offsets:
        p = orig_strings_data_start + off
        length = struct.unpack_from('<H', axml_bytes, p)[0]
        strings.append(axml_bytes[p + 2 : p + 2 + length * 2].decode('utf-16le'))

    rm_off = 8 + sp_size
    rm_type, rm_size = struct.unpack_from('<II', axml_bytes, rm_off)
    if rm_type != 0x00080180:
        return axml_bytes

    rm_count = (rm_size - 8) // 4
    res_ids = [struct.unpack_from('<I', axml_bytes, rm_off + 8 + i * 4)[0] for i in range(rm_count)]

    CLEARTEXT_RES_ID = 0x010104EC
    if CLEARTEXT_RES_ID in res_ids:
        ins_idx = res_ids.index(CLEARTEXT_RES_ID)
        shift_needed = False
    else:
        ins_idx = rm_count
        strings.insert(ins_idx, 'usesCleartextTraffic')
        res_ids.insert(ins_idx, CLEARTEXT_RES_ID)
        shift_needed = True

    def shift_idx(val):
        if shift_needed and val != 0xFFFFFFFF and val >= ins_idx:
            return val + 1
        return val

    try:
        android_ns_idx = strings.index('http://schemas.android.com/apk/res/android')
    except ValueError:
        return axml_bytes

    # Walk and update XML chunks
    xml_out = bytearray()
    p = rm_off + rm_size
    while p < len(axml_bytes):
        ctype, csize = struct.unpack_from('<II', axml_bytes, p)
        chunk = bytearray(axml_bytes[p : p + csize])

        if ctype in (0x00100100, 0x00100101, 0x00100103):  # START_NS, END_NS, END_ELEMENT
            ns_v, name_v = struct.unpack_from('<II', chunk, 16)
            struct.pack_into('<II', chunk, 16, shift_idx(ns_v), shift_idx(name_v))
        elif ctype == 0x00100104:  # TEXT
            name_v = struct.unpack_from('<I', chunk, 16)[0]
            struct.pack_into('<I', chunk, 16, shift_idx(name_v))
        elif ctype == 0x00100102:  # START_ELEMENT
            ns_v, name_v = struct.unpack_from('<II', chunk, 16)
            new_name_v = shift_idx(name_v)
            struct.pack_into('<II', chunk, 16, shift_idx(ns_v), new_name_v)
            a_start, a_size, a_count = struct.unpack_from('<HHH', chunk, 24)
            attr_base = 16 + a_start
            app_already_has = False
            insert_pos = a_count
            for i in range(a_count):
                ep = attr_base + i * a_size
                a_ns, a_name, a_raw, vsz, vr0, vtype, vdata = struct.unpack('<IIIHBB I', chunk[ep : ep + 20])
                new_a_name = shift_idx(a_name)
                new_vdata = shift_idx(vdata) if vtype == 0x03 else vdata
                struct.pack_into('<IIIHBB I', chunk, ep, shift_idx(a_ns), new_a_name, shift_idx(a_raw), vsz, vr0, vtype, new_vdata)
                if new_a_name == ins_idx:
                    app_already_has = True
                if new_a_name < len(res_ids) and res_ids[new_a_name] > CLEARTEXT_RES_ID and insert_pos == a_count:
                    insert_pos = i

            if strings[new_name_v] == 'application' and not app_already_has:
                new_attr = struct.pack('<IIIHBB I', android_ns_idx, ins_idx, 0xFFFFFFFF, 8, 0, 0x12, 0xFFFFFFFF)
                byte_pos = attr_base + insert_pos * a_size
                chunk[byte_pos:byte_pos] = new_attr
                struct.pack_into('<I', chunk, 4, len(chunk))
                struct.pack_into('<H', chunk, 28, a_count + 1)

        xml_out.extend(chunk)
        p += csize

    # Rebuild StringPool
    new_string_bytes = bytearray()
    new_offsets = []
    for s in strings:
        new_offsets.append(len(new_string_bytes))
        new_string_bytes += struct.pack('<H', len(s)) + s.encode('utf-16le') + b'\x00\x00'
    new_strings_start = 28 + len(strings) * 4
    pad = (4 - ((new_strings_start + len(new_string_bytes)) % 4)) % 4
    new_string_bytes += b'\x00' * pad
    new_sp_size = new_strings_start + len(new_string_bytes)
    new_sp_header = struct.pack('<IIIIIII', 0x001C0001, new_sp_size, len(strings), 0, 0, new_strings_start, 0)
    new_offsets_bytes = b''.join(struct.pack('<I', o) for o in new_offsets)
    new_sp_chunk = new_sp_header + new_offsets_bytes + new_string_bytes

    # Rebuild ResourceMap
    new_rm_size = 8 + len(res_ids) * 4
    new_rm_chunk = struct.pack('<II', 0x00080180, new_rm_size) + b''.join(struct.pack('<I', r) for r in res_ids)

    total_len = 8 + len(new_sp_chunk) + len(new_rm_chunk) + len(xml_out)
    return struct.pack('<II', 0x00080003, total_len) + new_sp_chunk + new_rm_chunk + bytes(xml_out)


def generate_resized_icons(icon_path, logo_path=None):
    """
    Generate launcher & adaptive foreground icon PNG bytes for all standard Android DPIs.
    """
    img = Image.open(icon_path).convert('RGBA')
    logo = Image.open(logo_path).convert('RGBA') if (logo_path and os.path.isfile(logo_path)) else None
    dpis = {
        'mdpi': 48,
        'hdpi': 72,
        'xhdpi': 96,
        'xxhdpi': 144,
        'xxxhdpi': 192
    }
    fg_dpis = {
        'mdpi': 108,
        'hdpi': 162,
        'xhdpi': 216,
        'xxhdpi': 324,
        'xxxhdpi': 432
    }
    results = {}
    for dpi, size in dpis.items():
        resized = img.resize((size, size), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        resized.save(buf, format='PNG', optimize=True)
        fg_size = fg_dpis[dpi]
        fg_canvas = Image.new('RGBA', (fg_size, fg_size), (255, 255, 255, 255))
        if logo is not None:
            tw = round(fg_size * 0.62)
            th = round(logo.height * (tw / logo.width))
            fg_logo = logo.resize((tw, th), Image.Resampling.LANCZOS)
            fg_canvas.paste(fg_logo, ((fg_size - tw) // 2, (fg_size - th) // 2), fg_logo)
        else:
            fg_resized = img.resize((fg_size, fg_size), Image.Resampling.LANCZOS)
            fg_canvas.paste(fg_resized, (0, 0), fg_resized)
        fg_buf = io.BytesIO()
        fg_canvas.save(fg_buf, format='PNG', optimize=True)
        results[dpi] = {'icon': buf.getvalue(), 'fg': fg_buf.getvalue()}
    return results


def generate_splash_bytes(logo_path, orig_splash_bytes):
    """Generate a crisp white splash PNG matching original splash dimensions with centered CarZoo logo."""
    orig = Image.open(io.BytesIO(orig_splash_bytes))
    w, h = orig.size
    canvas = Image.new('RGB', (w, h), (255, 255, 255))
    logo = Image.open(logo_path).convert('RGBA')
    target_w = max(120, round(min(w, h) * 0.62))
    target_h = round(logo.height * (target_w / logo.width))
    resized = logo.resize((target_w, target_h), Image.Resampling.LANCZOS)
    canvas.paste(resized, ((w - target_w) // 2, (h - target_h) // 2), resized)
    buf = io.BytesIO()
    canvas.save(buf, format='PNG', optimize=True)
    return buf.getvalue()


def compile_main_activity_dex():
    """
    Compiles a native MainActivity extending BridgeActivity that registers an
    AndroidX OnBackPressedCallback so system edge-swipes and back buttons route
    to window.handleAppBack() instead of exiting the app immediately.
    Returns raw bytes for classes6.dex.
    """
    with tempfile.TemporaryDirectory() as tmp:
        src_dir = os.path.join(tmp, 'src')
        cls_dir = os.path.join(tmp, 'cls')
        dex_dir = os.path.join(tmp, 'dex')
        os.makedirs(cls_dir, exist_ok=True)
        os.makedirs(dex_dir, exist_ok=True)

        files = {
            os.path.join(src_dir, 'androidx', 'activity', 'OnBackPressedCallback.java'): '''package androidx.activity;
public abstract class OnBackPressedCallback {
    public OnBackPressedCallback(boolean enabled) {}
    public abstract void handleOnBackPressed();
}
''',
            os.path.join(src_dir, 'androidx', 'activity', 'OnBackPressedDispatcher.java'): '''package androidx.activity;
public final class OnBackPressedDispatcher {
    public final void addCallback(OnBackPressedCallback callback) {}
}
''',
            os.path.join(src_dir, 'androidx', 'activity', 'ComponentActivity.java'): '''package androidx.activity;
public class ComponentActivity extends android.app.Activity {
    public final OnBackPressedDispatcher getOnBackPressedDispatcher() { return null; }
}
''',
            os.path.join(src_dir, 'com', 'getcapacitor', 'Bridge.java'): '''package com.getcapacitor;
public class Bridge {
    public android.webkit.WebView getWebView() { return null; }
}
''',
            os.path.join(src_dir, 'com', 'getcapacitor', 'BridgeActivity.java'): '''package com.getcapacitor;
public class BridgeActivity extends androidx.activity.ComponentActivity {
    public Bridge getBridge() { return null; }
}
''',
            os.path.join(src_dir, 'com', 'autohub', 'marketplace', 'MainActivity.java'): '''package com.autohub.marketplace;

import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getOnBackPressedDispatcher().addCallback(new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                Bridge br = getBridge();
                WebView wv = (br != null) ? br.getWebView() : null;
                if (wv == null) {
                    finish();
                    return;
                }
                wv.evaluateJavascript(
                    "(function(){ try { return (window.handleAppBack && window.handleAppBack()) ? 'true' : 'false'; } catch(e) { return 'false'; } })()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if (!"\\"true\\"".equals(value) && !"true".equals(value)) {
                                MainActivity.this.finish();
                            }
                        }
                    }
                );
            }
        });
    }
}
'''
        }

        java_paths = []
        for path, content in files.items():
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, 'w', encoding='utf-8') as f:
                f.write(content)
            java_paths.append(path)

        javac_cmd = [
            'javac',
            '--release', '17',
            '-cp', ANDROID_PLATFORM_JAR,
            '-d', cls_dir,
            *java_paths
        ]
        res_jc = subprocess.run(javac_cmd, capture_output=True, text=True)
        if res_jc.returncode != 0:
            raise RuntimeError(f"javac failed:\n{res_jc.stderr}")

        main_classes = glob.glob(os.path.join(cls_dir, 'com', 'autohub', 'marketplace', '*.class'))
        if not main_classes:
            raise RuntimeError("No compiled MainActivity classes found")

        d8_cmd = [
            D8_TOOL,
            '--release',
            '--min-api', '21',
            '--lib', ANDROID_PLATFORM_JAR,
            '--output', dex_dir,
            *main_classes
        ]
        res_d8 = subprocess.run(d8_cmd, capture_output=True, text=True)
        if res_d8.returncode != 0:
            raise RuntimeError(f"d8 failed:\n{res_d8.stderr}")

        dex_path = os.path.join(dex_dir, 'classes.dex')
        with open(dex_path, 'rb') as f:
            return f.read()


def build_unified_carzoo_apk(target_apk_path):
    vcode, vname = bump_app_version()
    print(f"\n=======================================================")
    print(f" Packaging Unified CarZoo APK v{vname} (code={vcode}): {target_apk_path}")
    print(f"=======================================================")

    icon_source = os.path.join(BASE_DIR, 'static', 'img', 'icon_buyer_512.png')
    logo_source = os.path.join(BASE_DIR, 'static', 'img', 'carzoo_logo_2x.png')
    icons_by_dpi = generate_resized_icons(icon_source, logo_source)

    with zipfile.ZipFile(BASE_APK, 'r') as base_z:
        base_namelist = set(base_z.namelist())
        overrides = {}

        # 1. AndroidManifest.xml: targetSdk=34, codename 'REL', bumped versionCode/versionName
        orig_manifest = base_z.read('AndroidManifest.xml')
        manifest_replacements = {
            '16': 'REL',
            '1.0': vname
        }
        overrides['AndroidManifest.xml'] = reconstruct_axml(orig_manifest, manifest_replacements, version_code=vcode)

        # 2. resources.arsc: application label 'CarZoo' (Must be uncompressed!)
        orig_arsc = base_z.read('resources.arsc')
        overrides['resources.arsc'] = orig_arsc.replace(b'\x06\x06Dealer\x00', b'\x06\x06CarZoo\x00')

        # 2.5 Native Android MainActivity DEX (routes back button & edge-swipe to handleAppBack)
        print("Compiling native MainActivity back-navigation DEX (classes6.dex)...")
        overrides['classes6.dex'] = compile_main_activity_dex()

        # 3. capacitor.config.json: Single unified CarZoo application configuration
        cap_cfg = '''{
\t"appId": "com.autohub.marketplace",
\t"appName": "CarZoo",
\t"webDir": "dist",
\t"bundledWebRuntime": false,
\t"server": {
\t\t"androidScheme": "https"
\t},
\t"android": {
\t\t"backgroundColor": "#FFFFFF",
\t\t"allowMixedContent": true,
\t\t"captureInput": true
\t}
}'''
        overrides['assets/capacitor.config.json'] = cap_cfg.encode('utf-8')

        # 4. Launcher Icons (all DPIs) & Splash Screens
        for dpi, dpi_data in icons_by_dpi.items():
            for suffix in ['ic_launcher.png', 'ic_launcher_round.png']:
                key = f'res/mipmap-{dpi}-v4/{suffix}'
                if key in base_namelist:
                    overrides[key] = dpi_data['icon']
            fg_key = f'res/mipmap-{dpi}-v4/ic_launcher_foreground.png'
            if fg_key in base_namelist:
                overrides[fg_key] = dpi_data['fg']

        for entry_name in base_namelist:
            if 'splash' in entry_name.lower() and entry_name.endswith('.png'):
                overrides[entry_name] = generate_splash_bytes(logo_source, base_z.read(entry_name))

        # 5. Web Assets in assets/public/
        with open(os.path.join(BASE_DIR, 'index.html'), 'rb') as f:
            index_bytes = f.read()
            overrides['assets/public/index.html'] = index_bytes

        with open(os.path.join(BASE_DIR, 'buyer.html'), 'rb') as f:
            buyer_bytes = f.read()
            overrides['assets/public/buyer.html'] = buyer_bytes
            overrides['assets/public/people.html'] = buyer_bytes

        with open(os.path.join(BASE_DIR, 'dealer.html'), 'rb') as f:
            dealer_bytes = f.read()
            overrides['assets/public/dealer.html'] = dealer_bytes
            overrides['assets/public/showroom.html'] = dealer_bytes

        # Mobile route in APK points to unified index.html
        overrides['assets/public/mobile.html'] = index_bytes

        with open(os.path.join(BASE_DIR, 'manifest.json'), 'rb') as f:
            manifest_content = f.read()
            overrides['assets/public/manifest.json'] = manifest_content

        # Include frontend files from static/ (excluding user uploads)
        static_dir = os.path.join(BASE_DIR, 'static')
        for root, dirs, files in os.walk(static_dir):
            dirs[:] = [d for d in dirs if d.lower() != 'uploads']
            for file in files:
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, BASE_DIR).replace('\\', '/')
                with open(full_path, 'rb') as f:
                    overrides[f'assets/public/{rel_path}'] = f.read()

        # Build initial unsigned APK zip
        temp_unsigned = target_apk_path + '.unsigned.apk'
        temp_aligned = target_apk_path + '.aligned.apk'

        with zipfile.ZipFile(temp_unsigned, 'w') as out_z:
            all_entries = {}
            for item in base_z.infolist():
                name = item.filename
                # Strip old signatures and stale public assets
                if name.startswith('META-INF/') and (name.endswith('.SF') or name.endswith('.RSA') or name.endswith('.DSA') or name.endswith('MANIFEST.MF')):
                    continue
                if name.startswith('assets/public/'):
                    continue
                if name in overrides:
                    all_entries[name] = overrides.pop(name)
                else:
                    all_entries[name] = base_z.read(name)

            for name, data in overrides.items():
                all_entries[name] = data

            for name, data in all_entries.items():
                is_arsc = (name == 'resources.arsc')
                zi = zipfile.ZipInfo(name)
                zi.compress_type = zipfile.ZIP_STORED if is_arsc else zipfile.ZIP_DEFLATED
                out_z.writestr(zi, data)

    print(f"Repackaged unsigned APK: {temp_unsigned} ({os.path.getsize(temp_unsigned):,} bytes)")

    # Step 1: 4-Byte ZipAlign using official Android SDK zipalign.exe
    print(f"Running official Android SDK zipalign: {ZIPALIGN}")
    align_cmd = [
        ZIPALIGN,
        "-p", "-f", "4",
        temp_unsigned,
        temp_aligned
    ]
    a_res = subprocess.run(align_cmd, capture_output=True, text=True)
    if a_res.returncode != 0:
        print("Zipalign error:", a_res.stderr)
        raise RuntimeError(f"zipalign failed: {a_res.stderr}")
    print(f"Zipalign succeeded: {temp_aligned} ({os.path.getsize(temp_aligned):,} bytes)")

    # Step 2: Dual-Sign (v1 + v2 + v3) using official Android SDK apksigner.bat
    ks_pass = os.environ.get("CARZOO_KEYSTORE_PASS", "").strip()
    key_pass = os.environ.get("CARZOO_KEY_PASS", "").strip() or ks_pass
    if not ks_pass:
        import getpass
        ks_pass = getpass.getpass("Enter Android release keystore password: ")
        key_pass = getpass.getpass("Enter key password (leave blank if same): ") or ks_pass

    print(f"Signing APK using official Android SDK apksigner: {APKSIGNER}")
    sign_cmd = [
        APKSIGNER,
        "sign",
        "--ks", KEYSTORE,
        "--ks-key-alias", os.environ.get("CARZOO_KEY_ALIAS", "carzoo"),
        "--ks-pass", f"pass:{ks_pass}",
        "--key-pass", f"pass:{key_pass}",
        "--min-sdk-version", "21",
        "--v1-signing-enabled", "true",
        "--v2-signing-enabled", "true",
        "--v3-signing-enabled", "true",
        "--out", target_apk_path,
        temp_aligned
    ]
    s_res = subprocess.run(sign_cmd, capture_output=True, text=True)
    if s_res.returncode != 0:
        print("apksigner error:", s_res.stderr)
        raise RuntimeError(f"apksigner failed: {s_res.stderr}")
    print(f"apksigner succeeded: {target_apk_path} ({os.path.getsize(target_apk_path):,} bytes)")

    # Step 3: Verify APK with apksigner
    print("Verifying signed APK with apksigner...")
    verify_cmd = [
        APKSIGNER,
        "verify",
        "-v",
        "--print-certs",
        target_apk_path
    ]
    v_res = subprocess.run(verify_cmd, capture_output=True, text=True)
    print("Verification Output:")
    print(v_res.stdout)
    if v_res.returncode != 0:
        print("Verification warning/error:", v_res.stderr)
        raise RuntimeError("Verification failed")

    # Clean up temp files
    if os.path.exists(temp_unsigned):
        os.remove(temp_unsigned)
    if os.path.exists(temp_aligned):
        os.remove(temp_aligned)

    print(f"\n=======================================================")
    print(f" SUCCESS: Unified CarZoo APK Ready & Verified!")
    print(f" File: {target_apk_path} ({os.path.getsize(target_apk_path):,} bytes)")
    print(f"=======================================================")


if __name__ == '__main__':
    unified_apk = os.path.join(BASE_DIR, 'CarZoo.apk')
    build_unified_carzoo_apk(unified_apk)
