#!/usr/bin/env python3
"""Generate src-tauri/icons/icon.png (512x512) using only the stdlib.

The icon is generated at build time so the repository stays text-only.
It is a plain solid indigo square, which is all the Windows bundler
needs. If you have your own icon, replace this file with it.
"""
import os
import struct
import zlib

SIZE = 512
# Midnight indigo, matching the channel thumbnail style.
R, G, B = 0x1B, 0x1B, 0x3A


def chunk(kind, data):
    out = struct.pack(">I", len(data)) + kind + data
    out += struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
    return out


def main():
    row = b"\x00" + bytes([R, G, B]) * SIZE
    raw = row * SIZE
    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw))
    png += chunk(b"IEND", b"")
    here = os.path.dirname(os.path.abspath(__file__))
    out_path = os.path.join(here, "..", "src-tauri", "icons", "icon.png")
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(png)
    print("Wrote", out_path, len(png), "bytes")


if __name__ == "__main__":
    main()
