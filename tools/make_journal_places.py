"""Adds pictures and places to tools/journal-data.json.

usage: py -I tools/make_journal_places.py <journal_scenes.json> <wiki_hj.json> <known_rooms.json>
  journal_scenes.json  {scene: {zone, records:[journal record names]}} from scanning the game's scene bundles for
                       references to each EnemyJournalRecord (a creature placed in a room, or a fight that records it)
  wiki_hj.json         [[title, "9/92/HJ_Mossgrub.png"], ...] the wiki's journal pictures, in the same order as the game
  known_rooms.json     {room: region} rooms the tracker already places (items, fishing, reelbugs)
"""
import sys, json, re, collections
scan, wiki, known = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:4])
J = 'tools/journal-data.json'
journal = json.load(open(J, encoding='utf-8'))
for p in ('tools/fishing-spots.json', 'tools/reelbugs-data.json'):
    def walk(o):
        if isinstance(o, dict):
            a = o.get('area')
            for v in o.values():
                for r in (v if isinstance(v, list) else [v]):
                    if isinstance(a, str) and isinstance(r, str) and re.fullmatch(r'(?i)[a-z]+_[a-z0-9_]+', r): known.setdefault(r.lower(), a)
                walk(v)
        elif isinstance(o, list): [walk(v) for v in o]
    walk(json.load(open(p, encoding='utf-8')))
ALIAS = {"Scourer's Fort": 'Scourer’s Fort', "Sinner's Road": 'Sinner’s Road', 'Salty Shell': 'Gamorga', 'The Pillars': 'Gamorga',
         'Open sea': 'Pharloom Bay', "Reelers' Raft": 'Pharloom Bay', 'Pale Lake': 'Putrified Ducts', 'Aqueduct': 'Putrified Ducts'}
known = {k: ALIAS.get(v, v) for k, v in known.items()}
known.update({'shadow_05': 'Bilewater'})
PREFIX = [('bay_cave', 'Drowned Depths'), ('bay_fort', 'Scourer’s Fort'), ('bay_mansion', 'Saltbreak Manor'), ('bay_treasure', 'Hatchery Rock'),
          ('bay_island_clam', 'Clambite Cove'), ('bay_island_twins', 'Twin Isles'), ('bay_island_test', 'Sharpshoal Reef'),
          ('bay_island', 'Gamorga'), ('bay_armada', 'Gamorga'), ('bay_', 'Pharloom Bay'), ('shadow_', 'Bilewater'),
          ('aqueduct_', 'Putrified Ducts'), ('clover_', 'Verdania'), ('arborium_', 'Memorium'), ('cog_', 'Cogwork Core'),
          ('tut_', 'Moss Grotto'), ('aspid_', 'Moss Grotto'), ('bonetown', 'Bone Bottom'), ('bonegrave', 'Bonegrave'),
          ('library_', 'Whispering Vaults'), ('hang_', 'High Halls'), ('ward_', 'Whiteward'), ('slab_', 'The Slab'), ('peak_', 'Mount Fay'),
          ('crawl_', 'Wormways'), ('wisp_', 'Wisp Thicket'), ('abyss_', 'The Abyss'), ('under_', 'Underworks'), ('dock_', 'Deep Docks'),
          ('greymoor_', 'Greymoor'), ('halfway', 'Greymoor'), ('belltown', 'Bellhart'), ('ant_', 'Hunter’s March'), ('weave_', 'Weavenest Atla'),
          ('dust_maze', 'Sinner’s Road'), ('dust_', 'Sinner’s Road'), ('cradle', 'The Cradle'), ('song_tower', 'The Cradle'),
          ('memory_coral_tower', 'Sands of Karak'), ('memory_red', 'Moss Grotto'), ('memory_ant', 'Hunter’s March'), ('shellwood_', 'Shellwood')]
ZONE = {2: 'The Marrow', 3: 'Greymoor', 4: 'Shellwood', 5: 'Sands of Karak', 6: 'Choral Chambers', 7: 'The Slab', 9: 'Sinner’s Road',
        10: 'Bellhart', 11: 'Hunter’s March', 12: 'Bone Bottom', 13: 'Moss Grotto', 14: 'Pharloom Bay', 15: 'Deep Docks', 16: 'Far Fields',
        17: 'Weavenest Atla', 18: 'Bonegrave', 19: 'Bone Bottom', 20: 'Whispering Vaults', 21: 'Verdania', 22: 'Underworks', 23: 'Cogwork Core',
        24: 'Mount Fay', 26: 'Whiteward', 27: 'High Halls', 28: 'Memorium', 29: 'The Cradle', 31: 'Greymoor', 32: 'Blasted Steps',
        34: 'Wormways', 35: 'Wisp Thicket', 36: 'Bilewater', 37: 'The Abyss', 38: 'Putrified Ducts', 41: 'Sands of Karak'}
def zone_of(k):
    z = scan[k]['zone']
    if z is None:
        b = re.sub(r'_(boss|mapper|festival).*$', '', k)
        while b not in scan and '_' in b: b = b.rsplit('_', 1)[0]
        z = scan.get(b, {}).get('zone')
    return z
def region(k):
    b = re.sub(r'_(boss|mapper|festival)(_.*)?$', '', k)
    for x in (k, b):
        if x in known: return known[x]
    for p, r in PREFIX:
        if k.startswith(p): return r
    return ZONE.get(zone_of(k))
per = collections.defaultdict(collections.Counter)
for k, v in scan.items():
    r = region(k)
    if not r or len(v['records']) > 40: continue
    for rec in v['records']: per[rec][r] += 1
byname = {e['name']: e['key'] for e in journal}
COPY = {'Tormented Trobbio': 'Trobbio', 'Lifeblood Fly': byname['Plasmid'], 'Blueblood Angel': byname['Plasmidas'], 'Gloomfly': byname['Gargant Gloom']}
FIXED = {'Shellwood Gnat': ['Shellwood'], 'Last Judge': ['Blasted Steps'], 'Garmond_Zaza': ['Whispering Vaults'], 'Garmond': ['Blasted Steps']}
assert len(wiki) == len(journal)
for e, (t, img) in zip(journal, wiki):
    e['img'] = img
    k = e['key']
    if k in FIXED: regs = FIXED[k]
    else:
        c = per.get(COPY.get(k, k)) or collections.Counter()
        # most rooms first; the Memorium keeps specimens from all over, so it loses ties to a creature's home region
        regs = [r for r, n in sorted(c.items(), key=lambda x: (-x[1], x[0] == 'Memorium'))]
    e['places'] = regs[:4]
    if len(regs) > 4: e['more'] = len(regs) - 4
    else: e.pop('more', None)
json.dump(journal, open(J, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('no place:', [e['name'] for e in journal if not e['places']])
print(collections.Counter(r for e in journal for r in e['places']).most_common())
