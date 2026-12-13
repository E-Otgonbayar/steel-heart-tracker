"""Add place names (tools/fishing-spots.json) and bait tools to tools/reelbugs-data.json.
Each spot becomes [group, chance %, area, place]; spots no room uses are dropped.
usage: py tools/make_fishing_data.py"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = lambda n: os.path.join(ROOT, 'tools', n)

spots = {k: v for k, v in json.load(open(T('fishing-spots.json'), encoding='utf-8')).items() if not k.startswith('_')}
# Tools whose presence makes a species bite sooner (bait) or later (repel), from the game's reelbug data.
BAIT = {
    'Reelbug Blue Jelly': ['Deep Pearl'], 'Reelbug Blue Prawn': ['Deep Pearl'], 'Reelbug Blue Tock': ['Deep Pearl'],
    'Reelbug Deep Jelly': ['Deep Pearl'], 'Reelbug Deep Fly': ['Volt Filament'], 'Reelbug Deep Worm': ['Volt Filament'],
    'Reelbug Grand Iceflake': ['Memory Crystal'], 'Reelbug Iceflake': ['Memory Crystal'], 'Reelbug Iceshard': ['Memory Crystal'],
    'Reelbug Moss': ['Druid’s Eyes'], 'Reelbug Servitor': ['Weavelight'],
}
REPEL = {'Reelbug Muckbaby': ['Wreath of Purity']}

rb = json.load(open(T('reelbugs-data.json'), encoding='utf-8'))
unknown = set()
for x in rb:
    out = []
    for s in x['spots']:
        g, p = s[0], s[1]
        if g not in spots:
            unknown.add(g); continue
        out.append([g, p, spots[g]['area'], spots[g]['place']])
    x['spots'] = out
    x['bait'] = BAIT.get(x['item'], [])
    x['repel'] = REPEL.get(x['item'], [])
json.dump(rb, open(T('reelbugs-data.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(rb), 'reelbugs;', 'spot groups without a place name:', sorted(unknown) or 'none')
print('species without a named spot:', [x['name'] for x in rb if not x['spots']] or 'none')
sys.exit(1 if unknown else 0)
