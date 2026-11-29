import os
import sys
import zipfile
import struct
import io
import subprocess
from PIL import Image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_APK = os.path.join(BASE_DIR, 'original_base.apk')
KEYSTORE = os.path.join(BASE_DIR, 'carzoo_release.keystore')
ANDROID_BUILD_TOOLS = r"C:\Users\bluef\AppData\Local\Android\Sdk\build-tools\35.0.0"
ZIPALIGN = os.path.join(ANDROID_BUILD_TOOLS, "zipalign.exe")
APKSIGNER = os.path.join(ANDROID_BUILD_TOOLS, "apksigner.bat")


def patch_sdk_versions(b, target_sdk=34):
    """
    Patches compileSdkVersion, platformBuildVersionCode, and targetSdkVersion
    from 36 (Android 16 preview) down to 34 (Android 14 stable release).
    Prevents INSTALL_PARSE_FAILED_BAD_MANIFEST on release Android phones.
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
        p += csize
    return bytes(b)


def reconstruct_axml(axml_data, string_replacements=None):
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
    return patch_sdk_versions(rebuilt, target_sdk=34)


def generate_resized_icons(icon_path):
    """
    Generate launcher icon PNG bytes for all standard Android DPIs.
    """
    img = Image.open(icon_path).convert('RGBA')
    dpis = {
        'mdpi': 48,
        'hdpi': 72,
        'xhdpi': 96,
        'xxhdpi': 144,
        'xxxhdpi': 192
    }
    results = {}
    for dpi, size in dpis.items():
        resized = img.resize((size, size), Image.Resampling.LANCZOS)
        buf = io.BytesIO()
        resized.save(buf, format='PNG', optimize=True)
        results[dpi] = buf.getvalue()
    return results


def build_unified_carzoo_apk(target_apk_path):
    print(f"\n=======================================================")
    print(f" Packaging Unified CarZoo APK: {target_apk_path}")
    print(f"=======================================================")

    icon_source = os.path.join(BASE_DIR, 'static', 'img', 'icon_buyer_512.png')
    icons_by_dpi = generate_resized_icons(icon_source)

    with zipfile.ZipFile(BASE_APK, 'r') as base_z:
        base_namelist = set(base_z.namelist())
        overrides = {}

        # 1. AndroidManifest.xml: targetSdk=34 (Android 14 Stable), release platform codename 'REL'
        orig_manifest = base_z.read('AndroidManifest.xml')
        manifest_replacements = {
            '16': 'REL'  # Replace Android preview codename with release platform codename 'REL'
        }
        overrides['AndroidManifest.xml'] = reconstruct_axml(orig_manifest, manifest_replacements)

        # 2. resources.arsc: application label 'CarZoo' (Must be uncompressed!)
        orig_arsc = base_z.read('resources.arsc')
        overrides['resources.arsc'] = orig_arsc.replace(b'\x06\x06Dealer\x00', b'\x06\x06CarZoo\x00')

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

        # 4. Launcher Icons (all DPIs)
        for dpi, icon_bytes in icons_by_dpi.items():
            for suffix in ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']:
                key = f'res/mipmap-{dpi}-v4/{suffix}'
                if key in base_namelist:
                    overrides[key] = icon_bytes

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

        # Include all files from static/
        static_dir = os.path.join(BASE_DIR, 'static')
        for root, dirs, files in os.walk(static_dir):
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
    print(f"Signing APK using official Android SDK apksigner: {APKSIGNER}")
    sign_cmd = [
        APKSIGNER,
        "sign",
        "--ks", KEYSTORE,
        "--ks-key-alias", "carzoo",
        "--ks-pass", "pass:password123",
        "--key-pass", "pass:password123",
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
