"""Draws the app icon: three temperature range lines on cream. Run from the repo root."""
import struct
import zlib

PAPER, INK = (255, 255, 248), (17, 17, 17)
# Each bar as left, right, center height, in fractions of the icon.
BARS = [(0.42, 0.78, 0.32), (0.32, 0.70, 0.50), (0.22, 0.58, 0.68)]
THICKNESS = 0.07


def draw(size):
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            px, py = (x + 0.5) / size, (y + 0.5) / size
            ink = any(l <= px <= r and abs(py - c) <= THICKNESS / 2 for l, r, c in BARS)
            row += bytes(INK if ink else PAPER)
        rows.append(bytes(row))
    return b"".join(rows)


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


for size in (180, 192, 512):
    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    with open(f"icons/icon-{size}.png", "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
                + chunk(b"IDAT", zlib.compress(draw(size), 9)) + chunk(b"IEND", b""))
