"""Draw the app icon (steel tile, brass completion ring, crimson heart-diamond) with no libraries,
and write every size the site and installers use into docs/icons/.
usage: py tools/make_icon.py"""
import math, os, struct, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'icons')

BG_TOP, BG_BOT = (40, 50, 66), (13, 16, 22)
TRACK = (46, 56, 74)
BRASS_A, BRASS_B = (240, 206, 122), (190, 146, 58)
RED_A, RED_B = (240, 104, 122), (170, 36, 58)


def lerp(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(len(a)))
def cov(d): return max(0.0, min(1.0, 0.5 - d))            # signed distance -> pixel coverage
def over(dst, src, a):
    out_a = a + dst[3] * (1 - a)
    if out_a <= 0: return (0, 0, 0, 0)
    return tuple((src[i] * a + dst[i] * dst[3] * (1 - a)) / out_a for i in range(3)) + (out_a,)


def render(n, full_bleed=False):
    """Return PNG bytes of an n x n icon. full_bleed fills the square (for maskable / Apple touch icons)."""
    s = n / 1024
    c = n / 2
    half, rad = 412 * s, 186 * s                 # macOS-style tile: 824/1024, rounded
    ring_r, ring_w = 262 * s, 58 * s
    a0, alen = -math.pi / 2, math.radians(300)  # arc from 12 o'clock, clockwise
    diam = 150 * s
    caps = [(ring_r * math.cos(a), ring_r * math.sin(a)) for a in (a0, a0 + alen)]
    rows = []
    for py in range(n):
        row = bytearray([0])
        y = py + 0.5 - c
        for px in range(n):
            x = px + 0.5 - c
            if full_bleed:
                a = 1.0
                t = (y + c) / n
            else:
                qx, qy = abs(x) - half + rad, abs(y) - half + rad
                a = cov(math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - rad)
                t = (y + half) / (2 * half)
            if a <= 0:
                row += b'\0\0\0\0'; continue
            col = lerp(BG_TOP, BG_BOT, min(1, max(0, t))) + (a,)
            r = math.hypot(x, y)
            d_track = abs(r - ring_r) - ring_w / 2
            if d_track < 1:
                col = over(col, TRACK, cov(d_track))
            if d_track < ring_w:
                ang = (math.atan2(y, x) - a0) % (2 * math.pi)
                d_arc = d_track if ang <= alen else min(math.hypot(x - cx, y - cy) - ring_w / 2 for cx, cy in caps)
                if d_arc < 1:
                    col = over(col, lerp(BRASS_A, BRASS_B, (y + ring_r) / (2 * ring_r)), cov(d_arc))
            d_dia = (abs(x) + abs(y) - diam) / math.sqrt(2)
            if d_dia < 1:
                col = over(col, lerp(RED_A, RED_B, (y + diam) / (2 * diam)), cov(d_dia))
            row += bytes(int(round(max(0, min(255, v)))) for v in col[:3]) + bytes([int(round(col[3] * 255))])
        rows.append(bytes(row))

    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 6, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(b''.join(rows), 9)) + chunk(b'IEND', b''))


def ico(pngs):
    """Pack PNG images (size -> bytes) into a Windows .ico."""
    sizes = sorted(pngs)
    head = struct.pack('<HHH', 0, 1, len(sizes))
    offset = 6 + 16 * len(sizes)
    entries, blobs = b'', b''
    for sz in sizes:
        data = pngs[sz]
        entries += struct.pack('<BBBBHHII', sz % 256, sz % 256, 0, 0, 1, 32, len(data), offset)
        blobs += data
        offset += len(data)
    return head + entries + blobs


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    files = {
        'icon-1024.png': render(1024),
        'icon-512.png': render(512),
        'icon-192.png': render(192),
        'icon-maskable-512.png': render(512, True),
        'apple-touch-icon.png': render(180, True),
        'favicon-32.png': render(32),
    }
    files['app.ico'] = ico({16: render(16), 32: files['favicon-32.png'], 48: render(48), 256: render(256)})
    for name, data in files.items():
        open(os.path.join(OUT, name), 'wb').write(data)
        print(f'{name}: {len(data) // 1024} KB')
