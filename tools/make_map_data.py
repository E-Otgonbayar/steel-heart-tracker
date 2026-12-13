"""Exact map spots for journal creatures and Void Masses, on the game's own pause map.

usage: py -I tools/make_map_data.py <map_rooms.json> <journal_pos.json> <journal_scenes.json> <known_rooms.json> [pindrop markers.json]
  map_rooms.json    {Room: {cx, cy, w, h}} each room's rectangle on the pause map (Game_Map_Hornet in maps_assets_all,
                    sprite sizes from the hornet_map sprite atlas; centre = zone localPosition + room localPosition)
  journal_pos.json  {scene: {size: [tilemap w, h], refs: {record: [[x, y, objectName], ...]}}} world positions of
                    the objects in each room that reference a journal record
The game puts a point on its map the same way (GameMap.GetMapPosition):
  map = room centre - room size / 2 + position / tilemap size * room size
  markers.json      optional PinDrop marker list; journal pins are `ss-journal-<record name as a slug>` (203 of 265)
Writes tools/map-rooms.json and adds `spots` (and `pd`, the PinDrop pin) to tools/journal-data.json, `spot` to tools/voidmass-data.json.
"""
import sys, json, re, math, collections, importlib.util
rooms_raw, pos, scan, known = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:5])
spec = importlib.util.spec_from_file_location('places', 'tools/make_journal_places.py')

# rooms the game shows as another room on its map, at the same position (boss versions and the like)
VARIANT = {'bone_east_10_room': 'bone_east_10', 'belltown_room_spare': 'belltown', 'hang_06_bank': 'hang_06', 'shellwood_11b_memory': 'shellwood_11b'}
def base(sc):
    return VARIANT.get(sc) or re.sub(r'_(boss|mapper|festival)(_.*)?$', '', sc)
rooms = {k.lower(): v for k, v in rooms_raw.items()}
def size_of(sc):
    for k in (sc, base(sc)):
        if k in pos and pos[k]['size']: return pos[k]['size']
    return None
def sc_name(sc):   # the game's spelling of a room name, for display
    hit = next((n for n in rooms_raw if n.lower() == sc), None)
    return hit or '_'.join(p[:1].upper() + p[1:] for p in sc.split('_'))
def to_map(sc, x, y):
    r = rooms.get(sc) or rooms.get(base(sc)); s = size_of(sc)
    if not r or not s or not s[0] or not s[1]: return None
    return (round(r['cx'] - r['w'] / 2 + x / s[0] * r['w'], 3), round(r['cy'] - r['h'] / 2 + y / s[1] * r['h'], 3))

# region of every map room, for labels (same resolver as the journal places)
src = open('tools/make_journal_places.py', encoding='utf-8').read()
ns = {}
exec(src[src.index('ALIAS = '):src.index('per = collections')].replace('known = {k: ALIAS', 'known = {k: ALIAS'), {'json': json, 're': re, 'collections': collections, 'scan': scan, 'known': dict(known), '__builtins__': __builtins__}, ns)
region = ns['region']
out_rooms, zone_names = {}, []
for name, r in rooms_raw.items():
    k = name.lower(); kb = base(re.sub(r'(_\d|_(left|right|top|bottom|mid|shaft|top_right|top_left)\w*)$', '', k))
    try: reg = region(k if k in scan else kb if kb in scan else k)
    except Exception: reg = None
    if reg and reg not in zone_names: zone_names.append(reg)
    out_rooms[name] = [round(r['cx'], 3), round(r['cy'], 3), round(r['w'], 3), round(r['h'], 3), zone_names.index(reg) if reg else -1]
labels = []
for i, z in enumerate(zone_names):
    pts = [(v[0], v[1]) for v in out_rooms.values() if v[4] == i]
    labels.append([z, round(sum(p[0] for p in pts) / len(pts), 2), round(sum(p[1] for p in pts) / len(pts), 2)])
json.dump({'rooms': out_rooms, 'regions': labels}, open('tools/map-rooms.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# Rooms that are not on the game's map at all (arenas, side rooms): PinDrop pins them at the entrance. PinDrop's
# coordinates are this map's, shifted: fit that from its journal pins, then use its pins in those rooms as an approximate spot.
markers = json.load(open(sys.argv[5], encoding='utf-8')) if len(sys.argv) > 5 else []
def lsq(xs, ys):
    n = len(xs); mx = sum(xs) / n; my = sum(ys) / n
    a = sum((u - mx) * (v - my) for u, v in zip(xs, ys)) / sum((u - mx) ** 2 for u in xs)
    return a, my - a * mx
pairs = []
slug = lambda k: 'ss-journal-' + re.sub(r'[^a-z0-9]+', '-', k.lower()).strip('-')
recs_all = {r for v in pos.values() for r in v['refs']}
by_slug = {slug(r): r for r in recs_all}
for x in markers:
    rec = by_slug.get(x['id']) if x.get('cat') == 'journal' else None
    if not rec or x['scene'] not in pos: continue
    for hx, hy, *_ in pos[x['scene']]['refs'].get(rec, []):
        m = to_map(x['scene'], hx, hy)
        if m: pairs.append((m[0], m[1], x['x'], x['z']))
entrance = {}
if len(pairs) > 20:
    ax, bx = lsq([p[0] for p in pairs], [p[2] for p in pairs]); az, bz = lsq([p[1] for p in pairs], [p[3] for p in pairs])
    print('PinDrop = map * (%.4f, %.4f) + (%.3f, %.3f) from %d pairs' % (ax, az, bx, bz, len(pairs)))
    groups = collections.defaultdict(list)
    for x in markers:
        sc = x.get('scene', '')
        if sc and sc not in rooms and base(sc) not in rooms: groups[sc].append(((x['x'] - bx) / ax, (x['z'] - bz) / az))
    for sc, L in groups.items():
        entrance[sc] = (round(sum(p[0] for p in L) / len(L), 3), round(sum(p[1] for p in L) / len(L), 3))
    entrance.setdefault('memory_coral_tower', entrance.get('coral_tower_01'))
def spots_for(rec, cap=40):
    pts = []
    for sc, v in sorted(pos.items()):
        for x, y, *_ in v['refs'].get(rec, []):
            m = to_map(sc, x, y)
            if not m and entrance.get(sc):
                if any(p[0] == sc_name(sc) for p in pts): continue
                pts.append([sc_name(sc), entrance[sc][0], entrance[sc][1], 1]); continue
            if not m: continue
            if any(abs(m[0] - p[1]) < 0.12 and abs(m[1] - p[2]) < 0.12 for p in pts): continue
            pts.append([sc_name(sc if sc in rooms else base(sc)), m[0], m[1]])
    return pts[:cap], len(pts)
J = 'tools/journal-data.json'
journal = json.load(open(J, encoding='utf-8'))
COPY = {'Tormented Trobbio': 'Trobbio'}
nospots = []
pd_ids = {x['id'] for x in json.load(open(sys.argv[5], encoding='utf-8')) if x.get('cat') == 'journal'} if len(sys.argv) > 5 else set()
for e in journal:
    sl = 'ss-journal-' + re.sub(r'[^a-z0-9]+', '-', e['key'].lower()).strip('-')
    if sl in pd_ids: e['pd'] = sl
    elif pd_ids: e.pop('pd', None)
    sp, n = spots_for(COPY.get(e['key'], e['key']))
    e['spots'] = sp
    if n > len(sp): e['spotsMore'] = n - len(sp)
    else: e.pop('spotsMore', None)
    if not sp: nospots.append(e['name'])
json.dump(journal, open(J, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)

V = 'tools/voidmass-data.json'
voids = json.load(open(V, encoding='utf-8'))
for sc in {v['scene'] for v in voids}:
    pts = [(x, y, nm) for x, y, nm, *_ in pos.get(sc, {}).get('refs', {}).get('Black Thread Core', []) if nm.startswith('Black_Thread_Core') or nm.startswith('dust_11')]
    for v in voids:
        if v['scene'] != sc: continue
        hit = [p for p in pts if p[2] == v['id']] or [p for p in pts if p[2].startswith('Black_Thread_Core')][:1]
        m = to_map(sc, hit[0][0], hit[0][1]) if hit else None
        if m: v['spot'] = list(m)
        if sc in rooms: v['room'] = sc_name(sc)   # the map's spelling (Ant_04_left)
        else: v.pop('spot', None)
json.dump(voids, open(V, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('rooms', len(out_rooms), 'regions', len(labels), 'journal without spots', len(nospots), nospots[:30])
print('voids without spot', [v['room'] + ' ' + v['id'] for v in voids if 'spot' not in v])

# Bosses: each boss's PinDrop pin (the tracker's Map link) as a map spot, for bosses whose fight room has no exact
# journal spot in its region; the page prefers the journal spot. The Blueblood raid uses its own room.
boss_pins = {}
if len(pairs) > 20:
    mk = {x['id']: x for x in markers}
    for k, url in json.load(open('tools/links-map.json', encoding='utf-8')).items():
        if not k.startswith('bosses:') or 'marker=' not in str(url): continue
        m = mk.get(url.split('marker=')[-1])
        if not m: continue
        sc = m['scene']
        boss_pins[k[len('bosses:'):]] = [sc_name(sc if sc in rooms else base(sc)), round((m['x'] - bx) / ax, 3), round((m['z'] - bz) / az, 3)] + ([1] if any(f[0] == 'Position' and 'entrance' in f[1] for f in m.get('f', [])) else [])   # a variant room keeps exact local positions
    raid = [r for v in pos.get('bay_01_boss', {}).get('refs', {}).values() for r in v]
    if raid:
        mm = to_map('bay_01_boss', sum(r[0] for r in raid) / len(raid), sum(r[1] for r in raid) / len(raid))
        if mm: boss_pins['Blueblood raid'] = [sc_name('bay_01'), mm[0], mm[1]]
mr = json.load(open('tools/map-rooms.json', encoding='utf-8'))
mr['bossPins'] = boss_pins
json.dump(mr, open('tools/map-rooms.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('boss pins', len(boss_pins))
