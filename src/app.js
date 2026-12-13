/* ---------- what counts, read from the save ---------- */
function contextOf(save) {
  const pd = save.playerData || {};
  const map = k => Object.fromEntries(((pd[k] && pd[k].savedData) || []).map(e => [e.Name, e.Data || {}]));
  const bools = (((save.sceneData || {}).persistentBools || {}).serializedList) || [];
  const ints = (((save.sceneData || {}).persistentInts || {}).serializedList) || [];
  const tools = map('Tools'), crests = map('ToolEquips'), coll = map('Collectables'), quests = map('QuestCompletionData');
  const deposited = map('ReelbugsDeposited');   // Pharloom Bay: reelbugs handed in at the board
  const c = {
    pd,
    num: n => Number(pd[n]) || 0,
    flag: n => pd[n] === true,
    tool: names => names.some(n => tools[n] && tools[n].IsUnlocked && !tools[n].IsHidden),
    crest: n => !!(crests[n] && crests[n].IsUnlocked),
    quest: n => !!(quests[n] && (quests[n].IsCompleted || quests[n].WasEverCompleted)),
    questOn: n => !!(quests[n] && quests[n].IsAccepted),
    questsDone: Object.values(quests).filter(q => q.IsCompleted || q.WasEverCompleted).length,
    has: n => ((coll[n] && coll[n].Amount) || 0) > 0,
    amount: n => (coll[n] && coll[n].Amount) || 0,
    deposited: n => !!(deposited[n] && deposited[n].IsDeposited),
    // a persistent object in a room: true / false once the room was loaded with it, undefined before
    boolOf: (scene, id) => { const e = bools.find(b => String(b.SceneName).toLowerCase() === scene && b.ID === id); return e ? e.Value === true : undefined; },
    scene: (scene, id) => {
      const re = new RegExp('^' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '( \\(\\d+\\))?$');
      return bools.some(e => e.SceneName === scene && e.Value === true && re.test(e.ID));
    },
  };
  // A check is a small array: ['flag', name] | ['scene', room, id] | ['quest', name] | ['tool', [names]] | ['crest', name] | ['has', name]
  // | ['min', field, n] | ['nonzero', field] | ['reelbug', item] | ['any', check, check...]
  c.reelbugsDeposited = Object.values(deposited).filter(d => d.IsDeposited).length;
  c.check = chk => {
    if (!chk) return null;
    const [k, a, b] = chk;
    if (k === 'flag') return c.flag(a);
    if (k === 'scene') return c.scene(a, b);
    if (k === 'quest') return c.quest(a);
    if (k === 'tool') return c.tool(a);
    if (k === 'crest') return c.crest(a);
    if (k === 'has') return c.has(a);
    if (k === 'min') return c.num(a) >= b;
    if (k === 'nonzero') return c.num(a) !== 0;
    if (k === 'reelbug') return c.deposited(a);
    if (k === 'toolre') { const re = new RegExp(a, 'i'); return Object.keys(tools).some(n => re.test(n) && tools[n].IsUnlocked && !tools[n].IsHidden); }
    if (k === 'bit') return (c.num(a) & b) !== 0;
    if (k === 'sint') return ints.some(e => e.SceneName === a && e.ID === b && Number(e.Value) >= chk[3]);
    if (k === 'any') { const r = chk.slice(1).map(c.check); return r.includes(true) ? true : r.includes(null) ? null : false; }
    return null;
  };
  return c;
}

const CATS = [
  { id: 'masks', title: 'Mask Shards', unit: 'shards', max: 20, pctMax: 5,
    count: c => Math.max(0, c.num('maxHealthBase') - 5) * 4 + c.num('heartPieces'),
    pct: c => c.num('maxHealthBase') - 5,
    note: 'Four shards make one new mask. Only whole masks count, 1% each, so 20 shards = 5%.' },
  { id: 'spools', title: 'Spool Fragments', unit: 'fragments', max: 18, pctMax: 9,
    count: c => Math.max(0, c.num('silkMax') - 9) * 2 + c.num('silkSpoolParts'),
    pct: c => c.num('silkMax') - 9,
    note: 'Two fragments extend the silk spool by one. Each extension is 1%, so 18 fragments = 9%.' },
  { id: 'hearts', title: 'Silk Hearts', unit: 'hearts', max: 3, pctMax: 3,
    count: c => c.num('silkRegenMax'), pct: c => c.num('silkRegenMax'),
    note: 'Each Silk Heart is 1%.' },
  { id: 'needle', title: 'Needle Upgrades', unit: 'upgrades', max: 4, pctMax: 4,
    count: c => c.num('nailUpgrades'), pct: c => c.num('nailUpgrades') },
  { id: 'kits', title: 'Crafting Kits', unit: 'kits', max: 4, pctMax: 4,
    count: c => c.num('ToolKitUpgrades'), pct: c => c.num('ToolKitUpgrades') },
  { id: 'pouches', title: 'Tool Pouches', unit: 'pouches', max: 4, pctMax: 4,
    count: c => c.num('ToolPouchUpgrades'), pct: c => c.num('ToolPouchUpgrades') },
  { id: 'abilities', title: 'Abilities', unit: 'abilities', max: 6, pctMax: 6, fromItems: true },
  { id: 'crests', title: 'Crests', unit: 'crests', max: 6, pctMax: 6, fromItems: true,
    note: 'Hunter is your starting crest and does not count. The six others are 1% each.' },
  { id: 'relics', title: 'Sylphsong & Everbloom', unit: 'items', max: 2, pctMax: 2, fromItems: true },
  { id: 'tools', title: 'Tools & Silk Skills', unit: 'tools', max: 57, pctMax: 57, fromItems: true,
    note: 'Each tool and silk skill is 1%. Upgraded versions (Curvesickle, Claw Mirrors, Druid’s Eyes) replace the original and still count once.' },
  { id: 'bay', title: 'Pharloom Bay (expansion)', unit: 'items', max: 7, pctMax: 7, fromItems: true, dlc: true,
    note: 'The free Pharloom Bay expansion (game version 1.1) adds five tools and the Seafarer Crest plus its upgrade, 1% each. Completion now goes up to 107%; Steel Heart still needs 100%, so you can leave out any 7%.' },
  { id: 'reelbugs', title: 'Reelbugs', unit: 'handed in', max: 60, pctMax: 0, fromItems: true, helper: true, dlc: true,
    note: 'The 60 creatures you fish with the Linecaster. They don’t count toward completion, but handing them all in at the reelbug board earns the Reeler’s Memento (achievement Angler). Region, hint, lure and the odds at each fishing spot come from the game’s own data.' },
];
const MAX_PCT = CATS.reduce((s, k) => s + k.pctMax, 0);   // 107 with Pharloom Bay

// Stable key per item, used to look up its wiki and map links in LINKS (src/links.js).
function itemKey(cat, it) {
  if (it.id) return `${cat}:${it.id}`;
  if (it.room && it.source === 'world') return `${cat}:${it.room}`;
  if (cat === 'tools' || cat === 'bosses' || cat === 'endings' || !it.chk) return `${cat}:${it.name}`;
  return `${cat}:${it.chk[0]}:${[].concat(it.chk[1]).join('+')}`;
}
function withLinks(cat, it) {
  const key = itemKey(cat, it);
  const l = (typeof LINKS !== 'undefined' && LINKS[key]) || {};
  const g = (typeof GUIDES !== 'undefined' && GUIDES[key]) || null;
  return { ...it, key, cat, wiki: l.wiki || null, map: l.map || null, guide: g,
    area: it.area || (g && g.area) || '', how: it.how || (g && g.how) || '',
    note: it.note || (g && g.risk) || it.note };
}

// What each "needs" code in a guide means, and how to read it from the save.
const NEEDS = {
  needolin: { label: 'Needolin', chk: ['flag', 'hasNeedolin'] },
  swift_step: { label: 'Swift Step', chk: ['flag', 'hasDash'] },
  cling_grip: { label: 'Cling Grip', chk: ['flag', 'hasWalljump'] },
  drifters_cloak: { label: 'Drifter’s Cloak', chk: ['flag', 'hasBrolly'] },
  clawline: { label: 'Clawline', chk: ['flag', 'hasHarpoonDash'] },
  faydown_cloak: { label: 'Faydown Cloak', chk: ['flag', 'hasDoubleJump'] },
  silk_soar: { label: 'Silk Soar', chk: ['flag', 'hasSuperJump'] },
  act2: { label: 'Act 2', chk: ['any', ['flag', 'act2Started'], ['flag', 'act3_wokeUp'], ['flag', 'blackThreadWorld']] },
  act3: { label: 'Act 3', chk: ['any', ['flag', 'act3_wokeUp'], ['flag', 'blackThreadWorld']] },
  pharloom_bay: { label: 'Pharloom Bay reached', chk: ['any', ['flag', 'visitedBayTown'], ['flag', 'bayIntroSequenceCompleted']] },
  seaswimmer: { label: 'Seaswimmer', chk: ['flag', 'UnlockedBaySubmersible'] },
  linecaster: { label: 'Linecaster', chk: ['tool', ['Linecaster']] },
  lava_lure: { label: 'Lava Lure', chk: ['flag', 'hasLavaLure'] },
  lifeblood_lure: { label: 'Lifeblood Lure', chk: ['flag', 'HasLocketLure'] },
};
// Which item gives each ability, so "what to focus on" can point at it.
const NEED_SOURCE = {
  needolin: 'abilities:flag:hasNeedolin', swift_step: 'abilities:flag:hasDash', cling_grip: 'abilities:flag:hasWalljump',
  clawline: 'abilities:flag:hasHarpoonDash', silk_soar: 'abilities:flag:hasSuperJump', linecaster: 'bay:linecaster',
};
NEEDS.moss_mother = { label: 'Defeat Moss Mother', chk: ['flag', 'defeatedMossMother'] };
NEED_SOURCE.moss_mother = 'bosses:Moss Mother';
function withGate(c, it) {
  const g = it.guide;
  const needs = [...((g && g.needs) || []), ...(it.gateNeeds || [])];
  // A guide's act is a gate too, and nothing outside the starting area is reachable before Moss Mother.
  if (g && g.when === 'act3' && !needs.includes('act3')) needs.push('act3');
  if (g && g.when === 'act2' && !needs.includes('act2') && !needs.includes('act3')) needs.push('act2');
  if ((g || it.gateNeeds) && it.key !== 'bosses:Moss Mother') needs.push('moss_mother');
  // Every reelbug needs the Linecaster, and the game's data says which also need a lure.
  if (it.cat === 'reelbugs') {
    needs.push('linecaster');
    if (it.lure === 'Lava') needs.push('lava_lure');
    if (it.lure === 'Lifeblood') needs.push('lifeblood_lure');
  }
  const missing = [...new Set(needs)].filter(n => NEEDS[n] && c.check(NEEDS[n].chk) !== true);
  return { ...it, needs, missingNeeds: missing, ready: it.status !== true && missing.length === 0 };
}

function evaluate(save) {
  const c = contextOf(save);
  const cats = CATS.map(def => {
    const items = (DATA[def.id] || []).map(it => ({ ...withLinks(def.id, it), status: c.check(it.chk),
      caught: def.id === 'reelbugs' ? c.has(it.id) : undefined }));
    const doneItems = items.filter(i => i.status === true).length;
    const count = def.fromItems ? doneItems : def.count(c);
    const pct = def.helper ? 0 : def.fromItems ? doneItems : def.pct(c);
    const full = count >= def.max;
    if (full) items.forEach(i => { if (i.status !== true && !i.optional) i.status = true; });
    // sequential upgrades (needle): the first N are done
    if (def.id === 'needle') items.forEach((i, n) => { i.status = n < count; });
    return { ...def, items: items.map(i => withGate(c, i)), count, pct, full };
  });
  const total = cats.reduce((s, k) => s + k.pct, 0);
  const bosses = DATA.bosses.map(b => withGate(c, { ...withLinks('bosses', b), status: c.check(b.chk) }));
  const endingsBits = c.num('CompletedEndings');
  const route = (typeof ROUTE !== 'undefined' ? ROUTE : []).map(r => ({ ...r, status: c.check(r.done) === true }));
  // Fleas: one save flag each; requirements that name an ability become gates, the rest stay as text.
  const needKey = Object.fromEntries(Object.entries(NEEDS).map(([k, v]) => [v.label, k]));
  const fleas = (typeof FLEAS !== 'undefined' ? FLEAS : []).map(f => {
    const parts = (f.needs || '').split(/\s*,\s*/).filter(Boolean);
    return withGate(c, { key: 'fleas:' + f.flag, cat: 'fleas', name: f.name || 'Flea', named: !!f.name, area: f.area, how: f.where,
      req: parts.filter(x => !needKey[x]).join(', '), gateNeeds: parts.map(x => needKey[x]).filter(Boolean), status: c.flag(f.flag) });
  });
  // Wishes: done when the last step is completed (either version where there are two), taken when a step is accepted.
  // Hunter's Journal: the game's own list and order (Master Journal List) with this save's kill counts. An entry is
  // complete at its kill count; True Hunter needs every required one (requiredType 1, or 2 in Steel Soul), except
  // the always-unlocked tutorial entry, as in EnemyJournalManager.IsAllRequiredComplete.
  const kills = Object.fromEntries((((c.pd.EnemyJournalKillData || {}).list) || []).map(e => [e.Name, e.Record || {}]));
  const perm1 = c.num('permadeathMode') === 1;
  const journalList = (typeof JOURNAL !== 'undefined' ? JOURNAL : []).map((r, i) => {
    const k = kills[r.key] || {}, n = Number(k.Kills) || 0;
    const e = { key: 'journal:' + r.key, cat: 'journal', n: i + 1, name: r.name, need: r.kills, kills: n, status: n >= r.kills,
      recorded: n > 0 || !!r.always, required: (r.req === 1 || (r.req === 2 && perm1)) && !r.always, steelOnly: r.req === 2, never: r.req === 0, always: !!r.always,
      img: r.img || '', places: r.places || [], more: r.more || 0, area: (r.places || []).join(', '),
      spots: r.spots || [], spotsMore: r.spotsMore || 0, pd: r.pd || '' };
    return JOURNAL_SPECIAL[r.key] ? Object.assign(e, JOURNAL_SPECIAL[r.key](c, e)) : e;
  });
  const journal = journalList.filter(e => e.kills > 0).length;   // Hunter's Journal entries recorded (Bugs of Pharloom counts these)
  // Void Masses (Act 3): every one from the game's scenes; the save marks each room's mass once it was loaded, true when destroyed.
  const act3 = c.flag('blackThreadWorld') || c.flag('act3_wokeUp');
  const voids = (typeof VOIDS !== 'undefined' ? VOIDS : []).map(v => {
    const r = c.boolOf(v.scene, v.id);   // Styx's nest is marked before Act 3 too, so "seen" only counts once Act 3 began
    return withGate(c, { key: 'void:' + v.scene + ':' + v.id, cat: 'void', name: 'Void Mass', area: v.area, room: v.room, spot: v.spot || null, status: r === true,
      seen: r !== undefined && act3, act3, styx: !!v.styx, absent: !!v.styx && perm1, warn: 'It fights back: a real fight in Steel Soul.', gateNeeds: ['act3'] });
  });
  const wishes = (typeof WISHES !== 'undefined' ? WISHES : []).map(w => {
    const done = w.steps[w.steps.length - 1].some(k => c.quest(k));
    const taken = !done && w.steps.some(alt => alt.some(k => c.questOn(k)));
    const gate = [...(w.act === 3 ? ['act3'] : []), ...(w.dlc && w.name !== 'The Forgotten Sea' ? ['pharloom_bay'] : [])];
    return withGate(c, { ...w, key: 'wishes:' + w.name, cat: 'wishes', how: w.todo, status: done, taken, gateNeeds: gate,
      progress: (w.targets || []).map(t => ({ ...t, have: t.item === 'Journal Seen' ? journal : c.amount(t.item) })) });
  });
  // A wish that opens only after another one (Bellhart's Glory after Restoration of Bellhart) is not ready before it.
  const wishDone = Object.fromEntries(wishes.map(w => [w.name, w.status]));
  wishes.forEach(w => { w.afterMissing = (w.after || []).filter(n => !wishDone[n]); if (w.afterMissing.length) w.ready = false; });
  return {
    c, cats, total, bosses, endingsBits, route, fleas, wishes, journal: journalList, voids,
    stored: Number(c.pd.completionPercentage) || 0,
    perm: c.num('permadeathMode'),
    hours: c.num('playTime') / 3600,
    version: c.pd.version || '',
    profile: c.pd.profileID,
  };
}

/* ---------- page ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const state = {
  maps: new Set(), mapView: new Map(), mapBig: null, slots: [], active: -1, filter: 'missing', q: '', sample: true, timer: 0, open: new Set(),
  shut: new Set(),
  record: null, achPrev: {}, fresh: new Set() };
try { const f = localStorage.getItem('shk-filter'); if (f === 'all' || f === 'missing') state.filter = f; } catch (e) {}

function slotLabel(s) {
  const m = s.model;
  const mode = m.perm === 1 ? 'Steel Soul' : m.perm === 2 ? 'Steel Soul (shattered)' : 'Normal';
  return `${s.label} · ${mode} · ${Math.round(m.total)}%`;
}

/* ---------- achievements ---------- */
// Status of each achievement: "unlocked" (in the game's record, shared.dat), "earned" (done on this save),
// "locked", or "unknown" (the save alone can't tell and no shared.dat is open).
function evalAchievements(m, record) {
  const c = m.c, cat = id => m.cats.find(k => k.id === id);
  const tools = cat('tools').items, plain = tools.filter(i => i.type !== 'skill'), skills = tools.filter(i => i.type === 'skill');
  const n = arr => arr.filter(i => i.status === true).length;
  const shards = cat('masks').count, frags = cat('spools').count, crests = cat('crests').count, hearts = c.num('silkRegenMax');
  const fleas = Object.keys(c.pd).filter(k => k.startsWith('SavedFlea_') && c.pd[k] === true).length
    + (c.flag('CaravanLechSaved') ? 1 : 0) + (c.flag('MetTroupeHunterWild') ? 1 : 0) + (c.flag('tamedGiantFlea') ? 1 : 0);
  const tubes = Object.keys(c.pd).filter(k => /^Unlocked.*Tube$/.test(k) && c.pd[k] === true).length;
  const bits = m.endingsBits, finished = (bits & 11) !== 0, lace = (bits & 8) !== 0;
  const R = (done, prog) => ({ done, prog: prog || null });
  const F = f => R(c.flag(f)), Q = q => R(c.quest(q));
  const rules = {
    STEEL_SOUL_FULL: R(m.perm >= 1 && finished && m.total >= 100, `${Math.round(m.total)}% · ${m.perm >= 1 ? 'Steel Soul save' : 'not a Steel Soul save'}`),
    STEEL_SOUL: R(m.perm >= 1 && finished),
    COMPLETION: R(m.total >= 100 && finished, `${Math.round(m.total)}%`),
    SPEED_COMPLETION: R(m.total >= 100 && finished && m.hours < 30 ? true : null, `${m.hours.toFixed(1)} h played`),
    SPEEDRUN_1: R(finished && m.hours < 5 ? true : null, `${m.hours.toFixed(1)} h played`),
    FIRST_TOOL: R(n(plain) >= 1), ALL_TOOLS: R(n(plain) >= plain.length, `${n(plain)} / ${plain.length} tools`),
    FIRST_SILK_SKILL: R(n(skills) >= 1), ALL_SILK_SKILLS: R(n(skills) >= skills.length, `${n(skills)} / ${skills.length} silk skills`),
    FIRST_CREST: R(crests >= 1), ALL_CRESTS: R(crests >= 6, `${crests} / 6 crests`),
    FIRST_MASK: R(shards >= 4, `${Math.min(shards, 4)} / 4 shards`), ALL_MASKS: R(shards >= 20, `${shards} / 20 shards`),
    FIRST_SILK_SPOOL: R(frags >= 2, `${Math.min(frags, 2)} / 2 fragments`), ALL_SILK_SPOOLS: R(frags >= 18, `${frags} / 18 fragments`),
    ALL_SILK_HEARTS: R(hearts >= 3, `${hearts} / 3 hearts`),
    ALL_MAPS: R(null), BELLWAYS_FULL: R(null), BELLWAY_MELODY: R(null),
    TUBES_FULL: R(null, tubes ? `${tubes} stations opened` : null),
    JOURNAL_HALF: R(c.quest('Journal'), `${(m.journal || []).filter(e => e.kills > 0).length} / 100 entries recorded`),
    JOURNAL_FULL: R(c.flag('nuuMementoAwarded'), `${(m.journal || []).filter(e => e.required && e.status).length} / ${(m.journal || []).filter(e => e.required).length} required entries complete`),
    FLEAS_HALF: R(fleas >= 15, `${fleas} / 30 fleas`), FLEAS_ALL: R(c.tool(['Flea Charm']), `${fleas} / 30 fleas`),
    DEFEATED_BELLBEAST: F('defeatedBellBeast'), DEFEATED_LACE_1: F('defeatedLace1'), DEFEATED_SONG_GOLEM: F('defeatedSongGolem'),
    DEFEATED_WIDOW: F('spinnerDefeated'), DEFEATED_LAST_JUDGE_1: F('defeatedLastJudge'), DEFEATED_COGWORK_DANCERS: F('defeatedCogworkDancers'),
    DEFEATED_TROBBIO: F('defeatedTrobbio'), DEFEATED_LACE_2: F('defeatedLaceTower'), DEFEATED_PHANTOM_1: F('defeatedPhantom'),
    DEFEATED_FIRST_SINNER: F('defeatedFirstWeaver'), DEFEATED_CORAL_KING: F('defeatedCoralKing'), DEFEATED_FLOWER_QUEEN: F('defeatedFlowerQueen'),
    DEFEATED_HUNTER_QUEEN: F('defeatedAntQueen'), DEFEATED_GREEN_PRINCE: F('defeatedCloverDancers'),
    FIRST_WISH: R(c.questsDone >= 1), GOURMAND_WISH: Q('Great Gourmand'), SHAKRA_FINAL_QUEST: Q('Shakra Final Quest'),
    GARMOND_FINAL_QUEST: F('garmondBlackThreadDefeated'), PINSTRESS_WISH: Q('Pinstress Battle'), EVA_FINAL_QUEST: F('HasBoundCrestUpgrader'),
    BELLHOME: F('BelltownHouseUnlocked'),
    CITADEL_SONG: R(c.flag('HasMelodyArchitect') && c.flag('HasMelodyLibrarian') && c.flag('HasMelodyConductor'),
      `${['HasMelodyArchitect', 'HasMelodyLibrarian', 'HasMelodyConductor'].filter(f => c.flag(f)).length} / 3 melodies`),
    WHITE_FLOWER_GAINED: R(c.has('White Flower')),
    ENDING_A: R((bits & 1) !== 0), ENDING_C: R((bits & 4) !== 0), ENDING_D: R((bits & 2) !== 0), ENDING_E: R(lace),
    HERALD_WISH: Q('Mr Mushroom'),
    BAY_DEFEAT_BLUEBLOOD: R(c.check(['any', ['nonzero', 'bayPirateBossDefeated_posX'], ['flag', 'tavernMollusc_bluebloodDefeated']])),
    BAY_DEFEAT_ANGEL: F('defeatedBlueAngel'),
    BAY_GET_SUB: F('UnlockedBaySubmersible'),
    BAY_GET_MEMENTO: R(c.flag('BayMansionAttendantGaveMemento'), `${c.reelbugsDeposited} / 60 reelbugs handed in`),
  };
  return ACHIEVEMENTS.map(a => {
    const r = rules[a.id] || R(null);
    const status = record && record.keys.has(a.id) ? 'unlocked' : r.done === true ? 'earned' : (r.done === null && !record) ? 'unknown' : 'locked';
    return { ...a, status, prog: r.prog, got: status === 'unlocked' || status === 'earned' };
  });
}

function toast(title, text) {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span class="tmk" aria-hidden="true"></span><div><div class="tt">${esc(title)}</div><div class="td">${esc(text)}</div></div>`;
  box.appendChild(t);
  setTimeout(() => t.classList.add('out'), 7000);
  setTimeout(() => t.remove(), 7600);
}

// A lasting notice with a Reload button when a new version of the site is ready.
function showUpdate() {
  if ($('#update-toast')) return;
  const t = document.createElement('div');
  t.className = 'toast update';
  t.id = 'update-toast';
  const files = state.slots.some(s => s.handle);
  t.innerHTML = `<span class="tmk" aria-hidden="true"></span><div><div class="tt">New version ready</div>
    <div class="td">Reload to get it.${files ? ' Your save reopens with one click.' : ''}</div>
    <div class="t-act"><button class="btn primary" type="button" id="update-go">Reload</button><button class="btn" type="button" id="update-later">Later</button></div></div>`;
  $('#toasts').appendChild(t);
  $('#update-go').addEventListener('click', () => location.reload());
  $('#update-later').addEventListener('click', () => t.remove());
}

/* ---------- since last time ---------- */
// For each save (by file name) this browser keeps what was collected the last time the page saw it, and a short log of
// earlier visits. Nothing leaves the browser. A save that suddenly lost many things or play time is treated as a
// different save (another account's user1.dat, a restored backup) and starts fresh.
const PROG_KEY = 'shk-progress';
const progress = { base: {}, rec: {}, sid: Date.now() };
// open or closed state of a fold, by key, with a default when the user has not touched it
const foldAttr = (key, dflt) => ` data-key="${key}"${state.open.has(key) || (dflt && !state.shut.has(key)) ? ' open' : ''}`;
function snapOf(m) {
  const got = [...m.cats.flatMap(k => k.items), ...m.bosses, ...(m.fleas || []), ...(m.wishes || []), ...(m.journal || []), ...(m.voids || [])].filter(i => i.status === true).map(i => i.key);
  // achievements as this save alone shows them: shared.dat is account-wide and would look like progress
  evalAchievements(m, null).filter(a => a.got).forEach(a => got.push('ach:' + a.id));
  // A fingerprint: the game appends new tools, items and wishes to the end of these lists, so the first few names
  // stay the same for one save over time and differ between two runs (two accounts' user1.dat).
  const first = k => ((m.c.pd[k] && m.c.pd[k].savedData) || []).slice(0, 5).map(e => e.Name);
  const fp = { t: first('Tools'), c: first('Collectables'), q: first('QuestCompletionData') };
  return { at: Date.now(), pct: Math.round(m.total), play: Math.round(m.c.num('playTime')), got, fp };
}
const sameRun = (a, b) => !a || !b || ['t', 'c', 'q'].every(k => {
  const x = a[k] || [], y = b[k] || [], n = Math.min(x.length, y.length);
  return x.slice(0, n).join('|') === y.slice(0, n).join('|');
});
function trackProgress(slot) {
  if (state.sample || !slot || !slot.model) return null;
  const now = snapOf(slot.model), have = new Set(now.got);
  let db = {};
  try { db = JSON.parse(localStorage.getItem(PROG_KEY) || '{}') || {}; } catch (e) { db = {}; }
  // Up to 4 saves can share a file name (user1.dat on two Steam accounts, a restored backup): keep each apart and
  // continue the one this save fits (nothing much lost, no play time lost).
  let recs = db[slot.name];
  recs = Array.isArray(recs) ? recs : recs ? [recs] : [];
  const fits = r => r && r.last && sameRun(r.last.fp, now.fp) && r.last.got.filter(k => !have.has(k)).length <= 5 && now.play + 60 >= r.last.play;
  const prev = progress.rec[slot.name];
  let rec = recs.find(r => prev && r.born === prev.born && fits(r))
    || recs.filter(fits).sort((x, y) => y.last.at - x.last.at)[0];
  if (!rec) {
    rec = { born: now.at, log: [] };
    recs = [rec, ...recs.sort((x, y) => ((y.last || {}).at || 0) - ((x.last || {}).at || 0))].slice(0, 4);
  }
  if (!rec.born) rec.born = rec.last ? rec.last.at : now.at;
  const key = slot.name + '|' + rec.born;
  if (!(key in progress.base)) progress.base[key] = rec.last || null;      // how it stood when this visit began
  progress.rec[slot.name] = rec;
  const base = progress.base[key];
  const had = new Set(base ? base.got : []);
  const gained = base ? now.got.filter(k => !had.has(k)) : [];
  if (gained.length) {
    const entry = { sid: progress.sid, from: base.at, to: now.at, pctFrom: base.pct, pctTo: now.pct, playFrom: base.play, playTo: now.play, gained };
    const i = rec.log.findIndex(e => e.sid === progress.sid);
    if (i >= 0) rec.log[i] = entry; else rec.log.push(entry);
    rec.log = rec.log.slice(-30);
  }
  rec.last = now;
  db[slot.name] = recs;
  try { localStorage.setItem(PROG_KEY, JSON.stringify(db)); } catch (e) { /* storage full or blocked: show this visit only */ }
  return { base, now, gained, log: rec.log.filter(e => e.sid !== progress.sid).reverse() };
}

const fmtPlay = sec => { const t = Math.round(sec / 60), h = Math.floor(t / 60), mn = t % 60; return h ? `${h} h ${String(mn).padStart(2, '0')} m` : `${mn} m`; };
const fmtWhen = t => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
function ago(t) {
  const d = (Date.now() - t) / 1000;
  if (d < 90) return 'just now';
  if (d < 3600) return `${Math.round(d / 60)} minutes ago`;
  if (d < 86400 * 1.5) return `${Math.round(d / 3600)} hours ago`;
  return `${Math.round(d / 86400)} days ago`;
}

// Names for what was gained: items with their region when the name is shared (Mask Shard), bosses, achievements.
function gainedList(m, keys, max) {
  const items = new Map([...m.cats.flatMap(k => k.items), ...m.bosses, ...(m.fleas || []), ...(m.wishes || []), ...(m.journal || []), ...(m.voids || [])].map(i => [i.key, i]));
  const ach = new Map((m.ach || []).map(a => ['ach:' + a.id, a]));
  const shown = keys.slice(0, max).map(k => {
    const it = items.get(k), a = ach.get(k);
    if (it) {
      const r = regionsOf(it.area || it.region)[0];
      const kind = it.cat === 'bosses' ? 'Boss' : CAT_LABEL[it.cat];
      return `<li><a href="#${rowId(it)}" data-goto="${esc(rowId(it))}">${esc(it.name)}</a>${kind && kind !== it.name ? `<span class="rmeta">${esc(kind)}</span>` : ''}${r ? `<span class="rmeta">${esc(r)}</span>` : ''}</li>`;
    }
    if (a) return `<li><a href="#ach-${esc(a.id.toLowerCase())}" data-goto="ach-${esc(a.id.toLowerCase())}">${esc(a.name)}</a><span class="rmeta">Achievement</span></li>`;
    return '';
  }).join('');
  return `<ul class="since-list">${shown}</ul>${keys.length > max ? `<p class="fd">…and ${keys.length - max} more.</p>` : ''}`;
}

function renderSince(m) {
  const slot = state.slots[state.active], pr = slot && slot.progress;
  if (!pr) return '';
  if (!pr.base) return `<div class="since first"><p class="fd"><b>Progress log is on.</b> This browser now remembers this save. Next time you open it, you’ll see here what you collected in between, session by session.</p></div>`;
  const log = pr.log;
  const logHtml = log.length ? `<details class="since-log"${foldAttr('since-log')}><summary>Earlier sessions (${log.length})</summary><ol>${log.map(e => `<li>
      <span class="sl-when">${esc(fmtWhen(e.to))}</span>
      <span class="sl-bar" title="${e.pctTo}%"><i style="width:${(100 * e.pctTo / MAX_PCT).toFixed(1)}%"></i></span>
      <span class="sl-what"><b>+${e.gained.length}</b> · ${e.pctFrom}% → ${e.pctTo}%${e.playTo > e.playFrom ? ` · ${fmtPlay(e.playTo - e.playFrom)} played` : ''}</span>
      <details class="sl-more"${foldAttr('sl-' + e.sid)}><summary>What</summary>${gainedList(m, e.gained, 30)}</details></li>`).join('')}</ol></details>` : '';
  const played = pr.now.play - pr.base.play;
  if (!pr.gained.length) return `<div class="since quiet"><div class="since-head"><h3>Since last time</h3><span class="since-when">${esc(fmtWhen(pr.base.at))} · ${esc(ago(pr.base.at))}</span></div>
      <p class="fd">Nothing new on this save since then.${log[0] ? ` Last session (${esc(fmtWhen(log[0].to))}) you got ${log[0].gained.length} ${log[0].gained.length === 1 ? 'thing' : 'things'}, ${log[0].pctFrom}% → ${log[0].pctTo}%.` : ''}</p>${logHtml}</div>`;
  return `<div class="since"><div class="since-head"><h3>Since last time</h3>
      <span class="since-when">${esc(fmtWhen(pr.base.at))} · ${esc(ago(pr.base.at))}${played > 30 ? ` · ${fmtPlay(played)} played` : ''}</span></div>
    <p class="since-big"><b>+${pr.gained.length}</b> ${pr.gained.length === 1 ? 'thing' : 'things'}${pr.now.pct !== pr.base.pct ? ` · completion ${pr.base.pct}% → ${pr.now.pct}%` : ''}</p>
    ${gainedList(m, pr.gained, 14)}${logHtml}</div>`;
}

function render() {
  const slot = state.slots[state.active];
  const m = slot.model;
  m.ach = evalAchievements(m, state.record);
  SEARCH_IDX.delete(m);                            // achievement marks may have changed
  // Pop a notice for every achievement that appeared since the last read of this slot (live watching).
  const got = new Set(m.ach.filter(a => a.got).map(a => a.id));
  const ctx = slot.name + '|' + (state.record ? state.record.name : '');
  const prev = state.achPrev[ctx];
  if (prev && !state.sample) {
    for (const a of m.ach) if (a.got && !prev.has(a.id)) {
      toast(a.id === 'STEEL_SOUL_FULL' ? 'Steel Heart unlocked!' : 'Achievement unlocked', `${a.name}: ${a.desc}`);
      state.fresh.add(a.id);
    }
  }
  state.achPrev[ctx] = got;
  slot.progress = trackProgress(slot);
  $('#demo-bar').hidden = !state.sample;
  renderSlots();
  renderRail(m);
  renderLedger(m);
  const st = $('#status');
  if (state.sample) st.innerHTML = `Example: ${esc(SAMPLE_LABEL)}. <b>Open your save</b> to track your own.`;
  else st.innerHTML = `<b>${esc(slot.name)}</b> · ${m.hours.toFixed(1)} h played · game ${esc(m.version)}`
    + (slot.handle ? ` · <span class="live">live, updated ${slot.loadedAt}</span>` : ` · read at ${slot.loadedAt}${canPickHandles ? ' (read once: open it again to refresh)' : ''}`)
    + (state.record ? ` · achievements from ${esc(state.record.name)}${state.record.handle ? ' (live)' : ''}` : '');
}

function renderSlots() {
  const box = $('#slots');
  if (state.slots.length < 2) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = state.slots.map((s, i) =>
    `<button class="slot" type="button" data-i="${i}" aria-pressed="${i === state.active}">${esc(slotLabel(s))}</button>`).join('');
}

// Short names for the thread scale in the header.
const SCALE_NAME = { masks: 'Masks', spools: 'Spools', hearts: 'Hearts', needle: 'Needle', kits: 'Kits', pouches: 'Pouches',
  abilities: 'Abilities', crests: 'Crests', relics: 'Relics', tools: 'Tools & silk skills', bay: 'Bay' };

function renderRail(m) {
  const left = 100 - Math.round(m.total);
  $('#ring').innerHTML = `<div class="num">${Math.round(m.total)}<small>%</small></div>
    <div class="sub">completion · ${MAX_PCT}% is the most${Math.round(m.stored) !== Math.round(m.total) && m.stored ? ` · game’s last count ${Math.round(m.stored)}%` : ''}</div>`;

  const steel = m.perm === 1 ? ['ok', 'Steel Soul save, alive', 'One death ends the run, so watch the bosses list.']
    : m.perm === 2 ? ['bad', 'Steel Soul save, shattered', 'This run died. It can’t earn Steel Heart unless the save is revived.']
    : ['bad', 'Not a Steel Soul save', 'Steel Heart needs a slot started in Steel Soul mode.'];
  const full = m.total >= 100;
  const act3 = m.c.flag('act3_wokeUp') || m.c.flag('blackThreadWorld');
  const lace = (m.endingsBits & 8) !== 0, finished = (m.endingsBits & 11) !== 0;
  const spare = MAX_PCT - 100;
  const conds = [
    steel,
    [full ? 'ok' : 'wait', `100% completion (${Math.round(m.total)} / 100)`, full
      ? `Enough for Steel Heart.${m.total < MAX_PCT ? ` ${MAX_PCT - Math.round(m.total)}% more exists if you want it all.` : ' Everything that counts is collected.'}`
      : `${100 - Math.round(m.total)}% to go. ${MAX_PCT}% exists (7% only in Act 3, 7% in Pharloom Bay), so you can leave out any ${spare}%.`],
    [lace && full && m.perm === 1 ? 'ok' : 'wait', 'Finish the game at 100%',
      lace ? 'Sister of the Void is done on this save. Steel Heart unlocked if you were at 100% and alive at that moment.'
        : finished && full ? 'An ending is on this save and it is at 100% now. If you were at 100% and alive when its credits rolled, Steel Heart is yours: open shared.dat to confirm. If not, finish an ending again at 100%.'
        : `Steel Heart pops on the completion screen of an ending that rolls the credits (see Endings) if you are at 100% and alive. ${act3 ? 'In Act 3 that is Lost Lace.' : full ? 'You are at 100% before Act 3, so the Weaver Queen ending (bind Grand Mother Silk) would award it now. Or go on to Act 3 and Lost Lace.' : 'Before Act 3 that means the Weaver Queen ending with everything outside Act 3 plus all of Pharloom Bay (nothing to spare); otherwise Lost Lace in Act 3.'}`],
  ];
  const sh = m.ach && m.ach.find(a => a.id === 'STEEL_SOUL_FULL');
  if (sh && sh.status === 'unlocked') conds.unshift(['ok', 'Steel Heart unlocked', 'The game recorded the achievement on this account. Well done.']);
  $('#conds').innerHTML = conds.map(([k, t, d]) =>
    `<li class="cond"><span class="pip ${k}"></span><div><div class="t">${esc(t)}</div><div class="d">${esc(d)}</div></div></li>`).join('');

  // The thread: your total on a 0–107% line with a bell at Steel Heart's 100%; under it one stitched segment
  // per category, as wide as it is worth, filled as far as you have it. fitScale() hides labels that don't fit.
  const segs = m.cats.filter(k => k.pctMax > 0);
  const at = v => (100 * Math.min(Math.max(v, 0), MAX_PCT) / MAX_PCT).toFixed(2);
  const togo = left > 0 ? `${left}% to go` : '';
  $('#scale').innerHTML = `<div class="total" role="img" aria-label="${Math.round(m.total)}% of ${MAX_PCT}%. Steel Heart needs 100%.">
      <i style="width:${at(m.total)}%"></i>${togo ? `<span class="togo" style="left:${at(m.total)}%">${togo}</span>` : ''}</div>
    <div class="track">${segs.map(k => {
      const got = Math.max(0, k.pct), rest = k.pctMax - got;
      const tip = `${k.title}: ${k.count} of ${k.max} ${k.unit}, ${got} of ${k.pctMax}%${rest ? ` · ${rest}% left` : ' · done'}`;
      return `<a class="stitch${k.full ? ' full' : ''}" href="#${k.id}" style="flex:${k.pctMax} 1 0;--n:${k.pctMax}" data-tip="${esc(tip)}" aria-label="${esc(tip)}">
        <i style="width:${(100 * got / k.pctMax).toFixed(1)}%"></i><span>${esc(SCALE_NAME[k.id] || k.title)}</span></a>`;
    }).join('')}</div>
    <div class="bell" style="left:${at(100)}%"><span>Steel Heart 100%</span></div>
    <p class="readout" id="readout">${SCALE_HINT}</p>`;
  requestAnimationFrame(fitScale);

  const gauge = (href, name, val, w, full, note) => `<li class="gauge${full ? ' full' : ''}"><a href="#${href}"><span class="gname">${esc(name)}</span>
      <span class="gval">${val}</span><span class="bar"><i style="width:${Math.min(100, w).toFixed(1)}%"></i></span>
      <span class="gnote">${full ? 'Done' : esc(note)}</span></a></li>`;
  const b = m.bosses.filter(x => x.req), bd = b.filter(x => x.status).length;
  const a = m.ach || [], ad = a.filter(x => x.got).length;
  $('#gauges').innerHTML = m.cats.map(k => gauge(k.id === 'reelbugs' ? 'fishing' : k.id, k.title, `${k.count} / ${k.max}`, 100 * k.count / k.max, k.full,
      k.helper ? 'Extra, not part of completion' : `${k.pctMax - Math.max(0, k.pct)}% left of ${k.pctMax}%`)).join('')
    + gauge('bosses', 'Required bosses', `${bd} / ${b.length}`, 100 * bd / Math.max(1, b.length), bd === b.length, `${b.length - bd} left`)
    + gauge('achievements', 'Achievements', `${ad} / ${a.length}`, 100 * ad / Math.max(1, a.length), ad === a.length, `${a.length - ad} left`);
}

const SCALE_HINT = `Each piece is one category, as wide as the % it is worth. ${matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click'} one to open its list.`;

// Hide labels that don't fit their segment, the "to go" label if the gap is too small, and draw a notch per 1%
// only when there is room for it (segments are sized by %, so one check covers them all).
function fitScale() {
  const sc = $('#scale'), track = sc && sc.querySelector('.track');
  if (!track || !track.clientWidth) return;
  track.querySelectorAll('.stitch').forEach(st => {
    const sp = st.querySelector('span');
    st.classList.remove('tight');
    if (sp.scrollWidth + 8 > st.clientWidth) st.classList.add("tight");
  });
  track.classList.toggle('notched', track.clientWidth / MAX_PCT >= 8);
  const tg = sc.querySelector('.togo'), bell = sc.querySelector('.bell');
  if (tg && bell) {
    tg.hidden = false;
    const room = bell.getBoundingClientRect().left - tg.getBoundingClientRect().left;
    tg.hidden = tg.offsetWidth + 16 > room;
  }
}

function matches(it) {
  if (state.filter === 'missing' && it.status === true) return false;
  if (!state.q) return true;
  const g = it.guide ? [it.guide.steps.join(' '), it.guide.other, it.guide.tip].join(' ') : '';
  const hay = [it.name, it.area, it.room, it.how, it.req, it.type, it.source, it.region, it.hint, it.lure,
    (it.spots || []).map(x => x.slice(2).join(' ')).join(' '), (it.bait || []).join(' '), g].join(' ').toLowerCase();
  return hit(hay);
}

/* ---------- search ---------- */
// Fold text for matching: no case, accents, apostrophes or punctuation ("Hunter’s March" = "hunters march").
const fold = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, '')
  .toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim();
function hit(hay) {
  const h = fold(hay), words = fold(state.q).split(' ').filter(Boolean);
  return words.length > 0 && words.every(w => h.includes(w));
}

// Everything the search box can jump to: items, bosses, endings, achievements and the sections themselves.
const SEARCH_IDX = new WeakMap();
function searchIndex(m) {
  if (SEARCH_IDX.has(m)) return SEARCH_IDX.get(m);
  const out = [];
  const tabName = id => ((TABS.find(t => t.id === id) || {}).label || '') + ' tab';
  for (const k of m.cats) {
    const tab = k.id === 'reelbugs' ? 'fishing' : TAB_OF_CAT[k.id];
    out.push({ kind: 'section', name: k.id === 'reelbugs' ? 'Fishing · Reelbugs' : k.title, target: k.id === 'reelbugs' ? 'fishing' : k.id, tab, meta: `${tabName(tab)} · ${k.count} / ${k.max}` });
    for (const it of k.items) out.push({ kind: 'item', name: it.name, area: it.area || it.region || '', meta: CAT_LABEL[it.cat] || k.title,
      done: it.status === true, key: it.key, target: rowId(it), tab, extra: [it.room, it.how, it.hint].join(' ') });
  }
  (m.wishes || []).forEach(w => out.push({ kind: 'item', name: w.name, area: w.area || '', meta: `Wish · ${w.type}`, done: !!w.status, key: w.key, target: rowId(w), tab: 'wishes', extra: [w.todo, w.reward, w.from].join(' ') }));
  (m.fleas || []).forEach(f => out.push({ kind: 'item', name: f.named ? f.name : `Flea, ${f.area}`, area: f.area, meta: 'Flea', done: !!f.status, key: f.key, target: rowId(f), tab: 'fleas', extra: f.how }));
  (m.journal || []).forEach(e => out.push({ kind: 'item', name: e.name, area: e.places[0] || '', meta: `Journal · ${e.kills} / ${e.need} kills`, done: e.status, key: e.key, target: rowId(e), tab: 'journal', extra: 'hunter journal' }));
  (m.voids || []).filter(v => !v.absent).forEach(v => out.push({ kind: 'item', name: `Void Mass, ${v.area}`, area: v.area, meta: `Void Mass · ${v.room}${v.status ? '' : v.seen ? ' · still there' : ''}`, done: v.status, key: v.key, target: rowId(v), tab: 'void', extra: 'void mass abyss mass black thread core ' + v.room }));
  out.push({ kind: 'section', name: 'Void Masses', target: 'void', tab: 'void', meta: 'Void Masses tab' });
  out.push({ kind: 'section', name: 'Wishes', target: 'wishes', tab: 'wishes', meta: 'Wishes tab' }, { kind: 'section', name: 'Fleas', target: 'fleas', tab: 'fleas', meta: 'Fleas tab' }, { kind: 'section', name: 'Hunter’s Journal', target: 'journal', tab: 'journal', meta: 'Journal tab' });
  for (const b of m.bosses) out.push({ kind: 'item', name: b.name, area: b.area || '', meta: b.dlc ? 'Pharloom Bay boss' : 'Boss',
    done: !!b.status, key: b.key, target: rowId(b), tab: b.dlc ? 'bay' : 'bosses', extra: b.gives || '' });
  ENDINGS.forEach(e => { const it = withLinks('endings', e);
    out.push({ kind: 'item', name: e.name, area: '', meta: `Ending · ${e.act}`, done: !!(m.endingsBits & e.bit), key: it.key, target: rowId(it), tab: 'bosses', extra: e.how }); });
  (m.ach || []).forEach(a => out.push({ kind: 'item', name: a.name, area: '', meta: 'Achievement', done: !!a.got,
    target: 'ach-' + a.id.toLowerCase(), tab: 'achievements', extra: a.desc }));
  shopList(m).merchants.forEach(mc => out.push({ kind: 'shop', name: mc.name, area: mc.home, target: mc.slug, tab: 'shops',
    meta: `Merchant · ${mc.todo.length ? `${mc.todo.length} to buy, ${fmt(mc.left)} rosaries` : 'all bought'}` }));
  areaList(m).forEach(a => out.push({ kind: 'area', name: a.name, area: '', target: a.name, tab: 'areas',
    meta: `Area · ${a.left ? `${a.left} left${a.ready ? `, ${a.ready} you can get now` : ''}` : 'all done'}` }));
  [['focus', 'What to focus on next', 'next'], ['bosses', 'Bosses', 'bosses'], ['endings', 'Endings', 'bosses'],
   ['baybosses', 'Pharloom Bay bosses', 'bay'], ['achievements', 'Achievements', 'achievements']]
    .forEach(([target, name, tab]) => out.push({ kind: 'section', name, target, tab, meta: tabName(tab) }));
  out.forEach(e => { e.fn = fold(e.name); e.fa = fold(e.area); e.fx = fold(e.meta + ' ' + (e.extra || '')); });
  SEARCH_IDX.set(m, out);
  return out;
}

// One typo allowed in a word of four letters or more.
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}

function scoreEntry(e, q, words) {
  const n = e.fn, nw = n.split(' '), fa = ' ' + e.fa, fx = ' ' + e.fx;
  const word = (h, w) => h.includes(' ' + w);   // a word that starts with w
  let s = 0;
  if (n === q) s = 100;
  else if (n.startsWith(q)) s = 90;
  else if (words.every(w => nw.some(x => x.startsWith(w)))) s = 80;
  else if (n.includes(q)) s = 70;
  else if (words.every(w => n.includes(w))) s = 60;
  else if (words.every(w => n.includes(w) || word(fa, w))) s = 45;
  else if (words.every(w => n.includes(w) || word(fa, w) || word(fx, w))) s = 25;
  else if (words.every(w => w.length >= 4 ? nw.some(x => near(w, x.slice(0, w.length + 1)) || near(w, x)) : nw.some(x => x.startsWith(w)))) s = 18;
  if (!s) return 0;
  return s + (e.kind !== 'item' ? 6 : 0) - (e.done ? 4 : 0);
}

function suggest(qRaw) {
  const q = fold(qRaw), words = q.split(' ').filter(Boolean);
  if (!q || !state.slots[state.active]) return [];
  return searchIndex(state.slots[state.active].model)
    .map(e => [scoreEntry(e, q, words), e]).filter(x => x[0] > 0)
    .sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length)
    .slice(0, 8).map(x => x[1]);
}

// Mark the typed words inside a name.
function markName(name, qRaw) {
  let html = esc(name);
  fold(qRaw).split(' ').filter(w => w.length > 1).forEach(w => {
    const i = html.toLowerCase().indexOf(w);
    if (i >= 0 && !/<[^>]*$/.test(html.slice(0, i))) html = html.slice(0, i) + '<mark>' + html.slice(i, i + w.length) + '</mark>' + html.slice(i + w.length);
  });
  return html;
}

const sug = { list: [], active: -1 };
function renderSuggest() {
  const box = $('#qlist'), q = $('#q').value.trim();
  sug.list = suggest(q);
  sug.active = sug.list.length ? 0 : -1;
  if (!q) return closeSuggest();
  const fine = matchMedia('(pointer: fine)').matches;
  box.innerHTML = (sug.list.length ? sug.list.map((e, i) => {
    const p = splitPlace(e.area);
    const meta = esc(e.meta) + (p ? ` · <b>${esc(p[0])}</b>${p[1] ? ' ' + esc(p[1]) : ''}` : '') + (e.done ? ' · <span class="qdone">collected</span>' : '');
    return `<li role="option" id="qo-${i}" class="qopt k-${e.kind}${e.done ? ' done' : ''}" data-i="${i}" aria-selected="${i === sug.active}">
      <span class="qk" aria-hidden="true"></span><span class="qt"><span class="qn">${markName(e.name, q)}</span><span class="qm">${meta}</span></span>
      <span class="qgo" aria-hidden="true">${e.kind === 'item' ? 'Go' : 'Open'}</span></li>`;
  }).join('') : `<li class="qnone">No item or section is called “${esc(q)}”. The list below shows anything that mentions it.</li>`)
    + (fine && sug.list.length ? '<li class="qfoot" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> choose · <kbd>Enter</kbd> go there · <kbd>Esc</kbd> close</li>' : '');
  box.hidden = false;
  $('#q').setAttribute('aria-expanded', 'true');
  $('#q').setAttribute('aria-activedescendant', sug.active >= 0 ? 'qo-' + sug.active : '');
}
function closeSuggest() {
  sug.list = []; sug.active = -1;
  $('#qlist').hidden = true;
  $('#q').setAttribute('aria-expanded', 'false');
  $('#q').removeAttribute('aria-activedescendant');
}
function moveSuggest(d) {
  if (!sug.list.length) return;
  sug.active = (sug.active + d + sug.list.length) % sug.list.length;
  document.querySelectorAll('#qlist .qopt').forEach((o, i) => o.setAttribute('aria-selected', i === sug.active));
  const o = $('#qo-' + sug.active);
  if (o) { o.scrollIntoView({ block: 'nearest' }); $('#q').setAttribute('aria-activedescendant', o.id); }
}

// Go to a suggestion: clear the search, open the right tab, show the row (switching to "Everything" if it is
// already collected), open its guide, scroll to it and flash it.
function goTo(e) {
  closeSuggest();
  if (e.kind === 'area') { $('#q').value = ''; state.q = ''; $('#q').blur(); return openArea(e.target); }
  state.q = ''; $('#q').value = '';
  if (e.key) state.open.add(e.key);
  const m = state.slots[state.active].model;
  renderLedger(m);
  if (TABS.some(t => t.id === e.target)) { showTab(e.target, true); $('#q').blur(); return; }
  let el = document.getElementById(e.target);
  if (!el && e.kind === 'item' && (state.filter === 'missing' || state.fishTier !== 'all')) {
    state.filter = 'all'; state.fishTier = 'all';
    try { localStorage.setItem('shk-filter', 'all'); } catch (err) {}
    document.querySelectorAll('#filter button').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === 'all'));
    renderLedger(m);
    el = document.getElementById(e.target);
  }
  if (!el) { showTab(e.tab, true); $('#q').blur(); return; }
  const pane = el.closest('.tabpane');
  if (pane) showTab(pane.dataset.tab);
  $('#q').blur();
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  if (e.kind === 'item') { el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800); }
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

const rowId = it => 'it-' + String(it.key || it.name).replace(/[^a-z0-9]+/gi, '-').toLowerCase();

function gateLine(it) {
  if ((!it.guide && !it.gateNeeds) || it.status === true || !it.needs) return '';
  if (it.missingNeeds && it.missingNeeds.includes('moss_mother'))
    return '<div class="gate locked">Locked until you beat Moss Mother</div>';
  if (it.missingNeeds && it.missingNeeds.length)
    return `<div class="gate locked">Locked until you have ${esc(it.missingNeeds.map(n => NEEDS[n].label).join(' + '))}</div>`;
  return it.status === false ? '<div class="gate ready">You can get this now</div>' : '';
}

function guideBlock(it) {
  const g = it.guide;
  if (!g || !g.steps || !g.steps.length) return '';
  const label = it.cat === 'bosses' ? 'How to reach and beat it' : it.cat === 'endings' ? 'How to get this ending' : 'How to get it';
  const needs = (g.needs || []).filter(n => NEEDS[n]).map(n =>
    `<span class="need ${it.missingNeeds && it.missingNeeds.includes(n) ? 'no' : 'yes'}">${esc(NEEDS[n].label)}</span>`).join('');
  return `<details class="guide" data-key="${esc(it.key)}"${state.open.has(it.key) ? ' open' : ''}><summary>${label}</summary>
    <div class="gbody">
      ${needs || g.other ? `<div class="gneeds"><span class="glabel">You need</span>${needs}${g.other ? `<span class="gother">${esc(g.other)}</span>` : ''}</div>` : ''}
      <ol class="gsteps">${g.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      ${g.tip ? `<p class="gtip"><b>Tip</b> ${esc(g.tip)}</p>` : ''}
    </div></details>`;
}

/* ---------- Steel Soul: how risky each thing is ---------- */
// 0 safe (pickups, shops, quests, fishing, memory fights), 1 a real fight (gauntlets, waves, duels, normal bosses),
// 2 dangerous (the fights the data calls the hardest, and rooms tied to them or called the riskiest).
// Bosses by name with how risky they are, counting only the ones this save has not beaten yet.
const bossBase = b => b.name.replace(/\s*\(.*\)$/, '');
const FIGHT_IDX = new WeakMap();
function fightIndex() {
  const sl = state.slots[state.active], m = sl && sl.model;
  if (!m) return [];
  if (FIGHT_IDX.has(m)) return FIGHT_IDX.get(m);
  const map = new Map();
  m.bosses.forEach(b => {
    const e = map.get(bossBase(b)) || { name: bossBase(b), lvl: -1 };
    if (!b.status) e.lvl = Math.max(e.lvl, b.safe ? 0 : b.risk ? 2 : 1);   // -1: every fight of that name is won
    map.set(e.name, e);
  });
  const list = [...map.values()].sort((x, y) => y.name.length - x.name.length);
  FIGHT_IDX.set(m, list);
  return list;
}
// Read the item's warning, summary and guide steps a sentence at a time: a boss you still have to beat makes it that
// fight, a boss you already beat no longer counts, gauntlets, enemy waves and duels are real fights, races and dice are not.
const reEsc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fightsBoss = (x, n) => new RegExp(`\\b(defeat|beat|fight|fighting|kill|duel|face)\\s+(the\\s+)?(two\\s+)?${reEsc(n)}`, 'i').test(x)
  || new RegExp(`${reEsc(n)}\\b[^.]*\\b(fight|beaten|death|attacks?)\\b`, 'i').test(x);
const DANGER_IDX = new WeakMap();
function danger(it) {
  if (it.cat === 'bosses') return it.safe ? 0 : it.risk ? 2 : 1;
  if (it.cat === 'reelbugs' || it.cat === 'endings') return 0;
  if (DANGER_IDX.has(it)) return DANGER_IDX.get(it);
  const fights = fightIndex();
  let lvl = 0;
  [it.warn, it.how, ...(it.guide ? it.guide.steps : [])].join('. ').split(/[.;]\s*/).forEach(x => {
    if (!x.trim() || /\bbefore (fighting|you fight)\b/i.test(x)) return;     // advice about a later fight
    const mentioned = fights.filter(f => x.includes(f.name));
    if (mentioned.length && mentioned.every(f => f.lvl < 0)) return;           // only bosses already beaten
    // A boss counts when the sentence fights it ("Defeat Lace", "Phantom is a real fight"), not when it is a
    // landmark ("by the Pinstress's balloon"); "defeat her" counts for the boss the sentence names.
    const pron = /\b(defeat|beat)\s+(her|him|them|it)\b/i.test(x);
    const fought = mentioned.filter(f => f.lvl >= 0 && (pron || fightsBoss(x, f.name)));
    fought.forEach(f => { lvl = Math.max(lvl, f.lvl); });
    let rest = x;
    mentioned.forEach(f => { rest = rest.split(f.name).join(''); });
    if (/riskiest|hardest/i.test(x)) lvl = 2;
    else if (!fought.length && (/gauntlet|\bwaves?\b|real fight|duel|must be beaten|real death/i.test(rest)
      || /\b(clear|survive|after an?)\b[^.]*\barena\b/i.test(rest)
      || (/\b(?:[Dd]efeat|[Bb]eat)\s+(?:the\s+)?[A-Z]/.test(rest) && !/\b(races?|dice)\b/i.test(rest)))) lvl = Math.max(lvl, 1);
  });
  DANGER_IDX.set(it, lvl);
  return lvl;
}
const POWER_CATS = ['masks', 'spools', 'hearts', 'needle'];
const steelSoul = () => { const sl = state.slots[state.active]; return !!(sl && sl.model && sl.model.perm === 1); };
const DANGER_CHIP = ['', '<span class="chip fight">real fight</span>', '<span class="chip danger">dangerous</span>'];
function dangerChip(it) {
  if (steelSoul()) return DANGER_CHIP[danger(it)];
  return it.risk ? DANGER_CHIP[2] : '';
}

// Places: shown like a map label, region first ("Far Fields") and the exact spot after it ("Skull Cave").
const REGIONS = ['Moss Grotto', 'Bone Bottom', 'Bonegrave', 'The Marrow', 'Deep Docks', 'Far Fields', 'Wormways', 'Greymoor', 'Craw Lake',
  'Shellwood', 'Bellhart', 'Blasted Steps', 'Sinner’s Road', 'Hunter’s March', 'Bilewater', 'The Slab', 'Mount Fay', 'Choral Chambers',
  'Underworks', 'Cogwork Core', 'High Halls', 'Whiteward', 'Songclave', 'Whispering Vaults', 'Memorium', 'Grand Gate', 'The Cradle',
  'Putrified Ducts', 'Wisp Thicket', 'Sands of Karak', 'The Abyss', 'Verdania', 'Pharloom Bay', 'Twin Isles', 'Clambite Cove',
  'Sharpshoal Reef', 'Drowned Depths', 'Saltbreak Manor', 'Scourer’s Fort', 'Hatchery Rock', 'Gamorga'];
const normPlace = x => x.replace(/[’']/g, "'").toLowerCase();
const REGION_SET = new Set(REGIONS.map(normPlace));
const isRegion = x => REGION_SET.has(normPlace(x.trim()));

function splitPlace(str) {
  const s = String(str || '').trim();
  if (!s) return null;
  const m = s.match(/^([^(,;]+?)\s*\(([^)]*)\)\s*[,;]?\s*(.*)$/);              // "Region (spot), more"
  if (m) return [m[1], [m[2], m[3]].filter(Boolean).join(', ')];
  const parts = s.split(/\s*[,;]\s*/);
  if (parts.length === 2 && isRegion(parts[1]) && !isRegion(parts[0])) return [parts[1], parts[0]];   // "Spot, Region"
  if (parts.length > 1 && parts.every(isRegion)) return [s, ''];                // a list of regions
  const pre = REGIONS.find(r => normPlace(s).startsWith(normPlace(r) + ' '));   // "Region wishwall"
  if (pre) return [s.slice(0, pre.length), s.slice(pre.length).trim()];
  return parts.length > 1 ? [parts[0], parts.slice(1).join(', ')] : [s, ''];
}

function placeTag(str, small) {
  const p = splitPlace(str);
  if (!p) return '';
  const r = regionsOf(str)[0];
  return `<div class="place${small ? ' sm' : ''}"><a class="pl-r" href="#areas" data-area="${esc(r)}" title="Everything in ${esc(r)}">${esc(p[0])}</a>${p[1] ? `<span class="pl-d">${esc(p[1])}</span>` : ''}</div>`;
}

// The regions a place belongs to: "Sinner's Road" and "Sinner’s Road" are one, "Coral Tower memory" is in the
// Sands of Karak, and an item listed in several regions shows in each.
const AREA_ALIAS = { 'coral tower': 'Sands of Karak', voltnest: 'Sands of Karak', 'open sea': 'Pharloom Bay', 'reelers raft': 'Pharloom Bay', shakra: 'The Marrow' };
function regionsOf(str) {
  const p = splitPlace(str);
  if (!p) return [];
  return p[0].split(/\s*,\s*/).map(r => {
    const n = normPlace(r);
    const known = REGIONS.find(x => normPlace(x) === n) || REGIONS.find(x => n.includes(normPlace(x)));
    if (known) return known;
    const al = Object.keys(AREA_ALIAS).find(k => n.replace(/'/g, '').includes(k));
    return al ? AREA_ALIAS[al] : r;
  });
}

// Every region with what is in it (items, bosses, reelbugs), most you can get right now first.
const AREA_IDX = new WeakMap();
function areaList(m) {
  if (AREA_IDX.has(m)) return AREA_IDX.get(m);
  const map = new Map();
  // Reelbugs go where they bite: the areas of their three best spots.
  const where = (it, cat) => cat === 'reelbugs' && (it.spots || []).length
    ? [...new Set(it.spots.slice(0, 3).flatMap(x => regionsOf(x[2])))] : regionsOf(it.area || it.region);
  const put = (it, cat) => where(it, cat).forEach(name => {
    const key = normPlace(name);
    if (!map.has(key)) map.set(key, { key, name, things: [] });
    map.get(key).things.push({ it, cat });
  });
  m.cats.forEach(k => k.items.forEach(it => put(it, k.id)));
  m.bosses.forEach(b => put(b, 'bosses'));
  (m.fleas || []).forEach(f => put(f, 'fleas'));
  (m.wishes || []).filter(w => w.area).forEach(w => put(w, 'wishes'));
  (m.voids || []).filter(v => !v.absent).forEach(v => put(v, 'void'));
  const list = [...map.values()];
  list.forEach(a => {
    a.total = a.things.length;
    a.left = a.things.filter(t => t.it.status !== true).length;
    a.ready = a.things.filter(t => t.it.status !== true && t.it.ready).length;
  });
  list.sort((x, y) => (y.ready - x.ready) || (y.left - x.left) || x.name.localeCompare(y.name));
  AREA_IDX.set(m, list);
  return list;
}

function areaRow(t) {
  const kind = t.cat === 'bosses' ? 'Boss' : CAT_LABEL[t.cat];
  const it = { ...t.it, kindLabel: t.it.type || kind === t.it.name ? '' : kind };
  const html = t.cat === 'bosses' ? bossRow(it) : t.cat === 'fleas' ? fleaRow(it) : t.cat === 'wishes' ? wishRow(it) : t.cat === 'void' ? voidRow(it) : itemRow(it);
  return html.replace(' id="it-', ' id="ar-');              // the same row also lives in its own tab
}

function renderAreas(m) {
  const list = areaList(m);
  if (!list.length) return '';
  const sel = list.find(a => a.key === state.area) || list.find(a => a.left) || list[0];
  const withLeft = list.filter(a => a.left).length;
  let shown = state.areaAll ? list : list.filter(a => a.left).slice(0, matchMedia('(max-width: 640px)').matches ? 6 : 12);
  if (!shown.includes(sel)) shown = [...shown, sel];
  const chip = a => `<button type="button" class="area-chip${a.left ? '' : ' clear'}" data-area="${esc(a.name)}" aria-pressed="${a === sel}">
      <span class="ac-n">${esc(a.name)}</span>
      <span class="ac-c">${a.left ? `<b>${a.left}</b> left${a.ready ? ` · <i>${a.ready} now</i>` : ''}` : 'All done'}</span>
      <span class="ac-bar"><i style="width:${(100 * (a.total - a.left) / a.total).toFixed(1)}%"></i></span></button>`;
  const order = (x, y) => (CAT_ORDER[x.cat] - CAT_ORDER[y.cat]) || x.it.name.localeCompare(y.it.name);
  const safeFirst = steelSoul();
  const now = sel.things.filter(t => t.it.status !== true && t.it.ready)
    .sort((x, y) => (safeFirst ? danger(x.it) - danger(y.it) : 0) || order(x, y));
  const later = sel.things.filter(t => t.it.status !== true && !t.it.ready).sort(order);
  const done = state.filter === 'all' ? sel.things.filter(t => t.it.status === true).sort(order) : [];
  const group = (title, rows, note) => rows.length ? `<h3 class="sub-h">${title}<span class="sub-n">${rows.length}</span></h3>
      ${note ? `<p class="cat-note">${note}</p>` : ''}<ul class="items">${rows.map(areaRow).join('')}</ul>` : '';
  return `<section class="cat" id="area-pick"><div class="cat-head"><h2>By area</h2>
      <span class="tally"><b>${withLeft}</b> of ${list.length} areas still have something</span></div>
    <p class="cat-note">Pick an area to see everything you still need there, items, bosses and reelbugs, with what you can get right now first. Tap a place name anywhere on the page to come here.</p>
    <div class="area-pick" role="group" aria-label="Areas">${shown.map(chip).join('')}
      ${list.length > shown.length || state.areaAll ? `<button type="button" class="area-more" id="areaall">${state.areaAll ? 'Show fewer' : `All ${list.length} areas`}</button>` : ''}</div></section>
  <section class="cat area-detail" id="area-detail">
    <div class="area-head"><h2 class="area-name">${esc(sel.name)}</h2>
      <span class="tally">${sel.left ? `<b>${sel.left}</b> left · ` : ''}${sel.total - sel.left} of ${sel.total} done</span></div>
    <div class="bar big"><i style="width:${(100 * (sel.total - sel.left) / sel.total).toFixed(1)}%"></i></div>
    ${group('You can get these now', now, safeFirst && now.some(t => danger(t.it)) ? 'Safest first: in Steel Soul do the pickups before the fights.' : '')}
    ${group('Come back later', later, 'Each one says what it needs first.')}
    ${group('Already done', done)}
    ${!now.length && !later.length && !done.length ? '<p class="empty">Nothing left here. Pick another area, or choose Everything to see what you collected.</p>' : ''}
  </section>`;
}

function openArea(name, near) {
  state.area = normPlace(String(name || ''));
  try { localStorage.setItem('shk-area', state.area); } catch (e) {}
  if (state.q) { state.q = ''; $('#q').value = ''; closeSuggest(); }
  renderLedger(state.slots[state.active].model);
  showTab('areas');
  const d = $('#area-detail');
  if (d && !near) { d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true }); }
  if (d) d.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: near ? 'nearest' : 'start' });
}

/* ---------- shopping list ---------- */
// What rosary strings are worth when broken (from the wiki; Large is the Heavy Rosary Necklace, Huge_White the
// Pale one, Huge_Pearl the Pearl Cluster from the expansion).
const STRING_VALUE = { Rosary_Set_Frayed: 30, Rosary_Set_Small: 60, Rosary_Set_Medium: 120, Rosary_Set_Large: 220, Rosary_Set_Huge_White: 340, Rosary_Set_Huge_Pearl: 480 };
const STRING_NAME = { Rosary_Set_Frayed: 'Frayed Rosary String', Rosary_Set_Small: 'Rosary String', Rosary_Set_Medium: 'Rosary Necklace',
  Rosary_Set_Large: 'Heavy Rosary Necklace', Rosary_Set_Huge_White: 'Pale Rosary Necklace', Rosary_Set_Huge_Pearl: 'Pearl Cluster' };
const NAME_RE = "([A-Z][\\w’'-]*(?:\\s(?:the\\s)?[A-Z][\\w’'-]*)*)";
const RE_BUY = new RegExp(`\\bBuy (?:([A-Z][\\w’' ]*?) )?from ${NAME_RE}(?: in [^.:]*?)?(?: for |: )(\\d+)`);
const RE_BUY_IT = new RegExp(`\\bBuy it for (\\d+) rosaries from ${NAME_RE}`);
const RE_BUY_THE = new RegExp(`\\bbuy the ([^(]+?) \\((\\d+)\\) from ${NAME_RE}`);
const RE_STEP_BUY = new RegExp(`\\bbuy ([A-Z][\\w’' ]+?) from ${NAME_RE} \\((\\d+)\\)`);
const RE_STEP_PAY = new RegExp(`\\bto ${NAME_RE} with (\\d+) rosaries`);
const fmt = n => Number(n).toLocaleString('en-US');

// Required purchases for an item, read from its summary and guide steps ("Buy from Pebb for 300", "Buy from Forge
// Daughter: 140 rosaries + 1 Craftmetal", "buy Vintage Nectar from Creige (480)"), with the Act 3 seller if one takes over.
function purchasesOf(it) {
  const out = [], seen = new Set(), how = it.how || '';
  const add = (merchant, price, what, src, step) => {
    const k = merchant + '|' + price;
    if (seen.has(k)) return;
    seen.add(k);
    const cm = (src || '').match(/(\d+) Craftmetal/);
    out.push({ merchant, price: Number(price), what: (what || '').trim(), craftmetal: cm ? Number(cm[1]) : 0, step: !!step });
  };
  let m;
  if ((m = how.match(RE_BUY))) add(m[2], m[3], m[1], how.slice(m.index, m.index + m[0].length + 30));
  else if ((m = how.match(RE_BUY_IT))) add(m[2], m[1], '', how);
  else if ((m = how.match(RE_BUY_THE))) add(m[3], m[2], m[1], how);
  (it.guide ? it.guide.steps : []).forEach(st => {
    if (/\b(or|options?|sells one)\b/i.test(st)) return;      // other ways exist: not a must-buy
    let x;
    if ((x = st.match(RE_STEP_BUY))) add(x[2], x[3], x[1], st, true);
    if ((x = st.match(RE_STEP_PAY))) add(x[1], x[2], '', st, true);
  });
  const alt = /Act 3/.test(how) && how.match(/([A-Z][\w’']+) sells (?:it|one)\b([^.()]*)/);
  if (alt && out[0]) { const pr = (alt[2] || '').match(/for (\d+)/); out[0].alt = { merchant: alt[1], price: pr ? Number(pr[1]) : out[0].price }; }
  if (out[0] && /In Act 3 (?:it|they) lies?\b/.test(how)) out[0].act3Free = true;     // e.g. Weighted Belt: on Mort's body
  return out;
}

const SHOP_IDX = new WeakMap();
function shopList(m) {
  if (SHOP_IDX.has(m)) return SHOP_IDX.get(m);
  const act3 = m.c.flag('act3_wokeUp') || m.c.flag('blackThreadWorld');
  const entries = [];
  m.cats.forEach(k => k.items.forEach(it => purchasesOf(it).forEach(p => {
    if (act3 && p.act3Free) return;                  // a free pickup by then, not a purchase
    const use = act3 && p.alt ? { ...p, merchant: p.alt.merchant, price: p.alt.price, movedFrom: p.merchant } : p;
    entries.push({ ...use, it, done: it.status === true, ready: !!it.ready });
  })));
  const by = new Map();
  entries.forEach(e => { if (!by.has(e.merchant)) by.set(e.merchant, []); by.get(e.merchant).push(e); });
  const sum = list => list.reduce((t, e) => t + e.price, 0);
  const merchants = [...by.entries()].map(([name, list]) => {
    const todo = list.filter(e => !e.done), now = todo.filter(e => e.ready);
    const regions = {};
    list.filter(e => !e.step).forEach(e => regionsOf(e.it.area).slice(0, 1).filter(r => r !== name).forEach(r => { regions[r] = (regions[r] || 0) + 1; }));
    const home = Object.entries(regions).sort((a, b) => b[1] - a[1])[0];
    return { name, slug: 'shop-' + normPlace(name).replace(/[^a-z0-9]+/g, '-'), list, todo, now, left: sum(todo), nowSum: sum(now), home: home ? home[0] : '' };
  }).sort((a, b) => (b.nowSum - a.nowSum) || (b.left - a.left) || a.name.localeCompare(b.name));
  const todo = entries.filter(e => !e.done), now = todo.filter(e => e.ready);
  const strings = Object.keys(STRING_VALUE).map(k => [k, m.c.amount(k)]).filter(x => x[1] > 0);
  const out = {
    entries, merchants, act3, todo, now, need: sum(todo), needNow: sum(now),
    craft: todo.reduce((t, e) => t + e.craftmetal, 0),
    // the game still calls carried rosaries 'geo'
    carried: m.c.num('geo'), strings, stringValue: strings.reduce((t, [k, n]) => t + n * STRING_VALUE[k], 0),
  };
  out.have = out.carried + out.stringValue;
  SHOP_IDX.set(m, out);
  return out;
}

function renderShops(m) {
  const sh = shopList(m);
  if (!sh.entries.length) return '';
  const showDone = state.filter === 'all';
  const pct = (a, b) => (b ? Math.min(100, 100 * a / b) : 100).toFixed(1);
  const strTxt = sh.strings.length ? ` and ${sh.strings.map(([k, n]) => `${n} ${STRING_NAME[k]}${n > 1 ? 's' : ''}`).join(', ')} worth ${fmt(sh.stringValue)}` : '';
  const row = e => `<li class="buy${e.done ? ' done' : ''}${e.ready ? ' now' : ''}">
      <span class="mk" aria-hidden="true"></span>
      <div class="buy-main">${focusLink(e.it, e.it.name)}${e.what && e.what !== e.it.name ? ` <span class="rmeta">${esc(e.what)}</span>` : ''}
        ${e.craftmetal ? `<span class="chip">+ ${e.craftmetal} Craftmetal</span>` : ''}
        ${e.done ? '<div class="gate">Bought</div>' : gateLine(e.it)}
        ${e.act3Free && !e.done ? '<div class="req">Free in Act 3: it lies on the merchant’s body.</div>' : ''}
        ${e.movedFrom ? `<div class="req">In Act 3 ${esc(e.merchant)} sells this instead of ${esc(e.movedFrom)}.</div>` : e.alt && !e.done ? `<div class="req">In Act 3 ${esc(e.alt.merchant)} sells it${e.alt.price !== e.price ? ` for ${fmt(e.alt.price)}` : ''}.</div>` : ''}</div>
      <span class="price">${fmt(e.price)}</span></li>`;
  const card = mc => {
    const list = mc.list.filter(e => showDone || !e.done).sort((a, b) => (a.done - b.done) || (b.ready - a.ready) || (a.price - b.price));
    if (!list.length) return '';
    return `<div class="shop" id="${mc.slug}"><div class="shop-head"><h3>${esc(mc.name)}</h3>
        <span class="shop-sum">${mc.todo.length ? `<b>${fmt(mc.left)}</b> for ${mc.todo.length}` : 'All bought'}</span></div>
      ${mc.home ? placeTag(mc.home, true) : ''}
      ${mc.nowSum && mc.nowSum !== mc.left ? `<p class="fd">${fmt(mc.nowSum)} of that you can buy now.</p>` : ''}
      <ul class="buys">${list.map(row).join('')}</ul></div>`;
  };
  return `<section class="cat" id="shopping"><div class="cat-head"><h2>Shopping list</h2>
      <span class="tally"><b>${sh.todo.length}</b> things to buy · ${fmt(sh.need)} rosaries</span></div>
    <div class="wallet">
      ${!sh.todo.length ? `<div class="w-big"><b>All bought</b><span>Every must-buy item on the list is yours</span></div>
        <div class="w-bar"><p class="fd">You carry <b>${fmt(sh.carried)}</b> rosaries${strTxt}: ${fmt(sh.have)} in all.</p></div>`
      : `<div class="w-big"><b>${fmt(sh.now.length ? sh.needNow : sh.need)}</b><span>${sh.now.length
          ? `rosaries buys the ${sh.now.length} ${sh.now.length === 1 ? 'thing' : 'things'} you can get now`
          : 'rosaries for the whole list. Nothing on it can be bought yet'}</span></div>
      <div class="w-bar"><div class="bar big"><i style="width:${pct(sh.have, sh.now.length ? sh.needNow : sh.need)}%"></i></div>
        <p class="fd">You carry <b>${fmt(sh.carried)}</b> rosaries${strTxt}: ${fmt(sh.have)} in all.
          ${sh.now.length ? (sh.have >= sh.needNow ? 'Enough for everything you can buy now.' : `${fmt(sh.needNow - sh.have)} short for all of it.`)
            : 'Each item below says what opens it.'}
          ${sh.now.length && sh.need > sh.needNow ? `${fmt(sh.need)} for everything on the list.` : ''}${sh.craft ? ` The list also needs ${sh.craft} Craftmetal; you have ${m.c.amount('Tool Metal')}.` : ''}</p></div>`}
    </div>
    <p class="cat-note">Must-buy items for completion, with prices from the guides. Things with another way to get them (a key you can find, a repair you can do yourself) are left out. Tap a name for its full guide.</p>
    <div class="shops">${sh.merchants.map(card).join('')}</div></section>`;
}

function itemRow(it) {
  const st = it.status === true ? 'done' : it.status === false ? 'missing' : 'unknown';
  const chip = it.type ? `<span class="chip ${esc(it.type)}">${esc(TYPE_LABEL[it.type] || it.type)}</span>` : '';
  const src = (it.source ? `<span class="chip">${esc(it.source)}</span>` : '')
    + (it.act === 3 ? '<span class="chip act">Act 3</span>' : '')
    + dangerChip(it)
    + (it.safe ? '<span class="chip blue">safe to lose</span>' : '')
    + (it.dlc ? '<span class="chip dlc">Pharloom Bay</span>' : '');
  if (it.cat === 'reelbugs') return reelbugRow(it, st);
  const actOnly = /^Act \d$/.test(it.area || '');
  return `<li class="item ${st}" id="${rowId(it)}" title="${st === 'unknown' ? 'The save does not record this one separately' : ''}">
    <span class="mk" aria-label="${st}"></span>
    <div><div class="nm">${esc(it.name)}${it.kindLabel ? `<span class="chip">${esc(it.kindLabel)}</span>` : ''}${chip}${src}${actOnly ? `<span class="chip">${esc(it.area)}</span>` : ''}</div>
      ${actOnly ? '' : placeTag(it.area)}
      ${gateLine(it)}
      ${it.how ? `<div class="how">${esc(it.how)}</div>` : ''}
      ${it.req ? `<div class="req">Needs: ${esc(it.req)}</div>` : ''}
      ${it.note ? `<div class="req">${esc(it.note)}</div>` : ''}
      ${it.warn ? `<div class="warn">${esc(it.warn)}</div>` : ''}
      ${guideBlock(it)}</div>
    <div class="where">${it.room ? `<code title="Room name in the game files">${esc(it.room)}</code>` : ''}${linkRow(it)}</div></li>`;
}

// A reelbug: rarity, lure, the game's own hint and the fishing spots where it bites most, with the odds from the
// game's spawn tables (internal spot names, e.g. "Bay Kelp Deep").
function reelbugRow(it, st) {
  const chips = (it.kindLabel ? `<span class="chip">${esc(it.kindLabel)}</span>` : '') + `<span class="chip t${it.tier}">${esc(TIER_LABEL[it.tier] || '')} · ${FISH_PAY[it.tier] || ''} rosaries</span>`
    + (it.lure ? `<span class="chip req">${esc(it.lure)} Lure</span>` : '')
    + (it.difficulty === 'Hard' ? '<span class="chip">hard to reel</span>' : '')
    + ((it.bait || []).length ? `<span class="chip blue">bait: ${esc(it.bait.join(', '))}</span>` : '');
  // Up to three places, best odds first: area, the exact water and the chance a catch there is this species.
  const spots = (it.spots || []).slice(0, 3).map(([g, p, area, place]) =>
    `<li><b>${Math.round(p)}%</b> ${area ? `<a class="sa" href="#areas" data-area="${esc(regionsOf(area)[0] || area)}">${esc(area)}</a>` : ''} ${esc(place || g)}</li>`).join('');
  const caught = it.status !== true && it.caught;
  return `<li class="item ${st}" id="${rowId(it)}">
    <span class="mk" aria-label="${st}"></span>
    <div><div class="nm">${esc(it.name)}${chips}</div>
      ${(it.spots || []).length ? '' : placeTag(it.area || it.region)}
      ${caught ? '<div class="gate ready">Caught: hand it in to Saltservant Scratch in Saltbreak Manor</div>' : gateLine(it)}
      ${it.how ? `<div class="how">${esc(it.how)}</div>` : ''}
      ${spots ? `<ul class="spots">${spots}</ul>` : ''}
      ${it.hint ? `<div class="req">Game’s hint: “${esc(it.hint)}”</div>` : ''}
      ${(it.repel || []).length ? `<div class="req">Takes off ${esc(it.repel.join(', '))} first: it makes this one bite slower.</div>` : ''}
      ${guideBlock(it)}</div>
    <div class="where">${linkRow(it)}</div></li>`;
}

/* ---------- wishes and fleas ---------- */
const WISH_GROUPS = [['Bellhart', 'Bellhart wishwall'], ['Songclave', 'Songclave wishwall'], ['Bone Bottom', 'Bone Bottom wishwall'],
  ['Pharloom Bay', 'Pharloom Bay wishwall'], ['person', 'From people you meet'], ['courier', 'Courier deliveries']];
const wishGroup = w => w.board || (w.type === 'Courier' ? 'courier' : 'person');
// The item a wish gives, when the tracker lists it (its guide names the wish).
function wishItem(m, w) {
  const items = m.cats.filter(k => k.pctMax > 0).flatMap(k => k.items);
  return items.find(i => (i.how || '').includes(w.name)) || null;
}

function wishRow(w) {
  const m = state.slots[state.active].model;
  const st = w.status ? 'done' : 'missing';
  const chips = `<span class="chip">${esc(w.type)}</span>` + (w.act === 3 ? '<span class="chip act">Act 3</span>' : '')
    + (w.dlc ? '<span class="chip dlc">Pharloom Bay</span>' : '') + (w.taken ? '<span class="chip yellow">taken</span>' : '') + dangerChip(w);
  const item = wishItem(m, w);
  const prog = !w.status && w.progress.length ? `<div class="wprog">${w.progress.map(t =>
    `<span class="${t.have >= t.count ? 'ok' : ''}">${esc(t.name)} <b>${t.have} / ${t.count}</b></span>`).join('')}</div>` : '';
  const reward = w.reward ? `<div class="wreward">Reward: <b>${esc(w.reward)}</b>${item ? ` · <a href="#${rowId(item)}" data-goto="${esc(rowId(item))}">counts toward completion${item.status === true ? ' (you have it)' : ''}</a>` : ''}</div>` : '';
  return `<li class="item ${st}" id="${rowId(w)}">
    <span class="mk" aria-label="${st}"></span>
    <div><div class="nm">${esc(w.name)}${chips}</div>
      ${w.area ? placeTag(w.area) : ''}
      ${w.status ? '' : w.taken && w.progress.length && w.progress.every(t => t.have >= t.count) ? '<div class="gate ready">Ready to hand in</div>' : w.taken ? '<div class="gate ready">Taken: in progress</div>' : w.afterMissing && w.afterMissing.length ? `<div class="gate locked">Opens after ${esc(w.afterMissing.join(', '))}</div>` : gateLine(w)}
      <div class="how">${esc(w.todo)}</div>
      ${prog}
      <div class="req">From ${esc(w.from)}${w.board ? ` · ${esc(w.board)} wishwall` : ''}</div>
      ${reward}</div>
    <div class="where"></div></li>`;
}

function fleaRow(f) {
  const st = f.status ? 'done' : 'missing';
  return `<li class="item ${st}" id="${rowId(f)}">
    <span class="mk" aria-label="${st}"></span>
    <div><div class="nm">${esc(f.name)}${f.named ? '<span class="chip">named flea</span>' : ''}${dangerChip(f)}</div>
      ${placeTag(f.area)}
      ${gateLine(f)}
      <div class="how">${esc(f.how)}</div>
      ${f.req ? `<div class="req">Needs: ${esc(f.req)}</div>` : ''}</div>
    <div class="where"></div></li>`;
}

function renderWishes(m) {
  const list = m.wishes || [];
  if (!list.length) return '';
  const done = list.filter(w => w.status).length, taken = list.filter(w => w.taken);
  const counting = list.filter(w => !w.status).map(w => [w, wishItem(m, w)]).filter(([, i]) => i && i.status !== true);
  const order = (a, b) => (b.taken - a.taken) || ((a.status === true) - (b.status === true)) || ((b.ready ? 1 : 0) - (a.ready ? 1 : 0)) || a.name.localeCompare(b.name);
  const groups = WISH_GROUPS.map(([g, title]) => {
    const rows = list.filter(w => wishGroup(w) === g && matches(w)).sort(order);
    return rows.length ? `<h3 class="sub-h">${esc(title)}<span class="sub-n">${list.filter(w => wishGroup(w) === g && w.status).length} / ${list.filter(w => wishGroup(w) === g).length}</span></h3>
      <ul class="items">${rows.map(wishRow).join('')}</ul>` : '';
  }).join('');
  return `<section class="cat" id="wishes-list"><div class="cat-head"><h2>Wishes</h2>
      <span class="tally"><b>${done}</b> / ${list.length} done${taken.length ? ` · ${taken.length} taken` : ''}</span></div>
    <p class="cat-note">Every wish in the game, from the wishwalls and from people you meet, read from the game’s own quest data. Taken wishes come first and show how many of each thing you have.${counting.length
      ? ` <b>${counting.length}</b> still give something that counts toward completion: ${counting.map(([w]) => esc(w.name)).join(', ')}.` : ''}</p>
    ${groups || '<p class="empty">No wishes left. Choose Everything to see the finished ones.</p>'}</section>`;
}

const FLEA_STEPS = [[5, 'Flea Brew', 'Caravan to Greymoor'], [12, 'Spool Fragment', 'to Blasted Steps'], [22, 'Tool Pouch', 'to the Pale Lake'], [30, 'Egg of Flealia', 'Festival of the Flea']];
function renderFleas(m) {
  const list = m.fleas || [];
  if (!list.length) return '';
  const n = list.filter(f => f.status).length;
  const marks = FLEA_STEPS.map(([at, what]) => `<li class="ms${n >= at ? ' got' : ''}" style="left:${(100 * at / 30).toFixed(1)}%"><span class="ms-dot"></span>
      <span class="ms-l">${at}<span class="ms-t"><br>${esc(what)}</span></span></li>`).join('');
  const next = FLEA_STEPS.find(([at]) => n < at);
  const areas = [...new Set(list.map(f => f.area))];
  const groups = areas.map(a => {
    const rows = list.filter(f => f.area === a && matches(f));
    return rows.length ? `<h3 class="sub-h">${esc(a)}<span class="sub-n">${list.filter(f => f.area === a && f.status).length} / ${list.filter(f => f.area === a).length}</span></h3>
      <ul class="items">${rows.sort((x, y) => (x.status === true) - (y.status === true) || ((y.ready ? 1 : 0) - (x.ready ? 1 : 0))).map(fleaRow).join('')}</ul>` : '';
  }).join('');
  return `<section class="cat" id="fleas-list"><div class="cat-head"><h2>Fleas</h2>
      <span class="tally"><b>${n}</b> / 30 rescued</span></div>
    <div class="fishhead"><div class="fh-num"><b>${n}</b><span>/ 30 rescued</span></div>
      <div class="fh-bar"><div class="bar big"><i style="width:${(100 * n / 30).toFixed(1)}%"></i></div><ul class="ms-list">${marks}</ul></div>
      <p class="fwait">${next ? `<b>${next[0] - n} more</b> for the ${esc(next[1])} from Fleamaster Mooshka (the caravan moves ${esc(next[2])}).` : 'All 30 rescued: Mooshka has the Egg of Flealia for you, and the Festival of the Flea is open in Act 3.'}
        ${n > 0 && n < 30 ? ' Once Vog is found she sells the places of the fleas you are still missing.' : ''}</p></div>
    <p class="cat-note">The Lost Fleas wish starts at the Flea Caravan in the Marrow. Three of the 30 are named: Kratt, Vog and the Huge Flea. Each row says where to look and what you need.</p>
    ${groups || '<p class="empty">All fleas rescued. Choose Everything to see them.</p>'}</section>`;
}

/* ---------- Hunter's Journal ---------- */
function journalRow(e) {
  const st = e.status ? 'done' : 'missing';
  const chips = (e.never ? '<span class="chip">not needed for True Hunter</span>' : '')
    + (e.steelOnly ? `<span class="chip req">${e.required ? 'needed in Steel Soul' : 'only needed in Steel Soul'}</span>` : '')
    + (e.always ? '<span class="chip">always in the journal</span>' : '');
  const left = Math.max(0, e.need - e.kills);
  return `<li class="item jrow ${st}${e.miss ? ' missed' : ''}" id="${rowId(e)}">
    <span class="mk" aria-label="${st}"></span>
    <div class="jbody">${journalPic(e)}<div>
      <div class="nm">${esc(e.name)}${chips}${e.miss ? '<span class="chip miss">missed</span>' : ''}</div>
      ${journalPlaces(e)}
      <div class="jprog"><span class="bar"><i style="width:${Math.min(100, 100 * e.kills / e.need).toFixed(1)}%"></i></span>
        <span><b>${e.kills}</b> / ${e.need} ${e.need === 1 ? 'kill' : 'kills'}${e.status ? ' · complete' : e.kills ? ` · ${left} to go` : ' · not recorded yet'}</span></div>
      ${e.how ? `<div class="how">${esc(e.how)}</div>` : ''}
      ${e.miss ? `<div class="warn">${esc(e.miss)}</div>` : ''}
      ${e.tip ? `<div class="gate ok">${esc(e.tip)}</div>` : ''}</div></div>
    <div class="where"><span class="jn">#${e.n}</span>
      <div class="links">${mapToggle(e.key, 'Map', e.spots.length)}${!e.spots.length && e.pd ? `<a class="lk map" href="https://pindrop.gg/hollow-knight-silksong/map?marker=${esc(e.pd)}" target="_blank" rel="noopener">Map ↗</a>` : ''}</div></div>
    ${state.maps.has(e.key) && e.spots.length ? mapPanel(e.key, journalSpots(e), { label: `Where ${e.name} lives`, pd: e.pd,
      legend: e.spots.some(x => x[3]) ? '<span class="map-legend"><i class="lg"></i>exact spot<i class="lg near"></i>entrance of a room not on the map</span>' : '',
      note: `Each dot is one ${e.name} where the game places it${e.spotsMore ? ` (the first ${e.spots.length} of ${e.spots.length + e.spotsMore})` : ''}. Rooms with one are highlighted; hover a dot or room for its name.${e.spots.some(x => x[3]) ? ' Some of its rooms are not on the game’s map (arenas, memories), so a hollow dot marks where you enter them.' : ''}` }) : ''}</li>`;
}

function renderJournal(m) {
  const list = m.journal || [];
  if (!list.length) return '';
  const rec = list.filter(e => e.kills > 0).length, req = list.filter(e => e.required), reqDone = req.filter(e => e.status).length;
  const done = list.filter(e => e.status).length;
  const close = list.filter(e => e.required && !e.status && e.kills > 0).sort((a, b) => (a.need - a.kills) - (b.need - b.kills));
  const rows = list.filter(matches);
  const sorted = state.jsort === 'left' ? [...rows].sort((a, b) => (a.status - b.status) || ((b.kills > 0) - (a.kills > 0)) || ((a.need - a.kills) - (b.need - b.kills)) || a.n - b.n) : rows;
  const keen = m.c.quest('Journal'), trueH = m.c.flag('nuuMementoAwarded');
  const marks = [[100, 'Keen Hunter', keen], [req.length, 'True Hunter', trueH]];
  return `<section class="cat" id="journal-list"><div class="cat-head"><h2>Hunter’s Journal</h2>
      <span class="tally"><b>${reqDone}</b> / ${req.length} required entries complete</span></div>
    <div class="fishhead jhead"><div class="fh-num"><b>${reqDone}</b><span>/ ${req.length} complete</span></div>
      <div class="fh-bar"><div class="bar big"><i style="width:${(100 * reqDone / Math.max(1, req.length)).toFixed(1)}%"></i></div></div>
      <div class="fh-stats">${marks.map(([n, t, ok]) => `<span class="fstat${ok ? ' ok' : ''}">${ok ? '✓' : '○'} ${t} <i>${t === 'Keen Hunter' ? (keen ? 'Nuu’s wish granted' : `${Math.min(rec, 100)} / 100 recorded${rec >= 100 ? ', ready to hand in to Nuu' : ' for Nuu’s wish'}`) : (trueH ? 'Hunter’s Memento received' : reqDone >= req.length ? 'all required entries complete: see Nuu for the Hunter’s Memento' : 'every required entry complete, then Nuu’s Hunter’s Memento')}</i></span>`).join('')}
        <span class="fstat"><i>${rec} recorded · ${done} complete in all</i></span></div>
      ${m.c.flag('nuuMementoAwarded') && reqDone < req.length ? `<p class="fwait">You already have the Hunter’s Memento (True Hunter). The ${req.length - reqDone} required entries still open came with a later update, mostly Pharloom Bay creatures, and only matter for a full journal now.</p>` : ''}
      ${close.length ? `<p class="fwait">Closest to complete: ${close.slice(0, 4).map(e => `<a href="#${rowId(e)}" data-goto="${esc(rowId(e))}">${esc(e.name)}</a> (${e.need - e.kills} to go)`).join(', ')}.</p>` : ''}</div>
    <div class="fishlist-head"><p class="cat-note">Every entry in the game’s own order with this save’s kills. An entry is complete at its kill count; the in-game journal fills in from your first kill.</p>
      <div class="seg" id="jsort" role="group" aria-label="Order">
        <button type="button" data-s="order" aria-pressed="${state.jsort === 'order'}">Journal order</button>
        <button type="button" data-s="left" aria-pressed="${state.jsort === 'left'}">Closest first</button></div></div>
    ${sorted.length ? `<ul class="items">${sorted.map(journalRow).join('')}</ul>` : '<p class="empty">Every entry complete. Choose Everything to see them.</p>'}</section>`;
}

/* ---------- Hunter's Journal extras ---------- */
// Entries the journal records only through one encounter rather than ordinary kills. Garmond & Zaza: the save gets
// a kill only for winning Garmond's friendly duel on the roof above the Whispering Vaults (scene Library_09, which
// checks metGarmond, garmondInLibrary, garmondLibraryOffered/Met/DefeatedHornet, garmondInEnclave and blackThreadWorld).
// The pair stop offering it once they settle in Songclave (after the Threefold Melody and the Fine Pins wish) and in Act 3.
const JOURNAL_SPECIAL = {
  Garmond_Zaza: (c, e) => {
    if (e.status) return { how: 'Recorded by winning Garmond’s friendly duel.' };
    const act3 = c.flag('blackThreadWorld') || c.flag('act3_wokeUp');
    const gone = act3 || c.flag('garmondInEnclave') || c.flag('garmondBlackThreadDefeated');
    return {
      how: 'Not a normal kill: this entry is recorded only by winning the friendly duel Garmond offers on the roof above the Whispering Vaults in Act 2 (open the roof shortcut to get there). Losing it costs nothing, even in Steel Soul.',
      miss: gone ? (act3 ? 'Missed on this save: the duel is no longer offered in Act 3, so this entry can’t be recorded any more.'
        : 'Missed on this save: Garmond and Zaza have settled in Songclave and no longer duel.') : '',
      tip: gone ? '' : c.flag('garmondLibraryOffered') ? 'Garmond has offered the duel: go back up and win it.'
        : !c.flag('metGarmond') ? 'Talk to Garmond whenever you meet him: if you never speak to him he may not wait for you on the roof.'
        : 'Do it before getting the Threefold Melody and finishing the Fine Pins wish, after which they settle in Songclave.',
    };
  },
  Garmond: (c, e) => ({ how: e.status ? 'Defeated in Act 3.' : 'Fought once in Act 3, for the wish Hero’s Call.' }),
};
const WIKI_IMG = 'https://cdn.wikimg.net/en/hkwiki/images/';
function journalPic(e) {
  if (!e.img) return '<span class="jpic none" aria-hidden="true"></span>';
  const file = e.img.split('/').pop();
  return `<img class="jpic" src="${WIKI_IMG}thumb/${esc(e.img)}/60px-${esc(file)}" srcset="${WIKI_IMG}${esc(e.img)} 2x" width="52" height="52" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'jpic none'}))">`;
}
function journalPlaces(e) {
  if (!e.places.length) return '';
  return `<div class="place sm jpl">${e.places.map(r => `<a class="pl-r" href="#areas" data-area="${esc(r)}" title="Everything in ${esc(r)}">${esc(r)}</a>`).join('')}${e.more ? `<span class="pl-d">+${e.more} more</span>` : ''}</div>`;
}

/* ---------- the game's own map, drawn from its room outlines ---------- */
// MAPROOMS.rooms: {Room: [centre x, centre y, width, height, region index]} from the pause map (Game_Map_Hornet);
// spots are placed the way the game places Hornet on it (GameMap.GetMapPosition).
const MAPD = typeof MAPROOMS !== 'undefined' ? MAPROOMS : null;
let mapAll = null;
function mapBounds() {
  if (!mapAll) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const r of Object.values(MAPD.rooms)) {
      x0 = Math.min(x0, r[0] - r[2] / 2); x1 = Math.max(x1, r[0] + r[2] / 2); y0 = Math.min(y0, r[1] - r[3] / 2); y1 = Math.max(y1, r[1] + r[3] / 2);
    }
    mapAll = [x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5];
  }
  return mapAll;
}
// MAPART: the pause map drawn from the game's own room sprites (tools/make_map_tiles.py): one low-detail image of the
// whole map plus 512 px tiles at two sharper levels, placed in the same map units as the rooms and spots.
const MAPA = typeof MAPART !== 'undefined' ? MAPART : null;
if (MAPA) MAPA.levels.forEach(l => { l.set = new Set(l.have); });
function mapArt(x0, y0, x1, y1, pxw) {
  if (!MAPA) return '';
  const [X0, Y0, X1, Y1] = MAPA.bounds;
  let out = `<image href="${MAPA.low}" x="${X0}" y="${-Y1}" width="${(X1 - X0).toFixed(4)}" height="${(Y1 - Y0).toFixed(4)}" preserveAspectRatio="none"/>`;
  const need = pxw / (x1 - x0) * Math.min(2, devicePixelRatio || 1);   // screen pixels per map unit
  const li = need > 70 ? 1 : need > 30 ? 0 : -1;
  if (li >= 0) {
    const lv = MAPA.levels[li], t = MAPA.tile / lv.s;
    const c0 = Math.max(0, Math.floor((x0 - X0) / t)), c1 = Math.min(lv.cols - 1, Math.floor((x1 - X0) / t));
    const r0 = Math.max(0, Math.floor((Y1 - y1) / t)), r1 = Math.min(lv.rows - 1, Math.floor((Y1 - y0) / t));
    if ((c1 - c0 + 1) * (r1 - r0 + 1) <= 80) {
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        if (!lv.set.has(c + '_' + r)) continue;
        const tw = Math.min(MAPA.tile, lv.w - c * MAPA.tile) / lv.s, th = Math.min(MAPA.tile, lv.h - r * MAPA.tile) / lv.s;
        out += `<image href="${MAPA.base}${li + 1}/${c}_${r}.webp?v=${MAPA.v}" x="${(X0 + c * t).toFixed(4)}" y="${(-Y1 + r * t).toFixed(4)}" width="${tw.toFixed(4)}" height="${th.toFixed(4)}" preserveAspectRatio="none"/>`;
      }
    }
  }
  return `<g class="art">${out}</g>`;
}
function regionOfRoom(room) {
  const r = MAPD && MAPD.rooms[room];
  return r && r[4] >= 0 ? MAPD.regions[r[4]][0] : '';
}
// A map box is 16:9 on the page; in full screen it takes the window's shape.
function mapAspect(key) {
  return state.mapBig === key ? Math.max(0.5, innerWidth * 0.94 / Math.max(220, innerHeight * 0.94 - 120)) : 16 / 9;
}
function shapeView(cx, cy, w, h, aspect) {
  if (w / h < aspect) w = h * aspect; else h = w / aspect;
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
}
function wholeView(aspect) {
  const [x0, y0, x1, y1] = mapBounds();
  return shapeView((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, aspect);
}
// the spots with some of the map around them
function fitView(spots, aspect) {
  if (!spots.length) return wholeView(aspect);
  const xs = spots.map(s => s.x), ys = spots.map(s => s.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = Math.max(1.6, 0.18 * Math.max(x1 - x0, y1 - y0));
  return shapeView((x0 + x1) / 2, (y0 + y1) / 2, Math.max(x1 - x0 + 2 * pad, 9), Math.max(y1 - y0 + 2 * pad, 9 / aspect), aspect);
}
// keep the view on the map and between a room or two wide and a bit more than the whole map
function clampView(v) {
  const [X0, Y0, X1, Y1] = mapBounds();
  let w = v[2] - v[0], h = v[3] - v[1];
  const aspect = w / h, maxW = Math.max(X1 - X0, (Y1 - Y0) * aspect) * 1.3, minW = 1.2;
  const f = w > maxW ? maxW / w : w < minW ? minW / w : 1;
  w *= f; h *= f;
  const cx = Math.min(X1, Math.max(X0, (v[0] + v[2]) / 2)), cy = Math.min(Y1, Math.max(Y0, (v[1] + v[3]) / 2));
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
}
// spots: [{x, y, cls, title}]. Opens on the spots; dragging and zooming change state.mapView for that map.
function miniMap(spots, label, key) {
  if (!MAPD) return '';
  const [x0, y0, x1, y1] = (key && state.mapView.get(key)) || fitView(spots, mapAspect(key));
  const prev = key && document.querySelector(`svg.minimap[data-mapkey="${CSS.escape(key)}"]`);
  const pxw = (prev && prev.getBoundingClientRect().width) || (state.mapBig === key ? innerWidth * 0.94 : Math.min(innerWidth, 1000));
  const w = x1 - x0, h = y1 - y0, u = Math.max(w, h);
  const hot = new Set(spots.map(s => s.room).filter(Boolean));
  const rects = Object.entries(MAPD.rooms).filter(([, r]) => r[0] + r[2] / 2 > x0 && r[0] - r[2] / 2 < x1 && r[1] + r[3] / 2 > y0 && r[1] - r[3] / 2 < y1)
    .map(([n, r]) => `<rect${hot.has(n) ? ' class="hot"' : ''} x="${(r[0] - r[2] / 2).toFixed(3)}" y="${(-r[1] - r[3] / 2).toFixed(3)}" width="${r[2]}" height="${r[3]}"><title>${esc(n)}</title></rect>`).join('');
  const ppu = Math.max(pxw / w, 1);   // screen pixels per map unit: labels and dots keep one size on screen at any zoom
  const fs = (pxw < 500 ? 11.5 : 13.5) / ppu;
  const labels = MAPD.regions.filter(([, x, y]) => x > x0 && x < x1 && y > y0 && y < y1)
    .map(([n, x, y]) => `<text x="${x}" y="${-y}" font-size="${fs.toFixed(3)}">${esc(n)}</text>`).join('');
  const r = (pxw < 500 ? 5 : 6) / ppu;
  const named = ppu > 30;   // close enough in: write names next to the dots that have one
  const dots = spots.map(s => `<g class="sp ${s.cls || ''}"${s.goto ? ` data-goto-row="${esc(s.goto)}"` : ''}><circle class="halo" cx="${s.x}" cy="${-s.y}" r="${(r * 2.1).toFixed(3)}"/><circle cx="${s.x}" cy="${-s.y}" r="${r.toFixed(3)}"/><title>${esc(s.title || '')}</title></g>`).join('')
    + (named ? spots.filter(s => s.label).map(s => `<text class="splabel" x="${(s.x + r * 1.9).toFixed(3)}" y="${(-s.y).toFixed(3)}" font-size="${(12 / ppu).toFixed(4)}">${esc(s.label)}</text>`).join('') : '');
  return `<svg class="minimap${MAPA ? ' has-art' : ''}" data-mapkey="${esc(key || '')}" data-view="${[x0, y0, x1, y1].map(v => v.toFixed(3)).join(',')}" viewBox="${x0.toFixed(3)} ${(-y1).toFixed(3)} ${w.toFixed(3)} ${h.toFixed(3)}" preserveAspectRatio="xMidYMid slice" tabindex="0" role="application" aria-label="${esc(label || 'Map')}. Drag to move, plus and minus or the mouse wheel to zoom, arrow keys to move.">
    ${mapArt(x0, y0, x1, y1, pxw)}<g class="rooms">${rects}</g><g class="rlabels">${labels}</g><g class="spots">${dots}</g></svg>`;
}
const mapStore = new Map();   // what each open map shows, to redraw it in place
function mapPanel(key, spots, opts = {}) {
  mapStore.set(key, { spots, opts });
  const big = state.mapBig === key;
  const byRoom = [];
  spots.forEach(s => { const g = byRoom.find(x => x.room === s.room); if (g) g.n++; else if (s.room) byRoom.push({ room: s.room, n: 1 }); });
  const k = esc(key);
  return `<div class="mapbox${big ? ' big' : ''}" data-mapfor="${k}"${big ? ' role="dialog" aria-modal="true" aria-label="Map, full screen"' : ''}>
    <div class="map-stage">
      ${miniMap(spots, opts.label, key)}
      <div class="map-ctl" role="group" aria-label="Map controls">
        <button type="button" data-mapact="in" data-key="${k}" title="Zoom in" aria-label="Zoom in">+</button>
        <button type="button" data-mapact="out" data-key="${k}" title="Zoom out" aria-label="Zoom out">−</button>
        <button type="button" data-mapact="fit" data-key="${k}" title="Back to the dots" aria-label="Back to the dots"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="7.5" fill="none"/></svg></button>
        <button type="button" data-mapact="whole" data-key="${k}" title="Whole map" aria-label="Whole map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14" fill="none"/></svg></button>
        <button type="button" data-mapact="big" data-key="${k}" title="${big ? 'Close full screen (Esc)' : 'Full screen'}" aria-label="${big ? 'Close full screen' : 'Full screen'}">${big ? '✕' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none"/></svg>'}</button>
      </div>
      <div class="map-hint" aria-hidden="true">Drag to move · ${matchMedia('(pointer: coarse)').matches ? 'pinch' : 'scroll'} to zoom</div>
    </div>
    <div class="map-foot">
      ${opts.legend || ''}
      ${opts.rooms === false ? '' : `<span class="map-rooms">${byRoom.slice(0, 12).map(g => `<span title="${esc(regionOfRoom(g.room))}">${esc(g.room)}${g.n > 1 ? ` ×${g.n}` : ''}</span>`).join('')}${byRoom.length > 12 ? `<span>+${byRoom.length - 12} more rooms</span>` : ''}</span>`}
      ${opts.pd ? `<a class="lk map" href="https://pindrop.gg/hollow-knight-silksong/map?marker=${esc(opts.pd)}" target="_blank" rel="noopener">PinDrop ↗</a>` : ''}
    </div>
    <p class="map-note">${esc(opts.note || 'Dots are where the game places them in each room, on the game’s own map.')}</p></div>`;
}

/* moving the map: drag, pinch, wheel (once the map is clicked, or in full screen), double-click, keys, buttons */
const mapSvg = key => document.querySelector(`svg.minimap[data-mapkey="${CSS.escape(key)}"]`);
const viewOf = svg => svg.dataset.view.split(',').map(Number);
function mapScale(svg, v) {   // screen pixels per map unit and the offsets of the shown area (slice)
  const b = svg.getBoundingClientRect(), w = v[2] - v[0], h = v[3] - v[1], sc = Math.max(b.width / w, b.height / h);
  return { b, sc, ox: (b.width - w * sc) / 2, oy: (b.height - h * sc) / 2 };
}
function setMapView(svg, v, redraw) {
  v = clampView(v);
  svg.setAttribute('viewBox', `${v[0].toFixed(4)} ${(-v[3]).toFixed(4)} ${(v[2] - v[0]).toFixed(4)} ${(v[3] - v[1]).toFixed(4)}`);
  svg.dataset.view = v.map(n => n.toFixed(4)).join(',');
  state.mapView.set(svg.dataset.mapkey, v);
  if (redraw) redrawMapSoon(svg.dataset.mapkey);
}
let mapRedrawT = 0;
const mapDrag = { key: '', pts: new Map(), anchor: [], view: null, moved: false, tap: null };
function redrawMapSoon(key, now) { clearTimeout(mapRedrawT); mapRedrawT = setTimeout(() => redrawMap(key), now ? 0 : 180); }
function redrawMap(key) {   // new tiles, dot and label sizes for the view
  if (mapDrag.pts.size) return redrawMapSoon(key);
  const svg = mapSvg(key), ent = mapStore.get(key);
  if (!svg || !ent) return;
  const focused = document.activeElement === svg;
  svg.outerHTML = miniMap(ent.spots, ent.opts.label, key);
  if (focused) mapSvg(key).focus({ preventScroll: true });
}
function zoomMap(svg, f, cx, cy) {   // f < 1 zooms in, around a screen point or the centre
  const v = viewOf(svg);
  let px = (v[0] + v[2]) / 2, py = (v[1] + v[3]) / 2;
  if (cx != null) { const m = mapScale(svg, v); px = v[0] + (cx - m.b.left - m.ox) / m.sc; py = v[3] - (cy - m.b.top - m.oy) / m.sc; }
  setMapView(svg, [px - (px - v[0]) * f, py - (py - v[1]) * f, px + (v[2] - px) * f, py + (v[3] - py) * f], true);
}
function flashMapHint(svg, text) {
  const h = svg.parentElement.querySelector('.map-hint');
  if (!h) return;
  h.textContent = text; h.classList.add('flash');
  clearTimeout(h._t); h._t = setTimeout(() => h.classList.remove('flash'), 1400);
}
function toggleBigMap(key) {
  const opening = state.mapBig !== key;
  if (state.mapBig && state.mapBig !== key) { const old = state.mapBig; state.mapBig = null; const e = mapStore.get(old), bx = document.querySelector(`.mapbox[data-mapfor="${CSS.escape(old)}"]`); if (e && bx) bx.outerHTML = mapPanel(old, e.spots, e.opts); }
  state.mapBig = opening ? key : null;
  const v = state.mapView.get(key);
  if (v) {   // keep the middle and the width, take the new shape
    const w = v[2] - v[0];
    state.mapView.set(key, shapeView((v[0] + v[2]) / 2, (v[1] + v[3]) / 2, w, w / mapAspect(key), mapAspect(key)));
  }
  document.body.classList.toggle('map-open', opening);
  const ent = mapStore.get(key), box = document.querySelector(`.mapbox[data-mapfor="${CSS.escape(key)}"]`);
  if (ent && box) box.outerHTML = mapPanel(key, ent.spots, ent.opts);
  requestAnimationFrame(() => { const s = mapSvg(key); if (s) { redrawMap(key); const n = mapSvg(key); if (n) n.focus({ preventScroll: true }); } });
}
function setupMaps() {
  document.addEventListener('pointerdown', e => {
    const svg = e.target.closest('svg.minimap[data-mapkey]');
    if (!svg || e.button > 0) return;
    if (mapDrag.key !== svg.dataset.mapkey) mapDrag.pts.clear();
    svg.focus({ preventScroll: true });
    try { svg.setPointerCapture(e.pointerId); } catch (err) {}
    mapDrag.key = svg.dataset.mapkey;
    mapDrag.pts.set(e.pointerId, [e.clientX, e.clientY]);
    mapDrag.anchor = [...mapDrag.pts.values()].map(p => [...p]);
    mapDrag.view = viewOf(svg);
    if (mapDrag.pts.size === 1) { mapDrag.moved = false; mapDrag.tap = e.target.closest('[data-goto-row]'); }
    svg.classList.add('grabbing');
  });
  document.addEventListener('pointermove', e => {
    if (!mapDrag.pts.has(e.pointerId)) return;
    const svg = mapSvg(mapDrag.key);
    if (!svg) return;
    mapDrag.pts.set(e.pointerId, [e.clientX, e.clientY]);
    const P = [...mapDrag.pts.values()], A = mapDrag.anchor, v = mapDrag.view, m = mapScale(svg, v);
    if (P.length === 1 && A.length === 1) {
      const dx = P[0][0] - A[0][0], dy = P[0][1] - A[0][1];
      if (Math.abs(dx) + Math.abs(dy) > 4) mapDrag.moved = true;
      if (mapDrag.moved) setMapView(svg, [v[0] - dx / m.sc, v[1] + dy / m.sc, v[2] - dx / m.sc, v[3] + dy / m.sc]);
    } else if (P.length >= 2 && A.length >= 2) {   // pinch: the map point under the fingers stays under them
      const d0 = Math.hypot(A[0][0] - A[1][0], A[0][1] - A[1][1]) || 1, d1 = Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]) || 1;
      const f = d0 / d1, w = (v[2] - v[0]) * f, h = (v[3] - v[1]) * f, nsc = m.sc / f;
      const ax = (A[0][0] + A[1][0]) / 2, ay = (A[0][1] + A[1][1]) / 2, bx = (P[0][0] + P[1][0]) / 2, by = (P[0][1] + P[1][1]) / 2;
      const px = v[0] + (ax - m.b.left - m.ox) / m.sc, py = v[3] - (ay - m.b.top - m.oy) / m.sc;
      const x0 = px - (bx - m.b.left - (m.b.width - w * nsc) / 2) / nsc, y1 = py + (by - m.b.top - (m.b.height - h * nsc) / 2) / nsc;
      mapDrag.moved = true;
      setMapView(svg, [x0, y1 - h, x0 + w, y1]);
    }
  });
  const end = e => {
    if (!mapDrag.pts.has(e.pointerId)) return;
    mapDrag.pts.delete(e.pointerId);
    const svg = mapSvg(mapDrag.key);
    if (mapDrag.pts.size) { mapDrag.anchor = [...mapDrag.pts.values()].map(p => [...p]); if (svg) mapDrag.view = viewOf(svg); return; }
    if (svg) svg.classList.remove('grabbing');
    if (mapDrag.moved) redrawMapSoon(mapDrag.key, true);
    else if (mapDrag.tap) {   // a tap on a dot that has a row: go to it
      const id = mapDrag.tap.dataset.gotoRow;
      mapDrag.tap = null;
      if (state.mapBig) toggleBigMap(state.mapBig);
      // the search's jump: it switches to Everything when the row is hidden by To do, and to the right tab
      const en = searchIndex(state.slots[state.active].model).find(x => x.target === id);
      if (en) goTo(en);
      else { const row = document.getElementById(id); if (row) { revealElement(row); row.classList.add('flash'); setTimeout(() => row.classList.remove('flash'), 1600); } }
    }
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  document.addEventListener('wheel', e => {
    const svg = e.target.closest('svg.minimap[data-mapkey]');
    if (!svg) return;
    if (document.activeElement !== svg && state.mapBig !== svg.dataset.mapkey) { flashMapHint(svg, 'Click the map first, then scroll to zoom'); return; }
    e.preventDefault();
    zoomMap(svg, Math.exp((e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0016), e.clientX, e.clientY);
  }, { passive: false });
  document.addEventListener('dblclick', e => {
    const svg = e.target.closest('svg.minimap[data-mapkey]');
    if (svg) { e.preventDefault(); zoomMap(svg, e.shiftKey ? 2 : 0.5, e.clientX, e.clientY); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && state.mapBig) { e.preventDefault(); toggleBigMap(state.mapBig); return; }
    const svg = e.target.closest && e.target.closest('svg.minimap[data-mapkey]');
    if (!svg || e.ctrlKey || e.metaKey || e.altKey) return;
    const v = viewOf(svg), w = v[2] - v[0], h = v[3] - v[1];
    const pan = { ArrowLeft: [-0.15 * w, 0], ArrowRight: [0.15 * w, 0], ArrowUp: [0, 0.15 * h], ArrowDown: [0, -0.15 * h] }[e.key];
    if (pan) { e.preventDefault(); setMapView(svg, [v[0] + pan[0], v[1] + pan[1], v[2] + pan[0], v[3] + pan[1]], true); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomMap(svg, 0.7); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomMap(svg, 1 / 0.7); }
    else if (e.key === '0') { e.preventDefault(); state.mapView.delete(svg.dataset.mapkey); redrawMap(svg.dataset.mapkey); }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mapact]');
    if (!b) return;
    const key = b.dataset.key, svg = mapSvg(key), act = b.dataset.mapact;
    if (!svg) return;
    if (act === 'in') zoomMap(svg, 0.6);
    else if (act === 'out') zoomMap(svg, 1 / 0.6);
    else if (act === 'fit') { state.mapView.delete(key); redrawMap(key); }
    else if (act === 'whole') setMapView(svg, wholeView(mapAspect(key)), true);
    else if (act === 'big') toggleBigMap(key);
  });
  addEventListener('resize', () => { if (state.mapBig) redrawMapSoon(state.mapBig); });
}
function journalSpots(e) {
  // a 4th value marks a room that is not on the game's map: the dot is its entrance (from PinDrop's pin)
  return e.spots.map(([room, x, y, near]) => ({ room, x, y, cls: near ? 'near' : '', near: !!near,
    title: `${e.name}: ${room}${regionOfRoom(room) ? ', ' + regionOfRoom(room) : ''}${near ? ' (room not on the game’s map: the dot is its entrance)' : ''}` }));
}
function mapToggle(key, label, has) {
  if (!has || !MAPD) return '';
  const open = state.maps.has(key);
  return `<button type="button" class="lk map" data-maptoggle="${esc(key)}" aria-expanded="${open}">${open ? 'Hide map' : label || 'Map'}</button>`;
}

/* ---------- bosses on the map ---------- */
// The exact spot from the boss's journal record in the boss's own region (a creature fought in several places, like
// Lace, has one spot per fight), else the boss's PinDrop pin (MAPROOMS.bossPins, the tracker's Map link).
const BOSS_JOURNAL = { 'Great Conchflies': 'Great Conchfly', 'Raging Conchfly': 'Great Conchfly', 'Moss Mother pair': 'Moss Mother', 'Savage Beastfly (second)': 'Savage Beastfly' };
function bossSpot(b, m) {
  const je = (m.journal || []).find(e => e.name === (BOSS_JOURNAL[b.name] || b.name));
  const reg = regionsOf(b.area || '')[0];
  const hit = je && je.spots.find(s => regionOfRoom(s[0]) === reg && !s[3]);
  const pin = MAPD && MAPD.bossPins && MAPD.bossPins[b.name];
  const s = hit || pin || (je && je.spots[0]);
  return s ? { room: s[0], x: s[1], y: s[2], near: !!s[3] } : null;
}
function bossMap(m) {
  if (!MAPD) return '';
  const spots = m.bosses.map(b => {
    const p = bossSpot(b, m);
    if (!p) return null;
    const st = b.status === true ? 'defeated' : b.ready ? 'you can fight it now' : `locked for now${b.missingNeeds && b.missingNeeds.length ? ': needs ' + b.missingNeeds.map(n => NEEDS[n] ? NEEDS[n].label : n).join(', ') : ''}`;
    return { ...p, cls: b.status === true ? 'done' : b.ready ? '' : 'dim', label: b.name, goto: rowId(b),
      title: `${b.name}, ${p.room}${regionOfRoom(p.room) ? ' (' + regionOfRoom(p.room) + ')' : ''}: ${st}${p.near ? '. Its arena is not on the game’s map, so the dot is the way in.' : ''}` };
  }).filter(Boolean);
  const done = m.bosses.filter(b => b.status === true).length;
  return mapPanel('bosses:all', spots, { label: 'Where every boss is fought', rooms: false,
    legend: `<span class="map-legend"><i class="lg done"></i>defeated (${done})<i class="lg"></i>can fight now (${m.bosses.filter(b => b.status !== true && b.ready).length})<i class="lg dim"></i>locked for now (${m.bosses.filter(b => b.status !== true && !b.ready).length})</span>`,
    note: `Every boss where you fight it, Pharloom Bay included (${spots.length} of ${m.bosses.length}). Zoom in to see their names; tap a dot to go to that boss. Arenas that are not on the game’s map show the way in.` });
}

/* ---------- Void Masses ---------- */
function voidRow(v) {
  const st = v.status ? 'done' : v.absent ? 'unknown' : 'missing';
  const chips = (v.styx ? `<span class="chip">${v.absent ? 'not in Steel Soul' : 'Styx’s nest'}</span>` : '') + (v.status || v.absent ? '' : dangerChip(v));
  return `<li class="item ${st}" id="${rowId(v)}">
    <span class="mk" aria-label="${st}"></span>
    <div><div class="nm">Void Mass${chips}</div>
      ${placeTag(v.area)}
      ${v.status || v.absent ? '' : gateLine(v)}
      <div class="how">${v.status ? 'Destroyed.' : v.absent ? 'Styx’s nest is already destroyed in Steel Soul, so this one never appears.'
        : !v.act3 ? 'Appears in this room in Act 3.' : v.seen ? 'You have been in this room in Act 3 and it is still there.' : 'You have not been in this room since Act 3 began.'}</div></div>
    <div class="where"><code title="Room name in the game files">${esc(v.room)}</code>
      <div class="links">${mapToggle(v.key, 'Map', !!v.spot)}</div></div>
    ${state.maps.has(v.key) && v.spot ? mapPanel(v.key, [{ x: v.spot[0], y: v.spot[1], room: v.room, cls: v.status ? 'done' : '', title: `Void Mass: ${v.room}` }], { label: 'Void Mass location', rooms: false,
      note: 'The dot is this Void Mass on the game’s own map.' }) : ''}</li>`;
}

function renderVoid(m) {
  const list = m.voids || [];
  if (!list.length) return '';
  const total = list.filter(v => !v.absent).length, done = list.filter(v => v.status).length;
  const act3 = m.c.flag('act3_wokeUp') || m.c.flag('blackThreadWorld');
  const je = (m.journal || []).find(e => e.key === 'journal:Black Thread Core');
  const wish = (m.wishes || []).find(w => w.name === 'Dark Hearts');
  const areas = [...new Set(list.map(v => v.area))];
  const groups = areas.map(a => {
    const all = list.filter(v => v.area === a && !v.absent);
    const rows = list.filter(v => v.area === a && matches(v) && !(state.filter === 'missing' && v.absent))
      .sort((x, y) => (x.status === true) - (y.status === true) || (y.seen - x.seen));
    return rows.length ? `<h3 class="sub-h">${esc(a)}<span class="sub-n">${all.filter(v => v.status).length} / ${all.length}</span></h3>
      <ul class="items">${rows.map(voidRow).join('')}</ul>` : '';
  }).join('');
  return `<section class="cat" id="void-list"><div class="cat-head"><h2>Void Masses</h2>
      <span class="tally"><b>${done}</b> / ${total} destroyed</span></div>
    <div class="fishhead"><div class="fh-num"><b>${done}</b><span>/ ${total} destroyed</span></div>
      <div class="fh-bar"><div class="bar big"><i style="width:${(100 * done / Math.max(1, total)).toFixed(1)}%"></i></div>
        <ul class="ms-list"><li class="ms${done >= 12 ? ' got' : ''}" style="left:${(100 * 12 / total).toFixed(1)}%"><span class="ms-dot"></span><span class="ms-l">12<span class="ms-t"><br>Dark Hearts</span></span></li></ul></div>
      <div class="fh-stats">
        <span class="fstat${wish && wish.status ? ' ok' : ''}">${wish && wish.status ? '✓' : '○'} Dark Hearts <i>${wish && wish.status ? 'wish granted (a Mask Shard)' : `destroy 12 for the Bellhart wish (a Mask Shard)${done >= 12 ? ': ready to hand in' : ''}`}</i></span>
        ${je ? `<span class="fstat${je.status ? ' ok' : ''}">${je.status ? '✓' : '○'} Journal entry <i>${je.kills} / ${je.need} kills</i></span>` : ''}</div>
      <p class="fwait">${act3 ? `${list.filter(v => !v.status && !v.absent && v.seen).length} you have already passed are still standing; ${list.filter(v => !v.seen && !v.absent).length} rooms you have not been in during Act 3.`
        : 'Void Masses only appear in Act 3. This save is not there yet, so nothing can be destroyed now.'}</p></div>
    ${MAPD && list.some(v => v.spot) ? mapPanel('void:all', list.filter(v => v.spot && !v.absent).map(v => ({ x: v.spot[0], y: v.spot[1], room: v.room, goto: rowId(v),
        cls: v.status ? 'done' : v.seen ? '' : 'dim', title: `Void Mass: ${v.room}, ${v.status ? 'destroyed' : v.seen ? 'still standing' : 'not seen yet'}` })), { label: 'All Void Masses', rooms: false,
        legend: '<span class="map-legend"><i class="lg"></i>still standing<i class="lg dim"></i>not seen in Act 3<i class="lg done"></i>destroyed</span>',
        note: 'Every Void Mass on the game’s own map. Drag to move, pinch or scroll (after clicking the map) to zoom; each row below also has its own closer map.' }) : ''}
    <p class="cat-note">All ${list.length} Void Masses from the game’s own rooms${m.perm === 1 ? ' (45 in Steel Soul, where Styx’s nest is already gone)' : ''}, grouped by the region the game’s map puts each room in, so a few border rooms sit under a neighbour. They do not come back once destroyed.</p>
    ${groups || '<p class="empty">All destroyed. Choose Everything to see them.</p>'}</section>`;
}

/* ---------- what to focus on next ---------- */
const CAT_ORDER = { abilities: 0, bosses: 1, crests: 2, hearts: 3, needle: 4, masks: 5, spools: 6, kits: 7, pouches: 8, relics: 9, tools: 10, bay: 11, reelbugs: 12, fleas: 13, wishes: 14, journal: 15, void: 16 };
const CAT_LABEL = { abilities: 'Ability', bosses: 'Boss', crests: 'Crest', hearts: 'Silk Heart', needle: 'Needle', masks: 'Mask Shard',
  spools: 'Spool Fragment', kits: 'Crafting Kit', pouches: 'Tool Pouch', relics: 'Relic', tools: 'Tool', bay: 'Pharloom Bay', reelbugs: 'Reelbug', fleas: 'Flea', wishes: 'Wish', journal: 'Journal entry', void: 'Void Mass' };

function focusLink(it, text) {
  return `<a class="jump" href="#${rowId(it)}" data-key="${esc(it.key)}">${esc(text || it.name)}</a>`;
}

function renderFocus(m) {
  const all = [...m.cats.flatMap(k => k.items), ...m.bosses.filter(b => b.req || b.heart)];
  const todo = all.filter(i => i.status === false && i.guide && i.cat !== 'reelbugs');
  if (!todo.length && !m.route.some(r => !r.status)) return renderSince(m);
  const cards = [];

  // 1. Next milestone on the main route
  if (m.route.length) {
    const next = m.route.find(r => !r.status);
    const done = m.route.filter(r => r.status).length;
    cards.push(`<div class="fcard"><h3>Next on the main route <span class="fcount">${done} / ${m.route.length}</span></h3>
      ${next ? `<p class="ft">${esc(next.title)}</p><p class="fd">${esc(next.what || '')}</p>` : '<p class="ft">Main route complete</p>'}
      <details class="route"${foldAttr('route')}><summary>See the whole route</summary><ol>${m.route.map(r =>
        `<li class="${r.status ? 'rdone' : r === next ? 'rnext' : ''}">${esc(r.title)}</li>`).join('')}</ol></details></div>`);
  }

  // 2. The ability that would open the most missing items
  const counts = {};
  todo.forEach(i => (i.missingNeeds || []).forEach(n => { counts[n] = (counts[n] || 0) + 1; }));
  const best = Object.entries(counts).filter(([n]) => !n.startsWith('act')).sort((a, b) => b[1] - a[1])[0];
  const act = ['act2', 'act3'].filter(n => counts[n]).map(n => `${counts[n]} ${counts[n] === 1 ? 'thing waits' : 'things wait'} for ${NEEDS[n].label}`);
  if (best || act.length) {
    const src = best && NEED_SOURCE[best[0]] && all.find(i => i.key === NEED_SOURCE[best[0]]);
    cards.push(`<div class="fcard"><h3>Biggest unlock</h3>
      ${best ? `<p class="ft">${esc(NEEDS[best[0]].label)}</p>
        <p class="fd">Opens the way to ${best[1]} more ${best[1] === 1 ? 'item' : 'items'} on your list.${src ? ` ${focusLink(src, src.cat === 'bosses' ? 'How to beat it' : 'How to get it')}` : ''}</p>` : ''}
      ${act.length ? `<p class="fd">${esc(act.join('. '))}.</p>` : ''}</div>`);
  }

  // 3. Missing things you can get right now, in a sensible order
  const whenN = i => ({ act1: 1, act2: 2, act3: 3 }[i.guide && i.guide.when] || 2);
  const steel = m.perm === 1;
  const ready = todo.filter(i => i.ready)
    .sort((a, b) => (steel ? (danger(a) - danger(b)) || (!POWER_CATS.includes(a.cat) - !POWER_CATS.includes(b.cat)) : 0)
      || (whenN(a) - whenN(b)) || (CAT_ORDER[a.cat] - CAT_ORDER[b.cat]));
  const readyLi = (i, chip) => `<li>${focusLink(i)}${CAT_LABEL[i.cat] && CAT_LABEL[i.cat] !== i.name ? `<span class="rmeta">${esc(CAT_LABEL[i.cat])}</span>` : ''}${chip === false ? '' : dangerChip(i)}${placeTag(i.area, true)}</li>`;
  if (ready.length && steel) {
    // Steel Soul: one plan in three steps, safest first, with what to grab before the first fight.
    const POWER = { masks: ['Mask Shard', 'Mask Shards'], spools: ['Spool Fragment', 'Spool Fragments'], hearts: ['Silk Heart', 'Silk Hearts'], needle: ['needle upgrade', 'needle upgrades'] };
    const tiers = [0, 1, 2].map(d => ready.filter(i => danger(i) === d));
    const power = Object.keys(POWER).map(k => [k, tiers[0].filter(i => i.cat === k).length]).filter(x => x[1]);
    const and = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
    const powerTxt = and(power.map(([k, n]) => `${n === 1 ? (k === 'needle' ? 'the' : 'a') : n} ${POWER[k][n === 1 ? 0 : 1]}`));
    const masks = m.c.num('maxHealthBase'), silk = m.c.num('silkMax'), nail = m.c.num('nailUpgrades');
    const TIER = [
      ['safe', 'Safe now', 'Pickups, shops, quests and memory fights. Nothing here can end the run.', 8],
      ['fight', 'Real fights', 'A death here ends the run. Do these once the safe list is empty.', 6],
      ['danger', 'Leave for last', 'The riskiest fights and rooms. Go in with every mask, silk spool and needle upgrade you can get.', 6],
    ];
    cards.push(`<div class="fcard wide plan"><h3>Safe-first plan for Steel Soul <span class="fcount">${ready.length} you can get now</span></h3>
      <p class="fd">You have ${masks} masks, ${silk} silk and needle upgrade ${nail} of 4.${power.length && (tiers[1].length || tiers[2].length)
        ? ` Before any fight, grab ${powerTxt} you can reach safely: more health, silk and damage make every fight safer.` : ''}</p>
      <ol class="tiers">${TIER.map(([cls, title, note, max], d) => tiers[d].length ? `<li class="tier ${cls}">
        <h4>${title} <span class="tier-n">${tiers[d].length}</span></h4><p class="fd">${note}</p>
        <ul class="ready">${tiers[d].slice(0, max).map(i => readyLi(i, false)).join('')}</ul>
        ${tiers[d].length > max ? `<p class="fd">…and ${tiers[d].length - max} more.</p>` : ''}</li>` : '').join('')}</ol></div>`);
  } else if (ready.length) {
    const shown = ready.slice(0, 10);
    cards.push(`<div class="fcard wide"><h3>You can get these now <span class="fcount">${ready.length}</span></h3>
      <ul class="ready">${shown.map(readyLi).join('')}</ul>
      ${ready.length > shown.length ? `<p class="fd">…and ${ready.length - shown.length} more. Rows marked “You can get this now” below.</p>` : ''}</div>`);
  }

  // 3b. Fishing (Pharloom Bay): handed in, caught but not handed in, and what can be fished for now
  const rk = m.cats.find(k => k.id === 'reelbugs');
  if (rk && (m.c.check(NEEDS.pharloom_bay.chk) || rk.count || rk.items.some(i => i.caught))) {
    const waiting = rk.items.filter(i => i.status !== true && i.caught);
    const canNow = rk.items.filter(i => i.status !== true && !i.caught && i.ready);
    const rod = all.find(i => i.key === 'bay:linecaster');
    cards.push(`<div class="fcard"><h3>Reelbugs <span class="fcount">${rk.count} / ${rk.max}</span></h3>
      <p class="ft">${waiting.length ? `<span class="nb">${waiting.length}</span> caught, not handed in yet` : `<span class="nb">${rk.count}</span> handed in`}</p>
      <p class="fd">${rod && rod.status !== true ? `Get the Linecaster first. ${focusLink(rod, 'How to get it')}`
        : `${canNow.length} more you can fish for now.`} <a href="#fishing">Fishing tab</a></p>
      ${waiting.length ? `<ul class="ready">${waiting.slice(0, 5).map(i => `<li>${focusLink(i)}<span class="rmeta">${esc(TIER_LABEL[i.tier])}</span></li>`).join('')}</ul>` : ''}</div>`);
  }

  // 3d. Shopping: what the things you can buy now cost, against what you carry
  const sh = shopList(m);
  if (sh.now.length) cards.push(`<div class="fcard"><h3>Shopping <span class="fcount">${sh.now.length} to buy now</span></h3>
      <p class="ft"><span class="nb">${fmt(sh.needNow)}</span> rosaries</p>
      <p class="fd">You carry ${fmt(sh.have)}${sh.stringValue ? ' with strings' : ''}: ${sh.have >= sh.needNow ? 'enough for all of it' : `${fmt(sh.needNow - sh.have)} short`}. <a href="#shops">Shopping list</a></p></div>`);

  // 3e. Hunter's Journal: the entries closest to complete
  const jl = m.journal || [], jreq = jl.filter(e => e.required), jclose = jreq.filter(e => !e.status && e.kills > 0).sort((a, b) => (a.need - a.kills) - (b.need - b.kills));
  if (jreq.length && jreq.some(e => !e.status)) cards.push(`<div class="fcard"><h3>Hunter’s Journal <span class="fcount">${jreq.filter(e => e.status).length} / ${jreq.length}</span></h3>
      <p class="ft">${jclose.length ? esc(jclose[0].name) : 'Keep hunting'}</p>
      <p class="fd">${jclose.length ? `${jclose[0].need - jclose[0].kills} more ${jclose[0].need - jclose[0].kills === 1 ? 'kill' : 'kills'} completes it${jclose.length > 1 ? `; ${jclose.length - 1} other recorded entries are partway` : ''}.` : 'Record new creatures to fill the journal.'} <a href="#journal">Journal tab</a></p></div>`);

  // 3c. The area with the most you can get right now
  const bestArea = areaList(m).find(a => a.ready);
  if (bestArea) cards.push(`<div class="fcard"><h3>Best area to visit <span class="fcount">${bestArea.ready} now</span></h3>
      <p class="ft"><a class="area-link" href="#areas" data-area="${esc(bestArea.name)}">${esc(bestArea.name)}</a></p>
      <p class="fd">${bestArea.ready} ${bestArea.ready === 1 ? 'thing' : 'things'} you can get there right now${bestArea.left > bestArea.ready ? `, ${bestArea.left - bestArea.ready} more for later` : ''}.
        <a href="#areas" data-area="${esc(bestArea.name)}">See the area</a></p></div>`);


  return `<section class="focus" id="focus">${renderSince(m)}<div class="cat-head"><h2>What to focus on next</h2>
    <span class="tally">Based on what this save has</span></div>
    <div class="fgrid flow">${cards.filter(c => !c.includes('fcard wide')).join('')}${cards.filter(c => c.includes('fcard wide')).join('')}</div></section>`;
}

function linkRow(it) {
  const a = [];
  if (it.map) a.push(`<a class="lk map" href="${esc(it.map)}" target="_blank" rel="noopener" aria-label="Show ${esc(it.name)} on the map">Map ↗</a>`);
  if (it.wiki) a.push(`<a class="lk" href="${esc(it.wiki)}" target="_blank" rel="noopener" aria-label="${esc(it.name)} on the wiki">Wiki ↗</a>`);
  return a.length ? `<div class="links">${a.join('')}</div>` : '';
}

/* ---------- tabs ---------- */
const TABS = [
  { id: 'next', label: 'Next steps', group: 'Plan' },
  { id: 'areas', label: 'By area', group: 'Plan' },
  { id: 'shops', label: 'Shops', group: 'Plan' },
  { id: 'collectibles', label: 'Collectibles', group: 'Completion', cats: ['masks', 'spools', 'hearts', 'needle', 'kits', 'pouches', 'abilities', 'crests', 'relics'] },
  { id: 'tools', label: 'Tools', cats: ['tools'], group: 'Completion' },
  { id: 'bosses', label: 'Bosses & endings', group: 'Completion' },
  { id: 'bay', label: 'Pharloom Bay', cats: ['bay'], group: 'Completion' },
  { id: 'fishing', label: 'Fishing', group: 'More' },
  { id: 'wishes', label: 'Wishes', group: 'More' },
  { id: 'fleas', label: 'Fleas', group: 'More' },
  { id: 'journal', label: 'Journal', group: 'More' },
  { id: 'void', label: 'Void Masses', group: 'More' },
  { id: 'achievements', label: 'Achievements', group: 'More' },
];
const TAB_OF_CAT = Object.fromEntries(TABS.flatMap(t => (t.cats || []).map(c => [c, t.id])));
try { const t = (location.hash || '').slice(1) || localStorage.getItem('shk-tab'); if (TABS.some(x => x.id === t)) state.tab = t; } catch (e) {}
state.tab = state.tab || 'next';
state.fishTier = 'all';
try { state.area = localStorage.getItem('shk-area') || ''; } catch (e) { state.area = ''; }
state.areaAll = false;
try { state.jsort = localStorage.getItem('shk-jsort') === 'left' ? 'left' : 'order'; } catch (e) { state.jsort = 'order'; }

function showTab(id, scroll) {
  if (!TABS.some(t => t.id === id)) return;
  state.tab = id;
  try { localStorage.setItem('shk-tab', id); } catch (e) {}
  try { if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id); } catch (e) { /* sandboxed frame */ }
  document.querySelectorAll('#tabs .tab').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === id));
  document.querySelectorAll('#sidenav .side-tab').forEach(b => b.setAttribute('aria-current', b.dataset.tab === id ? 'page' : 'false'));
  document.querySelectorAll('#ledger .tabpane').forEach(p => { p.hidden = !state.q && p.dataset.tab !== id; });
  updateCount();
  scrollTabIntoView();
  if (scroll) $('#tabs').scrollIntoView({ block: 'nearest' });
}
// Bring any element into view, switching to the tab that holds it first.
function revealElement(el) {
  const pane = el.closest('.tabpane');
  if (pane && pane.hidden) showTab(pane.dataset.tab);
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
// The tab row slides: arrows at its ends when it overflows, the mouse wheel and a drag scroll it sideways.
function tabArrows() {
  const bar = $('#tabs');
  if (!bar) return;
  const more = bar.scrollWidth > bar.clientWidth + 2;
  const atStart = bar.scrollLeft <= 2, atEnd = bar.scrollLeft + bar.clientWidth >= bar.scrollWidth - 2;
  $('#tabs-prev').hidden = !more || atStart;
  $('#tabs-next').hidden = !more || atEnd;
  bar.classList.toggle('fade-l', more && !atStart);
  bar.classList.toggle('fade-r', more && !atEnd);
}
// Go to the tab before or after the current one (swipes on phones).
function stepTab(d) {
  const i = TABS.findIndex(t => t.id === state.tab), n = TABS[i + d];
  if (!n) return;
  showTab(n.id);
  const bar = $('.tools-bar');
  if (bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: 'start' });
}
// Keep the selected tab visible in the sideways-scrolling tab bar (phones).
function scrollTabIntoView() {
  const bar = $('#tabs'), b = bar && bar.querySelector('.tab[aria-selected="true"]');
  if (b) {   // centre the open tab when it is out of view (on-screen boxes: the row sits inside the arrows' wrapper)
    const br = bar.getBoundingClientRect(), r = b.getBoundingClientRect();
    if (br.width && (r.left < br.left + 8 || r.right > br.right - 8)) bar.scrollTo({ left: bar.scrollLeft + (r.left + r.width / 2) - (br.left + br.width / 2), behavior: 'instant' });
  }
  tabArrows();
}
function updateCount() {
  const panes = [...document.querySelectorAll('#ledger .tabpane')].filter(p => !p.hidden);
  const n = panes.reduce((s, p) => s + p.querySelectorAll('li.item, li.buy').length, 0);
  $('#count').classList.toggle('found', !!state.q);
  $('#count').textContent = state.q ? `${n} found` : state.tab === 'next' ? '' : state.filter === 'missing' ? `${n} left here` : `${n} shown`;
}

function catSection(k) {
  let body;
  if (k.id === 'tools') {
    body = ['skill', 'red', 'blue', 'yellow'].map(t => {
      const rows = k.items.filter(i => i.type === t && matches(i));
      return rows.length ? `<h3 class="sub-h">${esc(TYPE_GROUP[t])}</h3><ul class="items">${rows.map(itemRow).join('')}</ul>` : '';
    }).join('');
  } else {
    const rows = k.items.filter(matches);
    body = rows.length ? `<ul class="items">${rows.map(itemRow).join('')}</ul>` : '';
  }
  if (k.id === 'bay' && typeof GUIDE_EXTRA !== 'undefined' && !state.q) {
    const fold = (key, title) => { const x = GUIDE_EXTRA[key]; return x && x.steps ? `<details class="guide fold"${foldAttr('fold' + key)}><summary>${esc(title)}</summary><div class="gbody">
      <p>${esc(x.how || '')}</p><ol class="gsteps">${x.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div></details>` : ''; };
    body = fold('_access', 'How to reach Pharloom Bay') + fold('_seaswimmer', 'How to get the Seaswimmer') + (body || '');
  }
  if (!body) body = `<p class="empty">${k.full ? 'All collected.' : 'Nothing matches the filter.'}</p>`;
  return `<section class="cat" id="${k.id}"><div class="cat-head"><h2>${esc(k.title)}</h2>
    <span class="tally"><b>${k.count}</b> / ${k.max} ${esc(k.unit)} · ${Math.max(0, k.pct)} of ${k.pctMax}%</span></div>
    ${k.note ? `<p class="cat-note">${esc(k.note)}</p>` : ''}${body}</section>`;
}

const bossMatch = b => {
  if (state.filter === 'missing' && b.status === true) return false;
  if (!state.q) return true;
  const hay = [b.name, b.area, b.gives, b.note].join(' ').toLowerCase();
  return hit(hay);
};
const bossRow = b => itemRow({ ...b, how: b.gives, req: null, warn: b.risk ? b.note : null, note: b.risk ? null : b.note });

function renderLedger(m) {
  const panes = {};                              // tab id -> html
  const left = {};                               // tab id -> things still to do
  const add = (tab, html, todo) => { panes[tab] = (panes[tab] || '') + html; left[tab] = (left[tab] || 0) + (todo || 0); };
  const todo = items => items.filter(i => i.status !== true).length;

  for (const k of m.cats) if (TAB_OF_CAT[k.id]) add(TAB_OF_CAT[k.id], catSection(k), todo(k.items));

  // Bosses & endings (the Pharloom Bay bosses live on their own tab)
  const base = m.bosses.filter(b => !b.dlc), bay = m.bosses.filter(b => b.dlc);
  const reqN = base.filter(b => b.req), reqD = reqN.filter(b => b.status).length;
  const hearts = base.filter(b => b.heart && b.name !== 'Shrine Guardian Seth').filter(b => b.status).length;
  const mainRows = base.filter(b => !b.heart && bossMatch(b)), heartRows = base.filter(b => b.heart && bossMatch(b));
  add('bosses', `<section class="cat" id="bosses"><div class="cat-head"><h2>Bosses</h2>
    <span class="tally"><b>${reqD}</b> / ${reqN.length} required</span></div>
    <p class="cat-note">Bosses that give something that counts or stand in the way of the ending. In Steel Soul a death ends the run, except in memory fights. The tags mark which is which.</p>
    ${bossMap(m)}
    ${mainRows.length ? `<ul class="items">${mainRows.map(bossRow).join('')}</ul>` : `<p class="empty">All required bosses beaten.</p>`}
    <h3 class="sub-h">Old Hearts for the Everbloom: any 3 of 4 (${Math.min(hearts, 3)} / 3)</h3>
    ${heartRows.length ? `<ul class="items">${heartRows.map(bossRow).join('')}</ul>` : `<p class="empty">All beaten.</p>`}</section>`,
    todo(base));                                  // every boss still to beat on this tab (the tally above says how many are required)
  add('bosses', `<section class="cat" id="endings"><div class="cat-head"><h2>Endings</h2>
    <span class="tally">${ENDINGS.filter(e => m.endingsBits & e.bit).length} / ${ENDINGS.length} seen on this save</span></div>
    <p class="cat-note">${esc(ENDING_NOTE)}</p>
    <ul class="items">${ENDINGS.filter(e => matches({ name: e.name, how: e.how, status: !!(m.endingsBits & e.bit) })).map(e => itemRow({ ...withLinks('endings', e), status: !!(m.endingsBits & e.bit), area: e.act })).join('')}</ul></section>`,
    ENDINGS.filter(e => !(m.endingsBits & e.bit)).length);
  const bayRows = bay.filter(bossMatch);
  add('bay', `<section class="cat" id="baybosses"><div class="cat-head"><h2>Pharloom Bay bosses</h2>
    <span class="tally"><b>${bay.filter(b => b.status).length}</b> / ${bay.length} beaten · not part of completion</span></div>
    <p class="cat-note">The expansion’s fights. They don’t add to the percentage, but two of them give achievements and Plasmalax gives the Seaswimmer. All are real fights: a death ends a Steel Soul run.</p>
    ${bayRows.length ? `<ul class="items">${bayRows.map(bossRow).join('')}</ul>` : '<p class="empty">All beaten.</p>'}</section>`, todo(bay));

  const rk = m.cats.find(k => k.id === 'reelbugs');
  if (rk) add('fishing', renderFishing(m, rk), rk.max - rk.count);

  // Achievements
  const ach = (m.ach || []).filter(a => {
    if (state.filter === 'missing' && a.got) return false;
    if (!state.q) return true;
    const hay = [a.name, a.desc, a.prog].join(' ').toLowerCase();
    return hit(hay);
  });
  const rec = state.record;
  const achNote = rec
    ? `Ticks come from the game’s own record of what this Steam account has unlocked (${esc(rec.name)}, read at ${esc(rec.loadedAt)}${rec.handle ? ', watched live' : ''}). New unlocks pop up here once the game saves.`
    : 'Open <b>shared.dat</b> as well (same folder as your saves) to see what your account has really unlocked. Without it, ticks show what this save has done.';
  const achRow = a => {
    const chip = a.status === 'unlocked' ? '<span class="chip unl">Unlocked</span>'
      : a.status === 'earned' ? '<span class="chip yellow">Done on this save</span>' : '';
    const steel = a.id.startsWith('STEEL_SOUL') ? '<span class="chip req">Steel Soul</span>' : '';
    const bayc = a.id.startsWith('BAY_') ? '<span class="chip dlc">Pharloom Bay</span>' : '';
    const st = a.got ? 'done' : a.status === 'unknown' ? 'unknown' : 'missing';
    return `<li class="item ${st}${state.fresh.has(a.id) ? ' fresh' : ''}" id="ach-${a.id.toLowerCase()}">
      <span class="mk" aria-label="${st}"></span>
      <div><div class="nm">${esc(a.name)}${steel}${bayc}${chip}</div><div class="how">${esc(a.desc)}</div>
        ${a.prog && !a.got ? `<div class="req">${esc(a.prog)}</div>` : ''}
        ${a.status === 'unknown' ? '<div class="req">Only shared.dat can show this one.</div>' : ''}</div>
      <div class="where"></div></li>`;
  };
  const gotN = (m.ach || []).filter(a => a.got).length;
  add('achievements', `<section class="cat" id="achievements"><div class="cat-head"><h2>Achievements</h2>
    <span class="tally"><b>${gotN}</b> / ${(m.ach || []).length} ${rec ? 'unlocked' : 'done'}</span></div>
    <p class="cat-note">${achNote}</p>
    ${ach.length ? `<ul class="items">${ach.map(achRow).join('')}</ul>` : '<p class="empty">All unlocked.</p>'}</section>`,
    (m.ach || []).length - gotN);

  add('areas', state.q ? '' : renderAreas(m));
  add('wishes', renderWishes(m), (m.wishes || []).filter(w => !w.status).length);
  add('fleas', renderFleas(m), (m.fleas || []).filter(f => !f.status).length);
  add('journal', renderJournal(m), (m.journal || []).filter(e => e.required && !e.status).length);
  add('void', renderVoid(m), (m.voids || []).filter(v => !v.status && !v.absent).length);
  add('shops', state.q ? '' : renderShops(m), shopList(m).todo.length);
  add('next', state.q ? '' : (renderFocus(m) || '<p class="empty">Nothing left on the main route. Check the other tabs for anything still missing.</p>'));

  const ae = document.activeElement;
  let refocus = null;
  if (ae && ae !== document.body && (ae.closest('#ledger') || ae.closest('#tabs'))) {
    const tag = ae.tagName.toLowerCase() + (ae.classList[0] ? '.' + CSS.escape(ae.classList[0]) : '');
    const attr = ['data-area', 'data-tab', 'data-tier', 'data-key', 'data-goto'].find(x => ae.hasAttribute(x));
    refocus = ae.id ? '#' + CSS.escape(ae.id) : attr ? `${tag}[${attr}="${CSS.escape(ae.getAttribute(attr))}"]` : null;
  }
  $('#tabs').innerHTML = TABS.map(t => `<button class="tab" type="button" role="tab" data-tab="${t.id}" aria-selected="${t.id === state.tab}">${esc(t.label)}${left[t.id] ? `<span class="tab-n">${left[t.id]}</span>` : ''}</button>`).join('');
  $('#ledger').innerHTML = TABS.map(t => `<div class="tabpane" data-tab="${t.id}" role="tabpanel"${!state.q && t.id !== state.tab ? ' hidden' : ''}>${panes[t.id] || ''}</div>`).join('');
  if (refocus) { const el = document.querySelector(refocus); if (el) el.focus({ preventScroll: true }); }
  $('#tabs').classList.toggle('searching', !!state.q);
  // The same tabs as a list down the left on wide screens, in groups
  let lastGroup = '';
  $('#sidenav').innerHTML = TABS.map(t => {
    const head = t.group && t.group !== lastGroup ? `<span class="side-h">${esc(t.group)}</span>` : '';
    lastGroup = t.group || lastGroup;
    return `${head}<button class="side-tab" type="button" data-tab="${t.id}" aria-current="${t.id === state.tab ? 'page' : 'false'}">
      <span>${esc(t.label)}</span>${left[t.id] ? `<span class="tab-n">${left[t.id]}</span>` : ''}</button>`;
  }).join('');
  $('#sidenav').classList.toggle('searching', !!state.q);
  tabArrows();
  updateCount();
  scrollTabIntoView();
}

/* ---------- fishing ---------- */
const FISH_MILESTONES = [[12, 'Reeler’s Rite done'], [22, 'Lava Lure'], [36, 'Lifeblood Lure key'], [60, 'Reeler’s Memento']];
const FISH_PAY = [5, 8, 15];
// Which save flags show you have reached each fishing area (null = the save can't tell).
const FISH_AREA_GATE = {
  'Pharloom Bay': ['any', ['flag', 'visitedBayTown'], ['flag', 'bayIntroSequenceCompleted']],
  'Twin Isles': ['flag', 'visitedBayTwins'], 'Clambite Cove': ['flag', 'visitedBayClam'], 'Salty Shell': ['flag', 'visitedBayTavern'],
  'Sharpshoal Reef': ['any', ['flag', 'visitedBayReef'], ['flag', 'DiscoveredLocation_Reef']],
  'Scourer’s Fort': ['any', ['flag', 'visitedBayFort'], ['flag', 'DiscoveredLocation_Fort']],
  "Scourer's Fort": ['any', ['flag', 'visitedBayFort'], ['flag', 'DiscoveredLocation_Fort']],
  'Saltbreak Manor': ['any', ['flag', 'visitedBayMansion'], ['flag', 'DiscoveredLocation_Mansion']],
  'Gamorga': ['any', ['flag', 'visitedBayBlueIsland'], ['flag', 'DiscoveredLocation_Blue']],
  'Drowned Depths': ['any', ['flag', 'visitedKelpCaves'], ['flag', 'DiscoveredLocation_DeepCave']],
  'The Pillars': ['any', ['flag', 'visitedBayPillar'], ['flag', 'DiscoveredLocation_Pillars']],
  "Reelers' Raft": ['flag', 'DiscoveredLocation_Raft'], 'Open sea': ['flag', 'UnlockedBaySubmersible'],
  'Pale Lake': ['any', ['flag', 'visitedBayTown'], ['flag', 'bayIntroSequenceCompleted']],
};
const lureOk = (c, it) => it.lure === 'Lava' ? c.flag('hasLavaLure') : it.lure === 'Lifeblood' ? c.flag('HasLocketLure') : true;

function fishTips() {
  return [
    'The % on each spot is the chance that a catch there is that species, from the game’s own spawn tables. Junk catches are counted in, so real odds are a little better.',
    'Missed it? Each cast in the same session makes the species you haven’t caught there more likely (the game’s bad-luck protection).',
    'Cast into open water away from walls, or wear the Magnetite Dice, and bites come sooner. Small pools can run dry: move on to the next one.',
    'Bait tools make one species bite sooner: Deep Pearl for the plasmified ones, Volt Filament for Lady’s Veil and Plasmamor, Memory Crystal on Mount Fay, Druid’s Eyes for Mosspuggle, Weavelight for Servitor Lis. Wreath of Purity slows Scradlug down.',
    'Fish the Reelers’ Raft and Hatchery Rock’s high pool before you finish their wishes: both disappear afterwards.',
    'Reelbugs caught in Lost Verdania fade into silk and never count. Catch Greenleaf in the Memorium instead.',
  ];
}

function renderFishing(m, rk) {
  const c = m.c, n = rk.count;
  const rod = c.tool(['Linecaster']);
  const waiting = rk.items.filter(i => i.status !== true && i.caught);
  const pct = Math.min(100, 100 * n / 60);
  const marks = FISH_MILESTONES.map(([at, label]) => `<li class="ms${n >= at ? ' got' : ''}" style="left:${(100 * at / 60).toFixed(2)}%">
    <span class="ms-dot"></span><span class="ms-l"><b>${at}</b> <span class="ms-t">${esc(label)}</span></span></li>`).join('');
  const st = (ok, label, d) => `<span class="fstat ${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${esc(label)}${d ? ` <i>${esc(d)}</i>` : ''}</span>`;
  const head = `<div class="fishhead">
    <div class="fh-num"><b>${n}</b><span>/ 60 handed in</span></div>
    <div class="fh-bar"><div class="bar big"><i style="width:${pct.toFixed(1)}%"></i></div><ul class="ms-list">${marks}</ul></div>
    <div class="fh-stats">${st(rod, 'Linecaster')}${st(c.quest('Bay Linecaster'), 'Reeler’s Rite', n < 12 ? `at 12 (${12 - n} to go)` : '')}${st(c.flag('hasLavaLure'), 'Lava Lure', n < 22 ? `at 22 (${22 - n} to go)` : '')}${st(c.flag('HasLocketLure'), 'Lifeblood Lure', n < 36 ? `key at 36 (${36 - n} to go)` : '')}${st(c.flag('BayMansionAttendantGaveMemento'), 'Reeler’s Memento', n < 60 ? `at 60` : '')}</div>
    ${waiting.length ? `<p class="fwait"><b>${waiting.length} caught but not handed in:</b> ${waiting.map(i => esc(i.name)).join(', ')}. Bring them to Saltservant Scratch in Saltbreak Manor.</p>` : ''}</div>`;

  const fx = (typeof GUIDE_EXTRA !== 'undefined' && GUIDE_EXTRA._fishing) || {};
  const steps = [['Get the Linecaster', fx.linecaster], ['Cast and reel', fx.basics], ['Hand them in', fx.board], ['Lures', fx.lures], ['The Reeler’s Memento', fx.memento]]
    .filter(([, t]) => t).map(([h, t]) => `<li><b>${esc(h)}</b> ${esc(t)}</li>`).join('');
  const guide = state.q ? '' : `<div class="fishguide">
    <details class="guide fold"${foldAttr('fish-how', n === 0)}><summary>How to fish, step by step</summary><div class="gbody"><ol class="gsteps">${steps}</ol></div></details>
    <details class="guide fold"${foldAttr('fish-tips')}><summary>Tips for rare catches</summary><div class="gbody"><ul class="gsteps">${fishTips().map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></details></div>`;

  // Where to fish next: areas ranked by how many missing species you can catch there now.
  const areas = {};
  for (const it of rk.items) {
    if (it.status === true) continue;
    for (const [g, p, area, place] of it.spots || []) {
      const a = areas[area] || (areas[area] = { area, spec: new Map() });
      const prev = a.spec.get(it.key);
      if (!prev || p > prev.p) a.spec.set(it.key, { it, p, place });
    }
  }
  const gateOf = a => FISH_AREA_GATE[a] ? c.check(FISH_AREA_GATE[a]) : null;
  const ranked = Object.values(areas).map(a => {
    const list = [...a.spec.values()].sort((x, y) => y.p - x.p);
    const reached = gateOf(a.area);
    const now = list.filter(x => rod && lureOk(c, x.it) && reached !== false);
    return { ...a, list, reached, now };
  }).sort((x, y) => (y.now.length - x.now.length) || (y.list.length - x.list.length));
  const card = a => `<div class="fcard spot"><h3>${esc(a.area)} <span class="fcount">${a.now.length ? `${a.now.length} to catch now` : `${a.list.length} missing`}</span></h3>
    ${a.reached === false ? '<p class="fd">Not reached on this save yet.</p>' : ''}
    <ul class="ready">${a.list.slice(0, 6).map(x => `<li>${focusLink(x.it)}<span class="rmeta">${Math.round(x.p)}% · ${esc(x.place)}</span>
      ${x.it.lure ? `<span class="chip req">${esc(x.it.lure)}</span>` : ''}</li>`).join('')}</ul>
    ${a.list.length > 6 ? `<p class="fd">…and ${a.list.length - 6} more.</p>` : ''}</div>`;
  const planner = state.q || !ranked.length ? '' : `<h3 class="sub-h">Where to fish next</h3>
    <p class="cat-note">${rod ? 'Places ranked by how many of your missing reelbugs bite there right now (with your lures and the places you have reached).' : 'Get the Linecaster first. These are the places with the most species you still need.'}</p>
    <div class="fgrid spots">${ranked.slice(0, 6).map(card).join('')}</div>`;

  // Full list, grouped by the area where each one bites best
  const tierBtns = ['all', 0, 1, 2].map(t => `<button type="button" data-tier="${t}" aria-pressed="${String(state.fishTier) === String(t)}">${t === 'all' ? 'All' : TIER_LABEL[t]}</button>`).join('');
  const shown = rk.items.filter(i => matches(i) && (state.fishTier === 'all' || String(i.tier) === String(state.fishTier)));
  const bestArea = i => (i.spots && i.spots[0] && i.spots[0][2]) || i.region;
  const groups = [...new Set(rk.items.map(bestArea))].sort();
  const list = groups.map(g => {
    const rows = shown.filter(i => bestArea(i) === g);
    const all = rk.items.filter(i => bestArea(i) === g), d = all.filter(i => i.status === true).length;
    return rows.length ? `<h3 class="sub-h">${esc(g)} <span class="sub-n">${d} / ${all.length}</span></h3><ul class="items">${rows.map(itemRow).join('')}</ul>` : '';
  }).join('') || `<p class="empty">${rk.full ? 'All 60 handed in. Well done.' : 'Nothing matches the filter.'}</p>`;

  return `<section class="cat" id="fishing"><div class="cat-head"><h2>Fishing</h2>
    <span class="tally"><b>${n}</b> / 60 reelbugs handed in · not part of completion</span></div>
    ${head}${guide}${planner}
    <div class="fishlist-head"><h3 class="sub-h">All 60 reelbugs</h3><div class="seg" id="fishtier" role="group" aria-label="Rarity">${tierBtns}</div></div>
    <div id="reelbugs">${list}</div></section>`;
}

/* ---------- loading saves ---------- */
function prettyName(name, perm) {
  const m = /user(\d)/.exec(name);
  return m ? `Slot ${m[1]}` : name;
}

function addSlot(name, save, handle) {
  const model = evaluate(save);
  const slot = { name, label: prettyName(name), model, handle, lastMod: 0, loadedAt: new Date().toLocaleTimeString() };
  const i = state.slots.findIndex(s => s.name === name);
  if (i >= 0) state.slots[i] = slot; else state.slots.push(slot);
  return slot;
}

function pickBest() {
  let best = 0, score = -1;
  state.slots.forEach((s, i) => {
    const v = (s.model.perm === 1 ? 1e6 : s.model.perm === 2 ? 5e5 : 0) + s.model.hours;
    if (v > score) { score = v; best = i; }
  });
  state.active = best;
}

function showError(msg) {
  const b = $('#banner');
  b.hidden = false; b.className = 'banner err'; b.textContent = msg;
}
function showInfo(msg) {
  const b = $('#banner');
  b.hidden = false; b.className = 'banner'; b.textContent = msg;
}
function clearBanner() { $('#banner').hidden = true; }

// shared.dat holds the game's own record of achievements unlocked on this account.
function setRecord(name, obj, handle, lastMod) {
  const keys = new Set((obj.pairs || []).filter(p => String(p.Value) === '1').map(p => p.Key));
  state.record = { name, keys, handle: handle || null, lastMod: lastMod || 0, loadedAt: new Date().toLocaleTimeString() };
}

async function loadFileList(files, handles) {
  const errors = [];
  const fresh = [];
  const saves = [];
  let gotRecord = false;
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    if (!/\.(dat|json)$/i.test(f.name)) { errors.push(`${f.name}: pick userN.dat or shared.dat.`); continue; }
    try {
      const obj = SaveReader.read(await f.arrayBuffer());
      if (obj && Array.isArray(obj.pairs)) { setRecord(f.name, obj, handles ? handles[i] : null, f.lastModified); gotRecord = true; continue; }
      saves.push({ f, obj, handle: handles ? handles[i] : null });
    } catch (e) { errors.push(`${f.name}: ${e.message}`); }
  }
  if (saves.length && state.sample) { state.slots = []; state.sample = false; }
  for (const { f, obj, handle } of saves) {
    const s = addSlot(f.name, obj, handle);
    s.lastMod = f.lastModified;
    fresh.push(s);
  }
  const info = gotRecord && !saves.length && state.sample
    ? 'Achievements loaded from shared.dat. Now open your userN.dat too, to track a save.' : '';
  if (!state.slots.length) { loadSample(); }
  else {
    if (fresh.length) state.active = state.slots.indexOf(fresh[0]);
    if (fresh.length > 1) pickBest();
  }
  if (saves.length) $('#drop').open = false;
  if (errors.length) showError(errors.join(' ')); else if (info) showInfo(info); else clearBanner();
  render();
  startWatch();
}

const canPickHandles = 'showOpenFilePicker' in window && window.self === window.top;
const isMac = () => /Macintosh|Mac OS X/.test(navigator.userAgent);
async function pickHandles() {
  try {
    const hs = await window.showOpenFilePicker({ multiple: true, id: 'silksong-saves', startIn: 'documents' });
    const files = await Promise.all(hs.map(h => h.getFile()));
    HandleStore.save(hs);
    return loadFileList(files, hs);
  } catch (e) {
    if (e && e.name === 'AbortError') {
      // Chrome's "contains system files" refusal for ~/Library also lands here, looking like a cancel.
      if (isMac()) showInfo('If the browser said the folder “contains system files”: that is its rule for ~/Library on a Mac. Pick from the live copy in ~/Silksong Steel Heart Saves, or use Read once.');
      return;
    }
  }
  $('#file').click();
}
function openFiles() {
  // On a Mac, Chrome and Edge refuse to hand out files inside ~/Library, where the game saves. Offer the
  // helper's live copy (watchable) or a plain one-off read from the game's folder instead.
  if (canPickHandles && isMac()) {
    const p = $('#macpick');
    p.hidden = false;
    p.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    return;
  }
  if (canPickHandles) return pickHandles();
  $('#file').click();
}

function startWatch() {
  clearInterval(state.timer);
  if (!state.slots.some(s => s.handle) && !(state.record && state.record.handle)) return;
  state.timer = setInterval(async () => {
    let changed = false;
    for (const s of state.slots) {
      if (!s.handle) continue;
      try {
        const f = await s.handle.getFile();
        if (f.lastModified === s.lastMod) continue;
        const n = addSlot(s.name, SaveReader.read(await f.arrayBuffer()), s.handle);
        n.lastMod = f.lastModified; changed = true;
      } catch (e) { /* the game is mid-write; try again next tick */ }
    }
    const r = state.record;
    if (r && r.handle) {
      try {
        const f = await r.handle.getFile();
        if (f.lastModified !== r.lastMod) { setRecord(r.name, SaveReader.read(await f.arrayBuffer()), r.handle, f.lastModified); changed = true; }
      } catch (e) { /* mid-write */ }
    }
    if (changed) render();
  }, 2000);
}

function loadSample() {
  state.sample = true;
  state.slots = [];
  const s = { name: 'sample', label: 'Sample', model: evaluate(SAMPLE), handle: null, loadedAt: '' };
  state.slots.push(s); state.active = 0;
}

function copyText(btn) {
  const text = btn.previousElementSibling.textContent;
  const done = () => { const o = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => (btn.textContent = o), 1200); };
  try {
    navigator.clipboard.writeText(text).then(done, () => selectText(btn.previousElementSibling));
  } catch (e) { selectText(btn.previousElementSibling); }
}
function selectText(el) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }

/* ---------- remember the last picked save (Chrome / Edge) ---------- */
const HandleStore = {
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('steel-heart-tracker', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('handles');
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  },
  async save(handles) {
    try {
      const db = await this.open();
      db.transaction('handles', 'readwrite').objectStore('handles').put(handles, 'last');
      if (canPickHandles) setTimeout(reopenLabel, 50);
    } catch (e) { /* storage blocked: nothing to remember */ }
  },
  async load() {
    try {
      const db = await this.open();
      return await new Promise(res => {
        const r = db.transaction('handles').objectStore('handles').get('last');
        r.onsuccess = () => res(r.result || null); r.onerror = () => res(null);
      });
    } catch (e) { return null; }
  },
};

async function reopenLabel() {
  const hs = await HandleStore.load();
  const btn = $('#reopen');
  if (!hs || !hs.length) { btn.hidden = true; return; }
  btn.textContent = `Reopen ${hs.map(h => h.name).join(', ')}`;
  btn.hidden = false;
}
async function setupReopen() {
  if (!canPickHandles) return;
  await reopenLabel();
  $('#reopen').addEventListener('click', async () => {
    const hs = (await HandleStore.load()) || [];
    const ok = [];
    for (const h of hs) {
      try {
        let p = await h.queryPermission({ mode: 'read' });
        if (p !== 'granted') p = await h.requestPermission({ mode: 'read' });
        if (p === 'granted') ok.push(h);
      } catch (e) { /* file moved or permission refused */ }
    }
    if (!ok.length) { showError('Could not reopen the last save. Use Open save file to pick it again.'); return; }
    try {
      await loadFileList(await Promise.all(ok.map(h => h.getFile())), ok);
    } catch (e) { showError('The last save could not be read. Use Open save file to pick it again.'); }
  });
}

/* ---------- install as an app, open .dat files with it ---------- */
function setupApp() {
  const web = /^https?:$/.test(location.protocol);
  if (PWA && web && !document.querySelector('link[rel="manifest"]')) {
    const l = document.createElement('link');
    l.rel = 'manifest'; l.href = 'manifest.webmanifest';
    document.head.appendChild(l);
  }
  if (PWA && web) {
    if ('serviceWorker' in navigator) {
      // A page left open while playing keeps running the old version: say so when a new one takes over.
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) showUpdate(); });
      navigator.serviceWorker.register('sw.js').then(reg => {
        const check = () => reg.update().catch(() => {});
        setInterval(check, 30 * 60 * 1000);
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      }).catch(() => {});
    }
  }
  let deferred = null;
  const btn = $('#install');
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; btn.hidden = false; });
  window.addEventListener('appinstalled', () => { btn.hidden = true; });
  btn.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    try { await deferred.userChoice; } catch (e) {}
    deferred = null; btn.hidden = true;
  });
  const ua = navigator.userAgent;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const macSafari = /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg\/|OPR|Brave/.test(ua);
  if (PWA && web && macSafari && !standalone) $('#install-hint').hidden = false;
  // Opened from Finder / Explorer with "Open with > Steel Heart Tracker" (app installed from Chrome or Edge)
  if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async params => {
      if (!params.files || !params.files.length) return;
      HandleStore.save(params.files);
      await loadFileList(await Promise.all(params.files.map(h => h.getFile())), params.files);
    });
  }
  // Show this computer's save folder first
  if (/Macintosh|Mac OS X/.test(ua)) { const m = $('#path-mac'); m.parentNode.prepend(m); }
}

function init() {
  loadSample();
  if (matchMedia('(max-width: 640px)').matches) $('#counts').open = false;
  // Thread scale: show what a piece is worth on hover or keyboard focus; refit labels when the width changes.
  const showTip = e => { const st = e.target.closest && e.target.closest('.stitch'); const r = $('#readout');
    if (r) { r.textContent = st ? st.dataset.tip : SCALE_HINT; r.classList.toggle('on', !!st); } };
  $('#scale').addEventListener('mouseover', showTip);
  $('#scale').addEventListener('focusin', showTip);
  $('#scale').addEventListener('mouseleave', showTip);
  $('#scale').addEventListener('focusout', e => showTip({ target: e.relatedTarget && $('#scale').contains(e.relatedTarget) ? e.relatedTarget : document.body }));
  const scaleRO = new ResizeObserver(() => fitScale());
  scaleRO.observe($('#scale'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitScale());
  // "/" jumps to search, Esc clears it.
  if (matchMedia('(pointer: fine)').matches) $('#q').placeholder = 'Search, then Enter to jump (press / to start)';
  else if (matchMedia('(max-width: 640px)').matches) $('#q').placeholder = 'Search';
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault(); $('#q').focus(); $('#q').select();
  });
  $('#q').addEventListener('keydown', e => {
    const open = !$('#qlist').hidden;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!open && $('#q').value.trim()) renderSuggest(); else moveSuggest(e.key === 'ArrowDown' ? 1 : -1);
      e.preventDefault();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!$('#q').value.trim()) return;
      if (!sug.list.length && $('#q').value.trim()) sug.list = suggest($('#q').value.trim());
      if (sug.list.length) goTo(sug.list[Math.max(0, sug.active)]);
    } else if (e.key === 'Escape') {
      if (open) { e.preventDefault(); closeSuggest(); }
      else if ($('#q').value) { e.preventDefault(); $('#q').value = ''; $('#q').dispatchEvent(new Event('input')); closeSuggest(); }
    }
  });
  // Back to the top once the header is out of sight.
  const topIO = new IntersectionObserver(([en]) => { $('#totop').hidden = en.isIntersecting; });
  topIO.observe($('.head'));
  $('#totop').addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  $('#open').addEventListener('click', openFiles);
  $('#demo-open').addEventListener('click', openFiles);
  $('#demo-help').addEventListener('click', e => {
    e.preventDefault();
    $('#drop').open = true;
    $('#drop').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  });
  $('#mp-close').addEventListener('click', () => { $('#macpick').hidden = true; });
  $('#mp-live').addEventListener('click', () => { $('#macpick').hidden = true; pickHandles(); });
  $('#mp-once').addEventListener('click', () => { $('#macpick').hidden = true; $('#file').click(); });
  $('#file').addEventListener('change', e => { if (e.target.files.length) loadFileList(e.target.files); e.target.value = ''; });
  $('#slots').addEventListener('click', e => {
    const b = e.target.closest('.slot'); if (!b) return;
    state.active = +b.dataset.i; render();
  });
  document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', () => copyText(b)));
  document.querySelectorAll('#filter button').forEach(b => b.addEventListener('click', () => {
    state.filter = b.dataset.f;
    try { localStorage.setItem('shk-filter', state.filter); } catch (e) {}
    document.querySelectorAll('#filter button').forEach(x => x.setAttribute('aria-pressed', x === b));
    renderLedger(state.slots[state.active].model);
  }));
  document.querySelectorAll('#filter button').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === state.filter));
  $('#q').addEventListener('input', e => { state.q = e.target.value.trim(); renderLedger(state.slots[state.active].model); renderSuggest(); });
  $('#q').addEventListener('focus', () => { if ($('#q').value.trim()) renderSuggest(); });
  $('#q').addEventListener('blur', () => setTimeout(closeSuggest, 150));
  $('#qlist').addEventListener('mousedown', e => e.preventDefault());       // keep focus while clicking a suggestion
  $('#qlist').addEventListener('click', e => { const o = e.target.closest('.qopt'); if (o) goTo(sug.list[Number(o.dataset.i)]); });
  $('#qlist').addEventListener('mousemove', e => {
    const o = e.target.closest('.qopt');
    if (o && Number(o.dataset.i) !== sug.active) moveSuggest(Number(o.dataset.i) - sug.active);
  });
  const drop = $('#drop');
  ['dragenter', 'dragover'].forEach(t => document.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => document.addEventListener(t, e => { e.preventDefault(); if (t === 'drop' || !e.relatedTarget) drop.classList.remove('over'); }));
  document.addEventListener('drop', async e => {
    const dt = e.dataTransfer;
    if (!dt || !dt.files.length) return;
    const files = [...dt.files];
    // Chromium can hand over a file handle for a dropped file, so it can be watched live like a picked one.
    const items = [...(dt.items || [])].filter(i => i.kind === 'file');
    const pending = items.length && typeof items[0].getAsFileSystemHandle === 'function'
      ? items.map(i => { try { return i.getAsFileSystemHandle(); } catch (err) { return null; } }) : [];
    if (pending.length && pending.every(Boolean)) {
      try {
        const hs = (await Promise.all(pending)).filter(h => h && h.kind === 'file');
        if (hs.length === files.length) {
          HandleStore.save(hs);
          return loadFileList(await Promise.all(hs.map(h => h.getFile())), hs);
        }
      } catch (err) { /* not allowed here: read once instead */ }
    }
    loadFileList(files);
  });
  if (canPickHandles) $('#live-note').hidden = false;
  // Remember which guides are open across re-renders (filter, search, live updates)
  $('#ledger').addEventListener('toggle', e => {
    const d = e.target;
    if (!d.tagName || d.tagName !== 'DETAILS' || !d.dataset.key) return;
    if (d.open) { state.open.add(d.dataset.key); state.shut.delete(d.dataset.key); } else { state.open.delete(d.dataset.key); state.shut.add(d.dataset.key); }
  }, true);
  // "What to focus on" links: open that item's guide and scroll to it
  $('#ledger').addEventListener('click', e => {
    const a = e.target.closest('a.jump');
    if (!a) return;
    e.preventDefault();
    state.open.add(a.dataset.key);
    renderLedger(state.slots[state.active].model);
    const row = document.getElementById(a.getAttribute('href').slice(1));
    if (row) {
      const pane = row.closest('.tabpane');
      if (pane && pane.hidden) showTab(pane.dataset.tab);
      row.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      row.classList.add('flash');
      setTimeout(() => row.classList.remove('flash'), 1600);
    }
  });
  // Tabs: click, in-page links into another tab (side panel, focus cards), back/forward, fishing rarity filter
  let dragMoved = false;
  $('#tabs').addEventListener('click', e => { if (dragMoved) { dragMoved = false; return; } const b = e.target.closest('.tab'); if (b) showTab(b.dataset.tab); });
  $('#sidenav').addEventListener('click', e => {
    const b = e.target.closest('.side-tab');
    if (!b) return;
    showTab(b.dataset.tab);
    const main = $('.board-main');
    if (main.getBoundingClientRect().top < 0) main.scrollIntoView({ block: 'start' });
  });
  // Slide the tab row: arrows, mouse wheel, and drag with the mouse (touch screens scroll it natively)
  const tabsEl = $('#tabs');
  $('#tabs-prev').addEventListener('click', () => tabsEl.scrollBy({ left: -tabsEl.clientWidth * 0.7, behavior: 'smooth' }));
  $('#tabs-next').addEventListener('click', () => tabsEl.scrollBy({ left: tabsEl.clientWidth * 0.7, behavior: 'smooth' }));
  tabsEl.addEventListener('scroll', tabArrows, { passive: true });
  window.addEventListener('resize', tabArrows);
  tabsEl.addEventListener('wheel', e => {
    if (tabsEl.scrollWidth <= tabsEl.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    tabsEl.scrollBy({ left: e.deltaY, behavior: 'instant' });
  }, { passive: false });
  let drag = null;
  tabsEl.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) drag = { x: e.clientX, left: tabsEl.scrollLeft }; });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) { dragMoved = true; tabsEl.classList.add('dragging'); }
    if (dragMoved) tabsEl.scrollLeft = drag.left - dx;
  });
  window.addEventListener('pointerup', () => { if (drag) { drag = null; tabsEl.classList.remove('dragging'); setTimeout(() => { dragMoved = false; }, 0); } });
  // Swipe left or right on the page (touch screens) for the next or previous tab
  let touch = null;
  $('#ledger').addEventListener('touchstart', e => {
    const t = e.touches[0];
    touch = e.touches.length === 1 && !e.target.closest('input, textarea, select, .tabs, .track, pre, .scroll, .minimap') ? { x: t.clientX, y: t.clientY, at: Date.now() } : null;
  }, { passive: true });
  $('#ledger').addEventListener('touchend', e => {
    if (!touch) return;
    const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    if (Math.abs(dx) > 80 && Math.abs(dx) > 2 * Math.abs(dy) && Date.now() - touch.at < 700) stepTab(dx < 0 ? 1 : -1);
    touch = null;
  }, { passive: true });
  document.addEventListener('click', e => {
    const gt = e.target.closest('[data-goto]');
    if (gt) {
      e.preventDefault();
      const en = searchIndex(state.slots[state.active].model).find(x => x.target === gt.dataset.goto);
      if (en) goTo(en);
      return;
    }
    const ar = e.target.closest('[data-area]');
    if (ar) { e.preventDefault(); openArea(ar.dataset.area, ar.classList.contains('area-chip')); return; }
    if (e.target.closest('#areaall')) { state.areaAll = !state.areaAll; renderLedger(state.slots[state.active].model); return; }
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.classList.contains('jump')) return;
    const id = a.getAttribute('href').slice(1);
    if (TABS.some(t => t.id === id)) { e.preventDefault(); showTab(id, true); return; }
    const el = id && document.getElementById(id);
    if (el && el.closest('.tabpane')) { e.preventDefault(); revealElement(el); }
  });
  window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (TABS.some(t => t.id === id) && id !== state.tab) showTab(id); });
  $('#ledger').addEventListener('click', e => {
    const mt = e.target.closest('[data-maptoggle]');
    if (mt) {
      const key = mt.dataset.maptoggle;
      if (state.maps.has(key)) { state.maps.delete(key); if (state.mapBig === key) { state.mapBig = null; document.body.classList.remove('map-open'); } }
      else state.maps.add(key);
      state.mapView.delete(key);
      const y = mt.getBoundingClientRect().top;
      renderLedger(state.slots[state.active].model);
      const again = document.querySelector(`[data-maptoggle="${CSS.escape(key)}"]`);
      if (again) { window.scrollBy(0, again.getBoundingClientRect().top - y); again.focus({ preventScroll: true }); }
      return;
    }
    const j = e.target.closest('#jsort button');
    if (j) { state.jsort = j.dataset.s; try { localStorage.setItem('shk-jsort', state.jsort); } catch (err) {} renderLedger(state.slots[state.active].model); return; }
    const b = e.target.closest('#fishtier button');
    if (!b) return;
    state.fishTier = b.dataset.tier === 'all' ? 'all' : Number(b.dataset.tier);
    renderLedger(state.slots[state.active].model);
  });
  setupApp();
  setupReopen();
  setupMaps();
  render();
}
