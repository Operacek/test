'use strict';
/** Druhy terénu a nekonečná ložiska. Potřebuje ITEMS z predmety.js. */
// ---------- Terén ----------
/** hard: jaký vrták je potřeba. */
const TERRAIN = [
  null, { key: 'soil', item: 'clay', also: 'sand', chance: .4, hard: 0, name: 'Půda' }, { key: 'rock', item: 'rubble', chance: .55, hard: 1, name: 'Skála' }, { key: 'deep', item: 'rubble', chance: .75, hard: 1, name: 'Hlubinná skála', tough: 1.8 },
  { key: 'base', item: null, chance: 0, hard: 1, name: 'Základová deska', tough: 1.4 }, { key: 'wall', item: null, chance: 0, hard: 9, name: 'Zdivo Stavitelů' }, { key: 'bed', item: null, chance: 0, hard: 9, name: 'Jádro planety' },
  { key: 'coal', item: 'coal', hard: 1 }, { key: 'cu', item: 'ore_cu', hard: 1 }, { key: 'sn', item: 'ore_sn', hard: 1 }, { key: 'fe', item: 'ore_fe', hard: 1 }, { key: 'quartz', item: 'quartz', hard: 1 },
  { key: 'sulfur', item: 'sulfur', hard: 2 }, { key: 'ti', item: 'ore_ti', hard: 2, tough: 1.4 }, { key: 'li', item: 'ore_li', hard: 2, tough: 1.3 }, { key: 'w', item: 'ore_w', hard: 3, tough: 2.2 }, { key: 'pt', item: 'ore_pt', hard: 3, tough: 2.2 }, { key: 'exo', item: 'exo', hard: 3, tough: 2.8 },
];
const TID = Object.fromEntries(TERRAIN.map((t, i) => [t?.key, i]).filter(([k]) => k));
TERRAIN.forEach(t => { if (t && t.item && t.chance === undefined) { t.chance = 1; t.isOre = true; t.name = ITEMS[t.item].name; } });

// ---------- Nekonečná ložiska ----------
/** Vydatnost: název a kusů za minutu. Vzácnější suroviny vrt těží pomaleji, viz RARITY. */
const GRADES = [null, ['Chudé', 30], ['Běžné', 60], ['Bohaté', 120]];
const NODE_ITEM = { clay: 'clay', coal: 'coal', rubble: 'rubble', quartz: 'quartz', sulfur: 'sulfur', exo: 'exo' }, nodeItem = k => NODE_ITEM[k] || 'ore_' + k;
const NODE_COLOR = { clay: '#e09070', coal: '#8a90a0', rubble: '#c8b8a8', cu: '#ff9a5a', sn: '#e6eef4', fe: '#e0a088', quartz: '#ffffff', sulfur: '#ffe04a', ti: '#c8a8f0', li: '#ffe0b8', w: '#8fe0b8', pt: '#eafff0', exo: '#c070ff' };
