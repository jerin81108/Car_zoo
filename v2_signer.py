import struct
import hashlib
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization import pkcs12, Encoding, PublicFormat

CHUNK_SIZE = 1048576  # 1 MiB
APK_SIG_BLOCK_MAGIC = b"APK Sig Block 42"
APK_SIGNATURE_SCHEME_V2_BLOCK_ID = 0x7109871a
SIGNATURE_ALGORITHM_RSA_PKCS1_V1_5_WITH_SHA256 = 0x0101

def lp32(data: bytes) -> bytes:
    """Length-prefixed with 32-bit little-endian integer."""
    return struct.pack('<I', len(data)) + data

def find_eocd(apk_bytes: bytes) -> int:
    """Find End of Central Directory offset in APK."""
    # EOCD is at least 22 bytes long at the end of the file
    for i in range(len(apk_bytes) - 22, max(-1, len(apk_bytes) - 65557), -1):
        if apk_bytes[i:i+4] == b'\x50\x4b\x05\x06':
            comment_len = struct.unpack_from('<H', apk_bytes, i + 20)[0]
            if i + 22 + comment_len == len(apk_bytes):
                return i
    raise ValueError("End of Central Directory (EOCD) not found")

def sign_apk_v2(input_apk_path: str, output_apk_path: str, p12_path: str, p12_password: str = "password123"):
    """
    Applies APK Signature Scheme v2 to a v1 JAR-signed APK.
    Resulting APK is dual-signed (v1 + v2) and compatible with all Android versions.
    """
    with open(p12_path, 'rb') as f:
        private_key, certificate, _ = pkcs12.load_key_and_certificates(f.read(), p12_password.encode('utf-8'))
        
    cert_der = certificate.public_bytes(Encoding.DER)
    pubkey_der = private_key.public_key().public_bytes(Encoding.DER, PublicFormat.SubjectPublicKeyInfo)

    with open(input_apk_path, 'rb') as f:
        apk_bytes = f.read()

    eocd_offset = find_eocd(apk_bytes)
    cd_size = struct.unpack_from('<I', apk_bytes, eocd_offset + 12)[0]
    cd_offset = struct.unpack_from('<I', apk_bytes, eocd_offset + 16)[0]

    # Check if an APK Signing Block already exists before CD
    if cd_offset >= 16 and apk_bytes[cd_offset - 16 : cd_offset] == APK_SIG_BLOCK_MAGIC:
        block_size = struct.unpack_from('<Q', apk_bytes, cd_offset - 24)[0]
        # Remove existing APK signing block
        sig_block_start = cd_offset - 8 - block_size
        apk_bytes = apk_bytes[:sig_block_start] + apk_bytes[cd_offset:]
        eocd_offset -= (cd_offset - sig_block_start)
        cd_offset = sig_block_start
        # Update EOCD
        eocd = bytearray(apk_bytes[eocd_offset:])
        struct.pack_into('<I', eocd, 16, cd_offset)
        apk_bytes = apk_bytes[:eocd_offset] + bytes(eocd)

    # 1. Compute chunked content digest for v2
    # Section 1: 0 to cd_offset
    sec1 = apk_bytes[:cd_offset]
    # Section 2: cd_offset to eocd_offset (Central Directory)
    sec2 = apk_bytes[cd_offset:eocd_offset]
    # Section 3: EOCD with cd_offset pointing to where CD will be AFTER inserting signing block
    # Note: Android v2 spec states:
    # "Before computing the digest of the EOCD, its Central Directory offset field
    # must be updated to the offset of the APK Signing Block (which is cd_offset)."
    eocd = bytearray(apk_bytes[eocd_offset:])
    struct.pack_into('<I', eocd, 16, cd_offset)

    sections = [sec1, sec2, bytes(eocd)]
    chunk_digests = []
    for sec in sections:
        for i in range(0, len(sec), CHUNK_SIZE):
            chunk = sec[i:i+CHUNK_SIZE]
            h = hashlib.sha256(b'\xa5' + struct.pack('<I', len(chunk)) + chunk).digest()
            chunk_digests.append(h)

    all_chunks = b''.join(chunk_digests)
    root_digest = hashlib.sha256(b'\x5a' + struct.pack('<I', len(chunk_digests)) + all_chunks).digest()

    # 2. Build signed data
    # digests sequence
    digest_entry = struct.pack('<I', SIGNATURE_ALGORITHM_RSA_PKCS1_V1_5_WITH_SHA256) + lp32(root_digest)
    digests = lp32(lp32(digest_entry))
    certs = lp32(lp32(cert_der))
    addl_attr = struct.pack('<I', 0)

    signed_data_payload = digests + certs + addl_attr
    signed_data = lp32(signed_data_payload)

    # 3. Sign the signed_data payload
    sig_bytes = private_key.sign(signed_data, padding.PKCS1v15(), hashes.SHA256())
    sig_entry = struct.pack('<I', SIGNATURE_ALGORITHM_RSA_PKCS1_V1_5_WITH_SHA256) + lp32(sig_bytes)
    signatures = lp32(lp32(sig_entry))
    pubkey = lp32(pubkey_der)

    signer = lp32(signed_data + signatures + pubkey)
    signers = lp32(signer)

    # 4. Build APK Signing Block
    # Pair: length (uint64) + ID (uint32) + value
    v2_pair = struct.pack('<Q', 4 + len(signers)) + struct.pack('<I', APK_SIGNATURE_SCHEME_V2_BLOCK_ID) + signers

    # The APK Signing Block layout:
    # size_of_block (uint64)
    # ID-value pairs (v2_pair + padding if needed)
    # size_of_block (uint64, same value)
    # magic: "APK Sig Block 42" (16 bytes)
    #
    # Android recommends 4096-byte alignment of the block or standard padding.
    # Total block size = 8 (header size) + len(pairs) + 8 (footer size) + 16 (magic)
    pairs_data = v2_pair
    # We can pad to 4096 bytes or 8-byte boundary
    pad_needed = (8 - (len(pairs_data) % 8)) % 8
    if pad_needed > 0:
        # Pad with padding ID-value pair: ID = 0x42726577 (padding ID)
        if pad_needed < 12:
            pad_needed += 8
        pad_payload_len = pad_needed - 12
        pad_pair = struct.pack('<Q', 4 + pad_payload_len) + struct.pack('<I', 0x42726577) + (b'\x00' * pad_payload_len)
        pairs_data += pad_pair

    block_size = len(pairs_data) + 8 + 16  # size excludes first 8-byte uint64
    block_header = struct.pack('<Q', block_size)
    block_footer = struct.pack('<Q', block_size) + APK_SIG_BLOCK_MAGIC
    apk_signing_block = block_header + pairs_data + block_footer

    # 5. Assemble final APK
    new_cd_offset = cd_offset + len(apk_signing_block)
    final_eocd = bytearray(apk_bytes[eocd_offset:])
    struct.pack_into('<I', final_eocd, 16, new_cd_offset)

    final_apk = sec1 + apk_signing_block + sec2 + bytes(final_eocd)

    with open(output_apk_path, 'wb') as f:
        f.write(final_apk)

    print(f"Successfully signed with APK Signature Scheme v2: {output_apk_path}")
    print(f"  Signing block size: {len(apk_signing_block)} bytes")
    print(f"  Old CD offset: {cd_offset}, New CD offset: {new_cd_offset}")
    return True

if __name__ == '__main__':
    import sys
    if len(sys.argv) > 2:
        sign_apk_v2(sys.argv[1], sys.argv[2], "E:/Spical_Cars/carzoo_key.p12")
