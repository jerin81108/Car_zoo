import os
import sys
import zipfile
import struct
import io
import subprocess
from PIL import Image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_APK = os.path.join(BASE_DIR, 'template_base.apk')
KEYSTORE = os.path.join(BASE_DIR, 'carzoo_release.keystore')
KEY_P12 = os.path.join(BASE_DIR, 'carzoo_key.p12')
JDK_JARSIGNER = r"C:\Program Files\Java\jdk-17\bin\jarsigner.exe"

# Import V2 signer
from v2_signer import sign_apk_v2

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
    
    return new_root_header + new_sp_chunk + rest_data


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


def zipalign_apk(apk_path, aligned_path, alignment=4):
    """
    Aligns uncompressed zip entries (such as resources.arsc) to 4-byte boundaries.
    Maintains Scheme v1 signature integrity while satisfying Android's mmap() requirement.
    """
    with open(apk_path, 'rb') as f:
        in_bytes = f.read()

    in_buf = io.BytesIO(in_bytes)
    in_z = zipfile.ZipFile(in_buf, 'r')
    entries = sorted(in_z.infolist(), key=lambda x: x.header_offset)

    out_buf = io.BytesIO()
    out_z = zipfile.ZipFile(out_buf, 'w')

    for item in entries:
        raw_data = in_z.read(item.filename)
        zi = zipfile.ZipInfo(item.filename)
        zi.compress_type = item.compress_type
        zi.date_time = item.date_time
        zi.comment = item.comment

        if item.compress_type == 0:
            # Uncompressed: align data offset to 4-byte boundary
            cur_fp = out_buf.tell()
            header_base = 30 + len(item.filename.encode('utf-8'))
            pad = (alignment - ((cur_fp + header_base) % alignment)) % alignment
            if pad > 0:
                zi.extra = b'\x00' * pad
        else:
            zi.extra = item.extra

        out_z.writestr(zi, raw_data)

    out_z.close()
    in_z.close()

    with open(aligned_path, 'wb') as f:
        f.write(out_buf.getvalue())


def package_apk(target_apk_path, app_type='buyer'):
    print(f"\n=======================================================")
    print(f" Packaging {target_apk_path} ({app_type.upper()})")
    print(f"=======================================================")

    is_buyer = (app_type == 'buyer')
    icon_source = os.path.join(BASE_DIR, 'static', 'img', 'icon_buyer_512.png' if is_buyer else 'icon_showroom_512.png')
    icons_by_dpi = generate_resized_icons(icon_source)

    # Read base APK
    with zipfile.ZipFile(BASE_APK, 'r') as base_z:
        base_namelist = set(base_z.namelist())
        
        # Prepare overrides
        overrides = {}

        # 1. AndroidManifest.xml
        orig_manifest = base_z.read('AndroidManifest.xml')
        pkg_name = 'com.carzoo.buyer' if is_buyer else 'com.carzoo.showroom'
        manifest_replacements = {
            'com.autohub.marketplace': pkg_name,
            'com.carzoo.buyer': pkg_name,
            'com.carzoo.showroom': pkg_name,
            'com.autohub.marketplace.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION': f'{pkg_name}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION',
            'com.carzoo.buyer.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION': f'{pkg_name}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION',
            'com.carzoo.showroom.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION': f'{pkg_name}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION',
            'com.autohub.marketplace.androidx-startup': f'{pkg_name}.androidx-startup',
            'com.carzoo.buyer.androidx-startup': f'{pkg_name}.androidx-startup',
            'com.carzoo.showroom.androidx-startup': f'{pkg_name}.androidx-startup',
            'com.autohub.marketplace.fileprovider': f'{pkg_name}.fileprovider',
            'com.carzoo.buyer.fileprovider': f'{pkg_name}.fileprovider',
            'com.carzoo.showroom.fileprovider': f'{pkg_name}.fileprovider'
        }
        overrides['AndroidManifest.xml'] = reconstruct_axml(orig_manifest, manifest_replacements)

        # 2. resources.arsc (Must be uncompressed!)
        orig_arsc = base_z.read('resources.arsc')
        if not is_buyer:
            # Replace 'CarZoo' (6 bytes) with 'Dealer' (6 bytes)
            overrides['resources.arsc'] = orig_arsc.replace(b'\x06\x06CarZoo\x00', b'\x06\x06Dealer\x00')
        else:
            overrides['resources.arsc'] = orig_arsc.replace(b'\x06\x06Dealer\x00', b'\x06\x06CarZoo\x00')

        # 3. capacitor.config.json
        cap_cfg = f'''{{
\t"appId": "{pkg_name}",
\t"appName": "{"CarZoo" if is_buyer else "CarZoo Partner"}",
\t"webDir": "dist",
\t"bundledWebRuntime": false,
\t"server": {{
\t\t"androidScheme": "https"
\t}},
\t"android": {{
\t\t"backgroundColor": "#0b0f19",
\t\t"allowMixedContent": true,
\t\t"captureInput": true
\t}}
}}'''
        overrides['assets/capacitor.config.json'] = cap_cfg.encode('utf-8')

        # 4. Launcher Icons (mipmaps)
        for dpi, icon_bytes in icons_by_dpi.items():
            for suffix in ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']:
                key = f'res/mipmap-{dpi}-v4/{suffix}'
                if key in base_namelist:
                    overrides[key] = icon_bytes

        # 5. Web Assets in assets/public/
        html_src = os.path.join(BASE_DIR, 'buyer.html' if is_buyer else 'showroom.html')
        with open(html_src, 'rb') as f:
            overrides['assets/public/index.html'] = f.read()

        manifest_file = 'manifest_buyer.json' if is_buyer else 'manifest_showroom.json'
        with open(os.path.join(BASE_DIR, manifest_file), 'rb') as f:
            manifest_content = f.read()
            overrides['assets/public/manifest.json'] = manifest_content
            overrides[f'assets/public/{manifest_file}'] = manifest_content

        # Include all files from static/
        static_dir = os.path.join(BASE_DIR, 'static')
        for root, dirs, files in os.walk(static_dir):
            for file in files:
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, BASE_DIR).replace('\\', '/')
                with open(full_path, 'rb') as f:
                    overrides[f'assets/public/{rel_path}'] = f.read()

        # Build initial unsigned APK zip
        temp_unsigned = target_apk_path + '.unsigned'
        temp_aligned = target_apk_path + '.aligned'
        
        with zipfile.ZipFile(temp_unsigned, 'w') as out_z:
            all_entries = {}
            for item in base_z.infolist():
                name = item.filename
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

    # Step 1: Sign with jarsigner (Scheme v1)
    print("Signing APK with jarsigner (Scheme v1)...")
    sign_cmd = [
        JDK_JARSIGNER,
        "-keystore", KEYSTORE,
        "-storepass", "password123",
        "-keypass", "password123",
        "-sigalg", "SHA256withRSA",
        "-digestalg", "SHA-256",
        temp_unsigned,
        "carzoo"
    ]
    res = subprocess.run(sign_cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print("Signing failed:", res.stderr)
        raise RuntimeError(f"jarsigner failed: {res.stderr}")

    # Step 2: Zipalign to align resources.arsc on 4-byte boundary
    print("Running zipalign (4-byte alignment)...")
    zipalign_apk(temp_unsigned, temp_aligned, alignment=4)

    # Verify v1 signature on aligned file
    verify_cmd = [JDK_JARSIGNER, "-verify", temp_aligned]
    v_res = subprocess.run(verify_cmd, capture_output=True, text=True)
    if "jar verified." not in v_res.stdout:
        print("Verification warning:", v_res.stdout)
    else:
        print("Scheme v1 (JAR signature) verified OK on aligned APK!")

    # Step 3: Apply APK Signature Scheme v2 block
    print("Applying APK Signature Scheme v2 block...")
    sign_apk_v2(temp_aligned, target_apk_path, KEY_P12, "password123")

    # Clean up temp files
    if os.path.exists(temp_unsigned):
        os.remove(temp_unsigned)
    if os.path.exists(temp_aligned):
        os.remove(temp_aligned)

    print(f"SUCCESS: Created Dual-Signed (v1 + v2), 4-byte Aligned APK: {target_apk_path} ({os.path.getsize(target_apk_path):,} bytes)")


if __name__ == '__main__':
    buyer_apk = os.path.join(BASE_DIR, 'CarZoo_Buyer.apk')
    showroom_apk = os.path.join(BASE_DIR, 'CarZoo_Showroom.apk')

    package_apk(buyer_apk, app_type='buyer')
    package_apk(showroom_apk, app_type='showroom')

    print("\n=======================================================")
    print(" BOTH APKS SUCCESSFULLY GENERATED, ALIGNED & DUAL-SIGNED!")
    print(f" [1] {buyer_apk}")
    print(f" [2] {showroom_apk}")
    print("=======================================================")
