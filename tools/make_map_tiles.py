"""Cut the rendered pause map (from the game's room sprites) into WebP tiles for the site.

usage: python tools/make_map_tiles.py <map_native.png>   (needs Pillow; the PNG + .json come from rendering the
       game's Game_Map_Hornet room sprites at 100 px per map unit, tinted with each room's SpriteRenderer colour)
writes docs/map/0.webp (whole map, 25 px/unit), docs/map/<level>/<col>_<row>.webp (512 px tiles at 50 and 100 px/unit)
and tools/map-art.json (bounds and which tiles exist).
"""
import sys, os, json, hashlib, math, shutil
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
src = sys.argv[1]
meta = json.load(open(src + '.json'))
im = Image.open(src).convert('RGBA')
out = os.path.join('docs', 'map')
if os.path.isdir(out): shutil.rmtree(out)
os.makedirs(out)
X0, Y0, X1, Y1 = meta['bounds']; S = meta['scale']
TILE = 512
def scaled(s):
    return im if s == S else im.resize((round(im.size[0] * s / S), round(im.size[1] * s / S)), Image.LANCZOS)
low = scaled(25)
low.save(os.path.join(out, '0.webp'), 'WEBP', quality=80, method=6)
levels = []
for lv, s in ((1, 50), (2, 100)):
    img = scaled(s); os.makedirs(os.path.join(out, str(lv)))
    cols, rows = math.ceil(img.size[0] / TILE), math.ceil(img.size[1] / TILE)
    have = []
    for r in range(rows):
        for c in range(cols):
            t = img.crop((c * TILE, r * TILE, min(img.size[0], (c + 1) * TILE), min(img.size[1], (r + 1) * TILE)))
            if t.getbbox() is None or t.split()[3].getextrema()[1] < 8: continue
            t.save(os.path.join(out, str(lv), f'{c}_{r}.webp'), 'WEBP', quality=82, method=6)
            have.append(f'{c}_{r}')
    levels.append({'s': s, 'cols': cols, 'rows': rows, 'w': img.size[0], 'h': img.size[1], 'have': have})
h = hashlib.sha256(open(src, 'rb').read()).hexdigest()[:8]
json.dump({'bounds': [round(v, 4) for v in (X0, Y0, X1, Y1)], 'tile': TILE, 'low': {'s': 25, 'w': low.size[0], 'h': low.size[1]}, 'levels': levels, 'v': h},
          open('tools/map-art.json', 'w'), separators=(',', ':'))
tot = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(out) for f in fs)
print('low', low.size, os.path.getsize(os.path.join(out, '0.webp')) // 1024, 'KB; tiles', [len(l['have']) for l in levels], 'total', tot // 1024, 'KB')
