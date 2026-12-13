"""Write src/demo-save.json: a made-up mid-game Steel Soul save that the page shows
before you open your own. Only the fields the tracker reads are included.
usage: py tools/make_demo.py"""
import json, os

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

tools = ['Bone Necklace', 'Compass', 'Silk Spear', 'Straight Pin', 'Bell Bind', 'Mosscreep Tool 1', 'Thread Sphere',
         'Tri Pin', 'Flea Brew', 'Poison Pouch', 'Weighted Anklet', 'Rosary Magnet', 'Quickbind', 'Parry',
         'Dead Mans Purse', 'Fractured Mask', 'Curve Claws', 'Sting Shard', 'Harpoon', 'Multibind', 'Tack',
         'Brolly Spike', 'Scuttlebrace', 'Wallcling', 'Spool Extender', 'White Ring', 'Silk Charge', 'Lava Charm',
         'Dazzle Bind', 'Cogwork Saw', 'Linecaster', 'Treasure Tracker']
crests = ['Hunter', 'Reaper', 'Warrior', 'Wanderer', 'Toolmaster', 'Seafarer']
flags = ['hasNeedolin', 'hasDash', 'hasWalljump', 'hasHarpoonDash', 'hasChargeSlash', 'hasBrolly', 'act2Started',
         'PurchasedBonebottomHeartPiece', 'PurchasedBelltownSpoolSegment', 'PurchasedForgeToolKit',
         'PurchasedPilgrimsRestToolPouch',
         'defeatedMossMother', 'defeatedBellBeast', 'defeatedSplinterQueen', 'spinnerDefeated',
         'defeatedBoneFlyerGiant', 'defeatedSongGolem', 'defeatedLastJudge', 'defeatedPhantom',
         'defeatedCoralDrillers', 'defeatedCoralDrillerSolo', 'defeatedCogworkDancers', 'defeatedTrobbio',
         'wardBossDefeated', 'defeatedBoneFlyerGiantGolemScene', 'defeatedWispPyreEffigy',
         'visitedBayTown', 'bayIntroSequenceCompleted', 'defeatedKelpPirateCrew']   # Pharloom Bay (game 1.1)
deposited = ['Reelbug Sea Crab', 'Reelbug Urchin', 'Reelbug Sea Slug', 'Reelbug Hermit Basic', 'Reelbug Greyrag',
             'Reelbug Redleaf', 'Reelbug Moss', 'Reelbug Seahorse', 'Reelbug Jelly']
caught = ['Reelbug Kelp Jelly']
quests = ['Beastfly Hunt', 'Crow Feathers']
mask_rooms = ['Crawl_02', 'Dock_08', 'Bone_East_20', 'Shellwood_14', 'Weave_05b', 'Song_09', 'Library_05', 'Shadow_13']
spool_rooms = ['Bone_11b', 'Bone_East_13', 'Greymoor_02', 'Weave_11', 'Peak_01', 'Song_19_entrance', 'Under_10', 'Cog_07']

pd = {
    'version': '1.1.33339', 'permadeathMode': 1, 'playTime': 26.4 * 3600, 'CompletedEndings': 0,
    'maxHealthBase': 7, 'heartPieces': 2,          # 8 world + Pebb + Beastfly wish = 10 shards
    'silkMax': 13, 'silkSpoolParts': 1,            # 8 world + Frey = 9 fragments
    'silkRegenMax': 2, 'nailUpgrades': 2, 'ToolKitUpgrades': 2, 'ToolPouchUpgrades': 2,
    'CaravanTroupeLocation': 1,
    'Tools': {'savedData': [{'Name': n, 'Data': {'IsUnlocked': True, 'IsHidden': False}} for n in tools]},
    'ToolEquips': {'savedData': [{'Name': n, 'Data': {'IsUnlocked': True}} for n in crests]},
    'QuestCompletionData': {'savedData': [{'Name': n, 'Data': {'IsCompleted': True}} for n in quests]},
    'Collectables': {'savedData': [{'Name': n, 'Data': {'Amount': 1}} for n in caught]
                     + [{'Name': 'Rosary_Set_Small', 'Data': {'Amount': 2}}, {'Name': 'Rosary_Set_Frayed', 'Data': {'Amount': 1}}]},
    'geo': 640,                                    # rosaries carried, plus 150 in strings
    'ReelbugsDeposited': {'savedData': [{'Name': n, 'Data': {'IsDeposited': True}} for n in deposited]},
}
pd.update({f: True for f in flags})
pd['completionPercentage'] = (len(tools) + len(crests) - 1 + pd['nailUpgrades'] + pd['ToolKitUpgrades']
                              + pd['ToolPouchUpgrades'] + pd['silkRegenMax'] + 5
                              + pd['maxHealthBase'] - 5 + pd['silkMax'] - 9)
bools = [{'SceneName': r, 'ID': 'Heart Piece', 'Value': True} for r in mask_rooms] + \
        [{'SceneName': r, 'ID': 'Silk Spool', 'Value': True} for r in spool_rooms]
ints = [{'SceneName': 'Bone_12', 'ID': 'Pin Challenge', 'Value': 1}]   # Loddie's pouch
save = {'playerData': pd, 'sceneData': {'persistentBools': {'serializedList': bools},
                                         'persistentInts': {'serializedList': ints}}}
out = os.path.join(root, 'src', 'demo-save.json')
json.dump(save, open(out, 'w', encoding='utf-8'), indent=1)
print(out, 'completion', pd['completionPercentage'])
