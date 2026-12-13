"""Build the single-file tracker page from src/ into docs/ (the GitHub Pages site).
usage: py tools/build.py                -> docs/index.html, docs/sw.js, docs/manifest.webmanifest
       py tools/build.py --embed out.html  also writes a version without <html>/<head> and app install bits"""
import hashlib, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DOCS = os.path.join(ROOT, 'src'), os.path.join(ROOT, 'docs')
REPO = 'https://github.com/E-Otgonbayar/steel-heart-tracker'
read = lambda n: open(os.path.join(SRC, n), encoding='utf-8').read()

shell, css, engine, data, app = (read(n) for n in ('shell.html', 'ui.css', 'engine.js', 'data.js', 'app.js'))
links = read('links.js')
guides = read('guides.js')
# The 60 reelbugs, extracted from the game's own data (region, hint, lure, tier, fishing spots and odds).
reelbugs = 'const REELBUGS = ' + json.dumps(json.load(open(os.path.join(ROOT, 'tools', 'reelbugs-data.json'), encoding='utf-8')),
                                        ensure_ascii=False, separators=(',', ':')) + ';\n'
# Wishes (from the game's quest assets) and the 30 fleas (save flags), with descriptions written for this tracker.
for _n, _f in (('WISHES', 'wishes-data.json'), ('FLEAS', 'fleas-data.json'), ('JOURNAL', 'journal-data.json'), ('VOIDS', 'voidmass-data.json'), ('MAPROOMS', 'map-rooms.json')):
    reelbugs += f'const {_n} = ' + json.dumps(json.load(open(os.path.join(ROOT, 'tools', _f), encoding='utf-8')),
                                              ensure_ascii=False, separators=(',', ':')) + ';\n'
demo = json.loads(read('demo-save.json'))
# The pause map drawn from the game's room sprites (tools/make_map_tiles.py): tiles live on the site under map/.
SITE = 'https://e-otgonbayar.github.io/steel-heart-tracker/'
_art = os.path.join(ROOT, 'tools', 'map-art.json')
mapart = json.load(open(_art, encoding='utf-8')) if os.path.exists(_art) else None
def mapart_js(standalone):
    if not mapart: return ''
    a = dict(mapart)
    if standalone:   # the artifact and offline copy carry the low-detail map; sharper tiles come from the site when online
        import base64
        a['low'] = 'data:image/webp;base64,' + base64.b64encode(open(os.path.join(DOCS, 'map', '0.webp'), 'rb').read()).decode()
        a['base'] = SITE + 'map/'
    else:
        a['low'] = 'map/0.webp?v=' + a['v']; a['base'] = 'map/'
    return 'const MAPART = ' + json.dumps(a, separators=(',', ':')) + ';\n'


logo_svg = open(os.path.join(DOCS, 'icons', 'icon.svg'), encoding='utf-8').read().strip()
logo = logo_svg.replace('<svg ', '<svg class="logo" aria-hidden="true" focusable="false" ', 1)


def page(pwa):
    extra = ('const SAMPLE = ' + json.dumps(demo, separators=(',', ':')) + ';\n'
             'const SAMPLE_LABEL = "a made-up Steel Soul run";\n'
             f'const PWA = {"true" if pwa else "false"};\n' + mapart_js(not pwa))
    head = ('<link rel="icon" href="icons/favicon.ico" sizes="32x32">\n'
            '<link rel="icon" href="icons/icon.svg" type="image/svg+xml">\n'
            '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n'
            '<link rel="manifest" href="manifest.webmanifest">') if pwa else ''
    return (shell.replace('<!--HEAD-->', head)
                 .replace('<!--LOGO-->', logo)
                 .replace('<!--LINK-->', f'<a href="{REPO}">Source and install guide on GitHub</a>.')
                 .replace('/*CSS*/', css)
                 .replace('/*ENGINE*/', engine)
                 .replace('/*DATA*/', reelbugs + data + links + guides + extra)
                 .replace('/*APP*/', app))


# The site page: title, meta, icons, fonts and styles go in <head> (browsers ignore icon links in <body>).
full = page(True)
cut = full.index('<header class="band head">')
html = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
        'body{margin:0}[hidden]{display:none!important}img{max-width:100%}</style>\n'
        + full[:cut].strip() + '\n</head>\n<body>\n' + full[cut:] + '\n</body>\n</html>\n')
open(os.path.join(DOCS, 'index.html'), 'w', encoding='utf-8', newline='\n').write(html)

manifest = {
    'name': 'Steel Heart Tracker',
    'short_name': 'Steel Heart',
    'description': 'Everything you still need for 100% and the Steel Heart achievement in Hollow Knight: Silksong.',
    'id': './', 'start_url': './', 'scope': './',
    'display': 'standalone',
    'background_color': '#0E1116', 'theme_color': '#0E1116',
    'icons': [
        {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
        {'src': 'icons/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ],
    'file_handlers': [{'action': './', 'accept': {'application/octet-stream': ['.dat']}}],
}
open(os.path.join(DOCS, 'manifest.webmanifest'), 'w', encoding='utf-8', newline='\n').write(json.dumps(manifest, indent=2) + '\n')

version = hashlib.sha256(html.encode('utf-8')).hexdigest()[:10]
sw = f"""// Offline support for the installed app. Network first, so updates show up; cache when offline.
const CACHE = 'steel-heart-{version}';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon.ico', './icons/icon.svg'];
self.addEventListener('install', e => {{
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
}});
self.addEventListener('fetch', e => {{
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(res => {{
    if (res.ok) {{ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }}
    return res;
  }}).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
}});
"""
open(os.path.join(DOCS, 'sw.js'), 'w', encoding='utf-8', newline='\n').write(sw)
print(f'docs/index.html {len(html) // 1024} KB, cache {version}')

if '--embed' in sys.argv:
    out = sys.argv[sys.argv.index('--embed') + 1]
    open(out, 'w', encoding='utf-8', newline='\n').write(page(False))
    print('embed version ->', out)

# A complete document without the app-install bits (service worker, manifest), for the Claude artifact
# and the offline copy. The icon is inlined so it works from anywhere.
if '--artifact' in sys.argv:
    out = sys.argv[sys.argv.index('--artifact') + 1]
    body = page(False)
    cut = body.index('<header class="band head">')
    ico = 'data:image/svg+xml,' + logo_svg.replace('"', "'").replace('#', '%23').replace('<', '%3C').replace('>', '%3E').replace('\n', '')
    search = ('<meta name="claude:search" content="A Hollow Knight: Silksong completion tracker that reads your save file and '
              'checks off every mask shard, spool fragment, tool, crest, boss and Pharloom Bay item toward 107%, plus all 60 '
              'reelbugs for fishing, every wish, all 30 fleas and the Hunter’s Journal. Guides with map and wiki links, what to do next, a shopping list, and the Steel Heart achievement.">\n')
    head = body[:cut].strip().replace('</title>\n', '</title>\n' + search, 1)
    doc = ('<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
           '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
           f'<link rel="icon" href="{ico}">\n'
           '<style>body{margin:0}[hidden]{display:none!important}img{max-width:100%}</style>\n'
           + head + '\n</head>\n<body>\n' + body[cut:] + '\n</body>\n</html>\n')
    open(out, 'w', encoding='utf-8', newline='\n').write(doc)
    print('standalone version ->', out)
