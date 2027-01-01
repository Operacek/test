'use strict';
/** Veškerý obsah hry na jednom místě: předměty, postupy, stroje, výzkum, planety, tvorové a úkoly. */

// ---------- Předměty ----------
const METAL_NAMES = { cu: ['měděná', 'měď'], sn: ['cínová', 'cín'], fe: ['železná', 'železo'], ti: ['titanová', 'titan'], w: ['wolframová', 'wolfram'], pt: ['platinová', 'platina'], li: ['lithiová', 'lithium'] };
const cap = s => s[0].toUpperCase() + s.slice(1);
const ITEMS = {};
const addItem = (key, name, group, text = '', more = {}) => { ITEMS[key] = { key, name, group, text, ...more }; };
for (const [k, [adj, noun]] of Object.entries(METAL_NAMES)) {
  addItem('ore_' + k, cap(adj) + ' ruda', 'raw', 'Přetav ji v peci, nebo ji nejdřív rozdrť: z jedné rudy budou dva ingoty.');
  addItem('cr_' + k, 'Drcená ' + noun, 'raw', 'Po vyprání z ní bude ještě o polovinu víc kovu.');
  addItem('pu_' + k, 'Čistý koncentrát: ' + noun, 'raw', 'Nejvyšší výtěžnost. Tři ingoty z jedné rudy.');
}
[
  ['rubble', 'Kamení', 'raw', 'Na první pec. Drtič z něj namele písek a dá se jím zasypávat.'], ['sand', 'Písek', 'raw', 'Taví se na sklo. Je v půdě, nebo ho drtič namele z kamení.'], ['clay', 'Jíl', 'raw', 'Vypaluje se na keramiku. Je v půdě a má vlastní ložiska.'], ['coal', 'Uhlí', 'raw', 'Palivo do pecí a parního generátoru.'],
  ['quartz', 'Křemen', 'raw', 'Z něj jsou křemíkové desky.'], ['sulfur', 'Síra', 'raw', 'Zdroj kyseliny. Hojná je na Pyře.'], ['exo', 'Prázdnit', 'raw', 'Krystal, který ohýbá světlo. Roste jen v Trhlině.'],
  ['biomass', 'Biomasa', 'raw', 'Z rostlin. Vaří se z ní pryskyřice.'], ['spore', 'Výtrusný plod', 'raw', 'Vypadává z tvorů. Hodí se na stimulant.'],
  ['water', 'Kapsle vody', 'fluid', 'Čerpá ji čerpadlo ponořené do vody.'], ['methane', 'Kapsle metanu', 'fluid', 'Jezera na Kryu. Na plasty a palivo.'], ['oxygen', 'Kapsle kyslíku', 'fluid', 'Skafandr si ji vezme sám, když dochází vzduch.'],
  ['acid', 'Kapsle kyseliny', 'fluid', 'Na baterie a leptání.'], ['helium', 'Helium-3', 'fluid', 'Odstředí se z měsíčního kamení na Selenu.'], ['fuel', 'Raketové palivo', 'fluid', 'Bez něj raketa neodstartuje.'], ['plasma', 'Plazmová kapsle', 'fluid', 'Palivo fúzního reaktoru.'],
  ['in_cu', 'Měděný ingot', 'part'], ['in_sn', 'Cínový ingot', 'part'], ['in_bz', 'Bronzový ingot', 'part', 'Tři díly mědi, jeden díl cínu.'], ['in_fe', 'Železný ingot', 'part'], ['in_st', 'Ocelový ingot', 'part', 'Taví se ve vysoké peci.'],
  ['in_ti', 'Titanový ingot', 'part'], ['in_w', 'Wolframový ingot', 'part'], ['in_pt', 'Platinový ingot', 'part'], ['in_li', 'Lithiový ingot', 'part'], ['in_hs', 'Hvězdná slitina', 'part', 'Vydrží teplotu hvězdy.'],
  ['pl_cu', 'Měděný plech', 'part'], ['pl_bz', 'Bronzový plech', 'part'], ['pl_fe', 'Železný plech', 'part'], ['pl_st', 'Ocelový plech', 'part'], ['pl_ti', 'Titanový plech', 'part'], ['pl_w', 'Wolframový plech', 'part'], ['pl_hs', 'Plech z hvězdné slitiny', 'part'],
  ['ge_bz', 'Bronzové kolo', 'part'], ['ge_fe', 'Železné kolo', 'part'], ['ge_st', 'Ocelové kolo', 'part'], ['ge_ti', 'Titanové kolo', 'part'],
  ['wire', 'Měděný drát', 'part'], ['cable', 'Izolovaný kabel', 'part'], ['pipe', 'Ocelová trubka', 'part'], ['glass', 'Tabule skla', 'part'], ['wafer', 'Křemíková deska', 'part'], ['plastic', 'Plastové pláty', 'part'], ['resin', 'Pryskyřice', 'part', 'Izolace. Uvaříš ji z biomasy.'], ['ceramic', 'Keramické dlaždice', 'part'],
  ['chip1', 'Obvod I', 'elec', 'Základní řízení. Nízké napětí.'], ['chip2', 'Obvod II', 'elec', 'Křemíkový procesor. Střední napětí.'], ['chip3', 'Obvod III', 'elec', 'Platinové spoje. Vysoké napětí.'], ['chip4', 'Obvod IV', 'elec', 'Počítá s prázdnitem. Extrémní napětí.'],
  ['motor', 'Elektromotor', 'elec'], ['coil', 'Cívka', 'elec'], ['lens', 'Čočka', 'elec'], ['cell', 'Lithiový článek', 'elec'], ['emitter', 'Zářič', 'elec'], ['shield', 'Tepelný štít', 'elec'], ['frame', 'Nosný rám', 'elec'],
  ['sci1', 'Vzorek mechaniky', 'sci'], ['sci2', 'Vzorek elektroniky', 'sci'], ['sci3', 'Vzorek kosmu', 'sci'], ['sci4', 'Vzorek extrémů', 'sci'], ['sci5', 'Vzorek prázdna', 'sci'],
  ['medkit', 'Lékárnička', 'gear', 'Doplní 60 zdraví.', { use: 'heal' }], ['stim', 'Stimulant', 'gear', 'Na 60 vteřin zrychlí pohyb i vrtání.', { use: 'stim' }],
  ['drill1', 'Paprskový vrták I', 'gear', 'Měď, cín, železo, uhlí, křemen.'], ['drill2', 'Paprskový vrták II', 'gear', 'Zvládne titan, síru a lithium.'], ['drill3', 'Paprskový vrták III', 'gear', 'Zvládne wolfram, platinu i prázdnit.'],
  ['gun1', 'Impulzní zbraň', 'gear', 'Obrana průzkumníka.'], ['gun2', 'Iontová zbraň', 'gear', 'Trojnásobná síla, průrazná.'], ['jet2', 'Tryskový batoh II', 'gear', 'Dvojnásobná výdrž.'], ['jet3', 'Tryskový batoh III', 'gear', 'Skoro trvalý let.'],
  ['suit2', 'Skafandr II', 'gear', 'Trojnásobná zásoba kyslíku.'], ['suit3', 'Skafandr III', 'gear', 'Chrání před žárem Pyry i mrazem Krya.'], ['suit4', 'Skafandr IV', 'gear', 'Ustojí tlak Thalassy i Trhlinu.'],
  ['relic', 'Relikvie', 'find', 'Dílo Stavitelů. V batohu ji prozkoumej, dá 10 bodů volného výzkumu.'], ['datacore', 'Datové jádro', 'find', 'Záznam Stavitelů. V batohu ho prozkoumej, dá 6 bodů volného výzkumu.'], ['guardcore', 'Jádro strážce', 'find', 'Bije v něm malé slunce.'],
  ['starframe', 'Kostra kovárny', 'star'], ['starlens', 'Hvězdná čočka', 'star'], ['starcore', 'Hvězdné jádro', 'star'],
].forEach(row => addItem(...row));

// ---------- Vzácnost ----------
/** Jedna stupnice pro celou hru: [název, barva, kolikrát rychleji či pomaleji těží vrt, počet běžných a bohatých ložisek]. */
const RARITY = [['Hojné', '#c9c2b6', 1, 3, 2], ['Běžné', '#9fe0b4', 1, 4, 2], ['Méně běžné', '#86cdf2', .75, 3, 1], ['Vzácné', '#c39bff', .5, 3, 1], ['Velmi vzácné', '#ffad42', .3, 2, 1], ['Legendární', '#ff7f9a', .2, 2, 1]];
Object.entries({ rubble: 0, sand: 0, clay: 0, coal: 0, biomass: 0, water: 0, ore_cu: 1, ore_fe: 1, ore_sn: 1, quartz: 2, sulfur: 2, spore: 2, methane: 2, ore_ti: 3, ore_li: 3, helium: 3, datacore: 3, ore_w: 4, ore_pt: 4, relic: 4, exo: 5, guardcore: 5 }).forEach(([k, n]) => { ITEMS[k].rare = n; });
const rarity = k => RARITY[ITEMS[k]?.rare] || null;

/** Co dá rostlina nebo skála na jedno pole své výšky. Dvakrát vyšší strom dá dvakrát tolik. */
const HARVEST = { f_fern: ['biomass', 1.7], f_kelp: ['biomass', 1.5], f_cap: ['biomass', 1.6], f_bush: ['biomass', 1.6], f_anem: ['biomass', 1.6], f_ice: ['biomass', .8], f_ember: ['biomass', .8], f_boulder: ['rubble', 2.8], f_spire: ['rubble', 1.6], f_crystal: ['quartz', .7], f_shard: ['exo', .2] };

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

// ---------- Výrobní postupy ----------
const RECIPES = [];
/** @param m stroj, který postup umí; hand = zvládne to i průzkumník v ruce */
const recipe = (m, out, from, time, more = {}) => { const id = more.id || Object.keys(out)[0] + (RECIPES.some(r => r.id === Object.keys(out)[0]) ? '_' + Object.keys(from)[0] : ''); RECIPES.push({ id, m, out, in: from, time, ...more }); };
for (const k of ['cu', 'sn', 'fe']) for (const s of ['ore_', 'cr_', 'pu_']) recipe('m_furnace', { ['in_' + k]: 1 }, { [s + k]: 1 }, s === 'pu_' ? 2 : 3);
recipe('m_furnace', { in_bz: 4 }, { in_cu: 3, in_sn: 1 }, 6);
recipe('m_furnace', { glass: 1 }, { sand: 2 }, 3);
recipe('m_furnace', { ceramic: 1 }, { clay: 2 }, 4);
recipe('m_blast', { in_st: 2 }, { in_fe: 2, coal: 1 }, 5);
for (const k of ['ti', 'w']) for (const s of ['ore_', 'cr_', 'pu_']) recipe('m_blast', { ['in_' + k]: 2 }, { [s + k]: 2, coal: 1 }, 8); // redukce uhlím
for (const s of ['ore_', 'cr_', 'pu_']) { recipe('m_blast', { in_pt: 1 }, { [s + 'pt']: 1 }, 6); recipe('m_chem', { in_li: 1 }, { [s + 'li']: 1 }, 4); } // lithium se získává elektrolýzou
recipe('m_blast', { wafer: 1 }, { quartz: 2, coal: 1 }, 5);
recipe('m_blast', { in_hs: 2 }, { in_ti: 2, in_w: 1, in_pt: 1, exo: 1 }, 10);
for (const k in METAL_NAMES) { recipe('m_crusher', { ['cr_' + k]: 2 }, { ['ore_' + k]: 1 }, 2.5); recipe('m_washer', { ['pu_' + k]: 3 }, { ['cr_' + k]: 2, water: 1 }, 3); }
recipe('m_crusher', { sand: 2 }, { rubble: 1 }, 2);
recipe('m_centri', { quartz: 1 }, { sand: 4 }, 4);
recipe('m_centri', { helium: 1 }, { rubble: 8 }, 6, { planet: 'selen' });
recipe('m_centri', { ore_sn: 1, ore_cu: 1 }, { rubble: 10 }, 6);
const asm = (out, from, time, hand = true) => recipe('m_assembler', out, from, time, { hand });
for (const k of ['cu', 'bz', 'fe', 'st', 'ti', 'w', 'hs']) asm({ ['pl_' + k]: 1 }, { ['in_' + k]: 1 }, 1);
for (const k of ['bz', 'fe', 'st', 'ti']) asm({ ['ge_' + k]: 1 }, { ['in_' + k]: 2 }, 1.5);
asm({ wire: 2 }, { in_cu: 1 }, 1); asm({ cable: 2 }, { wire: 3, resin: 1 }, 1.5); asm({ pipe: 1 }, { pl_st: 1 }, 1.5);
asm({ chip1: 1 }, { resin: 1, wire: 3, in_sn: 1 }, 3); asm({ motor: 1 }, { ge_fe: 1, wire: 4, pl_fe: 1 }, 3); asm({ coil: 1 }, { wire: 6, in_st: 1 }, 3); asm({ lens: 1 }, { glass: 2, pl_bz: 1 }, 3); asm({ frame: 1 }, { pl_st: 4, pipe: 2, ge_st: 1 }, 5);
asm({ chip2: 1 }, { chip1: 2, wafer: 1, cable: 2 }, 5, false); asm({ chip3: 1 }, { chip2: 2, plastic: 2, in_pt: 1 }, 8, false); asm({ chip4: 1 }, { chip3: 2, exo: 2, lens: 1 }, 12, false);
asm({ emitter: 1 }, { lens: 1, coil: 1, chip1: 1 }, 5); asm({ shield: 1 }, { ceramic: 4, pl_w: 1 }, 5); asm({ cell: 1 }, { in_li: 2, acid: 1, pl_st: 1 }, 5);
asm({ sci1: 1 }, { ge_bz: 1, pl_cu: 1 }, 4); asm({ sci2: 1 }, { chip1: 1, motor: 1 }, 6); asm({ sci3: 1 }, { chip2: 1, lens: 1, pl_ti: 2 }, 10); asm({ sci4: 1 }, { shield: 1, cell: 1, plastic: 2 }, 12); asm({ sci5: 1 }, { chip3: 1, exo: 2, plasma: 1 }, 16);
asm({ medkit: 1 }, { biomass: 4, glass: 1 }, 2); asm({ stim: 1 }, { spore: 2, glass: 1 }, 2);
asm({ drill2: 1 }, { motor: 2, chip1: 3, pl_st: 6, lens: 1 }, 8); asm({ drill3: 1 }, { emitter: 3, chip2: 4, pl_ti: 10, ge_ti: 3 }, 10); asm({ gun2: 1 }, { emitter: 2, chip2: 2, pl_ti: 6 }, 10);
asm({ jet2: 1 }, { motor: 2, pipe: 4, chip1: 2 }, 8); asm({ jet3: 1 }, { cell: 4, pl_ti: 8, chip3: 1 }, 10); asm({ suit2: 1 }, { glass: 4, pl_st: 4, resin: 8, pipe: 2 }, 10); asm({ suit3: 1 }, { ceramic: 12, pl_ti: 10, chip2: 2 }, 12); asm({ suit4: 1 }, { shield: 6, pl_w: 8, plastic: 10, chip2: 6 }, 14);
asm({ starframe: 1 }, { frame: 10, in_hs: 20, chip4: 2 }, 30, false); asm({ starlens: 1 }, { lens: 10, exo: 20, pl_hs: 10, emitter: 4 }, 30, false); asm({ starcore: 1 }, { plasma: 12, guardcore: 3, in_hs: 10 }, 30, false);
recipe('m_chem', { resin: 3 }, { biomass: 4 }, 3); recipe('hand', { resin: 1 }, { biomass: 2 }, 1.5, { hand: true, id: 'resin_hand' });
recipe('m_chem', { oxygen: 2 }, { water: 1 }, 3); recipe('m_chem', { acid: 2 }, { sulfur: 2, water: 1 }, 4); recipe('m_chem', { plastic: 2 }, { methane: 2 }, 4); recipe('m_chem', { plastic: 1 }, { biomass: 5, acid: 1 }, 5);
recipe('m_chem', { fuel: 1 }, { coal: 3, water: 1 }, 6); recipe('m_chem', { fuel: 3 }, { methane: 2, oxygen: 1 }, 5); recipe('m_chem', { plasma: 1 }, { helium: 2, in_li: 1 }, 8);
recipe('m_green', { biomass: 4 }, { water: 1 }, 8);
const RECIPE = Object.fromEntries(RECIPES.map(r => [r.id, r]));

// ---------- Stroje ----------
/** use/gen = příkon a výkon v kW, tier = napěťová úroveň. Stroje se staví rovnou ze surovin. */
const MACHINES = {
  m_furnace: { name: 'Kamenná pec', w: 2, h: 2, cost: { rubble: 12 }, fuel: true, text: 'Taví rudu na ingoty. Topí se uhlím nebo biomasou.' },
  m_chest: { name: 'Sklad', w: 2, h: 2, cost: { in_bz: 4 }, text: 'Pojme 2 000 kusů. Dopravník do něj ukládá, k sousednímu dopravníku zase vydává.' },
  m_belt: { name: 'Dopravník', w: 1, h: 1, cost: { in_fe: 1 }, gives: 2, text: 'Táhnutím položíš celou trasu, R ho otáčí. Vede i svisle.' },
  m_steam: { name: 'Parní generátor', w: 3, h: 2, cost: { pl_bz: 6, ge_bz: 2 }, gen: 60, fuel: true, text: 'Spaluje uhlí nebo biomasu a vyrábí 60 kW.' },
  m_pole: { name: 'Sloup vedení', w: 1, h: 3, cost: { in_cu: 1, in_fe: 1 }, text: 'Napájí stroje do 7 polí a spojí se se sloupy do 14 polí.' },
  m_drill: { name: 'Těžní vrt', w: 3, h: 3, cost: { ge_bz: 3, pl_fe: 4, wire: 2 }, use: 20, text: 'Staví se na rudné ložisko a těží z něj bez konce. Čím bohatší ložisko, tím rychleji.' },
  m_lab: { name: 'Laboratoř', w: 3, h: 3, cost: { glass: 6, ge_bz: 3, wire: 6 }, use: 20, text: 'Mění výzkumné vzorky na nové technologie.' },
  m_lamp: { name: 'Lampa', w: 1, h: 1, cost: { glass: 1, wire: 1 }, use: 1, light: [1.5, 1.15, .7], text: 'Rozsvítí okolí.' },
  m_sorter: { name: 'Třídič', w: 1, h: 1, cost: { in_fe: 2, chip1: 1 }, text: 'Zvolenou věc pustí rovně, ostatní do stran.' },
  m_crusher: { name: 'Drtič', w: 3, h: 3, cost: { ge_fe: 4, pl_fe: 6, motor: 1 }, use: 40, text: 'Z jedné rudy dvě drcené.' },
  m_assembler: { name: 'Montážní linka', w: 3, h: 3, cost: { ge_fe: 3, pl_fe: 6, chip1: 2, motor: 1 }, use: 40, text: 'Sama vyrábí zvolenou věc.' },
  m_chem: { name: 'Chemický reaktor', w: 3, h: 4, cost: { pl_fe: 8, glass: 4, chip1: 2 }, use: 50, text: 'Pryskyřice, kyslík, kyselina, plasty, palivo a elektrolýza lithia.' },
  m_turret: { name: 'Obranná věž', w: 2, h: 2, cost: { pl_fe: 6, ge_fe: 2, chip1: 1 }, use: 15, text: 'Střílí na nepřátele do 16 polí.' },
  m_radar: { name: 'Radar', w: 2, h: 3, cost: { pl_fe: 5, chip1: 2, motor: 1 }, use: 30, text: 'Postupně odkrývá mapu v širokém okolí a ukáže trosky a rudu.' },
  m_pump: { name: 'Čerpadlo', w: 2, h: 2, cost: { pl_fe: 6, motor: 1 }, use: 20, text: 'Postav ho do kapaliny nebo na její břeh. Plní kapsle vodou nebo metanem.' },
  m_blast: { name: 'Vysoká pec', w: 3, h: 4, cost: { ceramic: 12, pl_fe: 10, pl_bz: 6 }, use: 80, text: 'Ocel, titan, křemík a další těžké tavby.' },
  m_washer: { name: 'Pračka rudy', w: 3, h: 3, cost: { pl_st: 6, motor: 2, glass: 2 }, use: 50, text: 'Ze dvou drcených rud a vody tři čisté koncentráty.' },
  m_green: { name: 'Skleník', w: 3, h: 3, cost: { glass: 10, pl_fe: 4, chip1: 1 }, use: 30, light: [.3, .8, .45], text: 'Z vody pěstuje biomasu.' },
  m_solar: { name: 'Solární panel', w: 3, h: 2, cost: { wafer: 3, glass: 2, pl_st: 2, cable: 2 }, gen: 25, solar: true, text: 'Přes den až 25 kW, blíž ke hvězdě víc.' },
  m_battery: { name: 'Akumulátor', w: 2, h: 2, cost: { pl_st: 4, pl_cu: 6, in_sn: 4 }, store: 3000, text: 'Uloží přebytek 3 000 kJ a vrátí ho, když výkon nestačí.' },
  m_hab: { name: 'Obytný modul', w: 5, h: 3, cost: { pl_st: 10, glass: 4, cable: 6 }, use: 5, light: [1, .8, .5], text: 'Léčí, doplňuje kyslík a tady ožiješ.' },
  m_pad: { name: 'Startovní rampa', w: 7, h: 2, cost: { pl_st: 24, frame: 2, chip1: 6 }, text: 'Stojí na ní raketa. Kliknutím otevřeš hvězdnou mapu.' },
  m_centri: { name: 'Odstředivka', w: 3, h: 3, cost: { pl_st: 8, motor: 3, chip2: 1 }, use: 120, text: 'Odděluje helium-3 a stopové kovy z kamení.' },
  m_gas: { name: 'Plynová turbína', w: 3, h: 3, cost: { pl_ti: 8, coil: 3, chip2: 1 }, gen: 300, burns: { methane: 20, fuel: 30 }, text: 'Spaluje metan nebo palivo a dává 300 kW.' },
  m_cata: { name: 'Orbitální katapult', w: 3, h: 4, cost: { frame: 4, coil: 6, chip2: 4 }, use: 200, text: 'Posílá náklad na zvolenou planetu, kde stojí přijímač.' },
  m_receiver: { name: 'Přijímač nákladu', w: 3, h: 2, cost: { pl_ti: 6, chip2: 2, coil: 2 }, use: 30, text: 'Zachytává zásilky z katapultů a vydává je na dopravník.' },
  m_fusion: { name: 'Fúzní reaktor', w: 5, h: 4, cost: { frame: 8, coil: 12, chip3: 6, pl_w: 20 }, gen: 3000, burns: { plasma: 60 }, light: [1, .5, 1.4], text: 'Jedna plazmová kapsle vydrží minutu a dává 3 MW.' },
  m_forge: { name: 'Kovárna hvězd', w: 9, h: 7, cost: { starframe: 1, starlens: 1, pl_hs: 20, chip4: 4 }, use: 2500, light: [1.2, .8, 1.8], text: 'Vlož hvězdné jádro, přiveď 2 500 kW a zažehni nové slunce.' },
};
const START_MACHINES = ['m_furnace', 'm_chest', 'm_belt', 'm_steam', 'm_pole', 'm_drill', 'm_lab', 'm_lamp'];
for (const k in MACHINES) { for (const c in MACHINES[k].cost) if (!MACHINES[k].cost[c]) delete MACHINES[k].cost[c]; MACHINES[k].key = k; }
const FUELS = { coal: 24, biomass: 6 }; // sekund hoření

// ---------- Výzkum ----------
const TECHS = [
  ['crush', 'Drcení rud', { sci1: 6 }, [], ['m_crusher'], 'Z každé rudy dvakrát víc kovu.'],
  ['auto', 'Montážní linky', { sci1: 10 }, [], ['m_assembler', 'm_sorter'], 'Stroje začnou vyrábět díly samy.'],
  ['chem', 'Základy chemie', { sci1: 10 }, [], ['m_chem'], 'Pryskyřice bez vaření v ruce, později plasty a palivo.'],
  ['guard', 'Obrana základny', { sci1: 8 }, [], ['m_turret'], 'Hluk továrny láká místní zvířenu.'],
  ['radar', 'Dálkový průzkum', { sci1: 8 }, [], ['m_radar'], 'Odkryje mapu a najde trosky.'],
  ['bore', 'Hlubinné vrty', { sci1: 18, sci2: 12 }, ['crush'], [], 'Všechny těžní vrty těží dvakrát rychleji.'],
  ['fluid', 'Čerpání kapalin', { sci1: 12, sci2: 4 }, ['chem'], ['m_pump', 'm_green'], 'Voda a skleníky.'],
  ['steel', 'Ocelářství', { sci1: 14, sci2: 6 }, ['crush'], ['m_blast'], 'Vysoká pec na ocel a křemík.'],
  ['wash', 'Praní rud', { sci1: 14, sci2: 10 }, ['steel', 'fluid'], ['m_washer'], 'Z jedné rudy tři ingoty.'],
  ['tools', 'Lepší výstroj', { sci1: 12, sci2: 8 }, ['steel'], [], 'Vrták II, batoh II a skafandr II.', ['drill2', 'jet2', 'suit2']],
  ['home', 'Obytné moduly', { sci1: 12, sci2: 8 }, ['steel'], ['m_hab'], 'Bezpečí na cizích světech.'],
  ['sun', 'Sluneční energie', { sci1: 16, sci2: 12 }, ['steel'], ['m_solar', 'm_battery'], 'Elektřina bez kouře.'],
  ['rocket', 'Raketový program', { sci1: 24, sci2: 20 }, ['tools', 'fluid'], ['m_pad'], 'Cesta na měsíc Selen.', [], ['selen']],
  ['space', 'Meziplanetární lety', { sci2: 24, sci3: 12 }, ['rocket'], [], 'Otevře Kryos a Pyru, skafandr III.', ['suit3'], ['kryos', 'pyra']],
  ['centri', 'Odstředivky', { sci2: 16, sci3: 10 }, ['rocket'], ['m_centri'], 'Helium-3 z měsíčního prachu.'],
  ['cargo', 'Orbitální nákladní doprava', { sci2: 24, sci3: 16 }, ['rocket'], ['m_cata', 'm_receiver'], 'Automatické zásilky mezi planetami.'],
  ['gas', 'Plynové turbíny', { sci2: 20, sci3: 16 }, ['space'], ['m_gas'], '300 kW z metanu.'],
  ['laser', 'Zářiče', { sci2: 24, sci3: 20 }, ['space'], [], 'Vrták III a iontová zbraň.', ['drill3', 'gun2']],
  ['deep', 'Hlubinné světy', { sci3: 24, sci4: 16 }, ['laser'], [], 'Otevře oceánskou Thalassu, skafandr IV a batoh III.', ['suit4', 'jet3'], ['thalassa']],
  ['fusion', 'Jaderná fúze', { sci3: 30, sci4: 24 }, ['deep', 'centri'], ['m_fusion'], 'Tři megawatty z hrsti plazmy.'],
  ['rift', 'Trhlina', { sci3: 40, sci4: 30 }, ['deep'], [], 'Kurz k místu, kde zhasla hvězda.', [], ['void']],
  ['forge', 'Kovárna hvězd', { sci4: 40, sci5: 30 }, ['rift', 'fusion'], ['m_forge'], 'Poslední dílo Stavitelů. Teď je na tobě.', ['starframe', 'starlens', 'starcore']],
].map(([key, name, cost, req, machines, text, recipes = [], planets = []]) => ({ key, name, cost, req, machines, text, recipes, planets }));
const TECH = Object.fromEntries(TECHS.map(t => [t.key, t]));
/** Postupy zamčené výzkumem. Ostatní jsou dostupné, jakmile je na ně stroj nebo suroviny. */
const LOCKED_RECIPES = Object.fromEntries(TECHS.flatMap(t => t.recipes.map(r => [r, t.key])));

// ---------- Planety ----------
/** Barvy: sky [zenit, obzor], far = vzdálené hory, soil/rock/deep = horniny. ores: [druh, od hloubky, do hloubky, četnost]. */
const PLANETS = {
  vesna: {
    name: 'Vesna', kind: 'Živý svět', g: 1, air: true, need: 1, fuel: 0, day: 420, sun: 1, orbit: [.36, .9], text: 'Mechové pláně, teplé vody a zvědavá zvířena. Tady tvoje loď dopadla.',
    sky: ['#2c6f9e', '#f2c9a0'], night: ['#0c1430', '#28365a'], far: '#3f7f92', light: [1.08, 1, .88], soil: ['#6a4a3c', '#8a6048'], rock: ['#6e6a70', '#8c8684'], deep: ['#3d3a48', '#565064'], grass: ['#2fa58e', '#9adf7a'], fog: '#7fb8b0',
    liquid: { type: 'water', color: '#2a93b8', level: 8 }, rough: 1, ores: [['cu', 4, 140, 1.8], ['sn', 6, 130, .9], ['fe', 8, 190, 1.2], ['coal', 3, 150, 1.6], ['quartz', 40, 200, -.2]],
    flora: ['f_fern', 'f_cap', 'f_bush', 'f_boulder'], life: ['grazer', 'flyer', 'crawler', 'spitter'], ruins: 5,
  },
  selen: {
    name: 'Selen', kind: 'Měsíc bez vzduchu', g: .38, air: false, need: 1, fuel: 3, day: 600, sun: 1.3, orbit: [.44, 1.4], text: 'Tichý měsíc Vesny. Titan těsně pod prachem, žádný vzduch a dlouhé skoky.',
    sky: ['#05060f', '#141728'], night: ['#03040b', '#0b0d1a'], far: '#4a4860', light: [1.15, 1.12, 1.08], soil: ['#8f8a98', '#aaa4b0'], rock: ['#6d6878', '#8a8494'], deep: ['#454055', '#5c566c'], grass: null, fog: '#2a2a40',
    liquid: null, rough: 1.3, craters: true, ores: [['ti', 5, 170, .4], ['quartz', 4, 160, .4], ['fe', 20, 180, .8]], flora: ['f_crystal', 'f_boulder'], life: ['dustgrazer', 'crawler', 'jelly'], ruins: 6,
  },
  kryos: {
    name: 'Kryos', kind: 'Ledový svět', g: .8, air: false, need: 3, hazard: 'mráz', fuel: 6, day: 500, sun: .45, orbit: [.72, 4.2], text: 'Metanová jezera pod polární září. Bez izolace tu vydržíš minutu.',
    sky: ['#0d2a52', '#7fb0c8'], night: ['#060f28', '#1c4a5c'], far: '#5a8aa8', light: [.8, .95, 1.1], soil: ['#cfe2ec', '#eaf6fa'], rock: ['#6f93b0', '#93b4cb'], deep: ['#3a5672', '#54748f'], grass: ['#e8f8ff', '#bfe6f5'], fog: '#9fc8dc', aurora: true,
    liquid: { type: 'methane', color: '#c06a9a', level: 6 }, rough: 1.1, ores: [['li', 5, 170, .1], ['quartz', 20, 180, 0], ['ti', 40, 200, -.3], ['coal', 10, 140, 1.1]], flora: ['f_ice', 'f_crystal', 'f_boulder'], life: ['icegrazer', 'jelly', 'crawler', 'worm'], ruins: 6,
  },
  pyra: {
    name: 'Pyra', kind: 'Sopečný svět', g: 1.15, air: false, need: 3, hazard: 'žár', fuel: 6, day: 300, sun: 2.4, orbit: [.2, 2.6], text: 'Lávová moře a wolfram v hloubce. Slunce tu dává nejvíc energie.',
    sky: ['#3a1420', '#e0683a'], night: ['#1a0a14', '#6a2420'], far: '#5a2a30', light: [1.2, .82, .62], soil: ['#4a3234', '#64423e'], rock: ['#3e3036', '#584248'], deep: ['#2a2028', '#40303a'], grass: null, fog: '#8a3a2a', ash: true,
    liquid: { type: 'lava', color: '#ff6a1c', level: 5 }, rough: 1.5, ores: [['sulfur', 3, 120, 1], ['w', 30, 220, -.8], ['fe', 10, 160, .9], ['cu', 10, 120, 1]], flora: ['f_ember', 'f_spire', 'f_boulder'], life: ['ashgrazer', 'crawler', 'spitter', 'worm'], ruins: 6,
  },
  thalassa: {
    name: 'Thalassa', kind: 'Oceánský svět', g: .95, air: true, need: 4, hazard: 'tlak', fuel: 10, day: 460, sun: .8, orbit: [.86, 5.4], text: 'Ostrovy nad bezedným mořem. Platina leží tam, kam nedosáhne světlo.',
    sky: ['#1a5a7a', '#a8dcd0'], night: ['#071a2e', '#1a4a5a'], far: '#3a7a88', light: [.92, 1.02, 1.02], soil: ['#c8a878', '#e2c894'], rock: ['#4f6a78', '#6c8894'], deep: ['#2c4252', '#40596a'], grass: ['#4fb87a', '#c8d85a'], fog: '#6fb8b8',
    liquid: { type: 'water', color: '#1f7fa8', level: -26 }, rough: 1.9, ores: [['pt', 30, 220, -1], ['li', 20, 160, 0], ['ti', 20, 200, -.3], ['coal', 5, 100, 1]], flora: ['f_kelp', 'f_anem', 'f_fern'], life: ['grazer', 'flyer', 'jelly', 'worm'], ruins: 7,
  },
  void: {
    name: 'Trhlina', kind: 'Pozůstatek hvězdy', g: .55, air: false, need: 4, hazard: 'záření', fuel: 16, day: 900, sun: .15, orbit: [.97, .4], text: 'Úlomky světa kolem zhaslého slunce. Stavitelé tu začali něco, co nestihli dokončit.',
    sky: ['#0a0618', '#3a1a5a'], night: ['#0a0618', '#3a1a5a'], far: '#2a1a4a', light: [.75, .55, 1.05], soil: ['#3a325a', '#544a7a'], rock: ['#2c2648', '#443a66'], deep: ['#1e1a34', '#322a50'], grass: ['#8a5ad8', '#e0a0ff'], fog: '#5a3a8a', rift: true,
    liquid: null, rough: 1, islands: true, ores: [['exo', 0, 260, -.6], ['pt', 0, 260, -1], ['ti', 0, 260, -.2]], flora: ['f_shard', 'f_crystal', 'f_anem'], life: ['riftgrazer', 'flyer', 'jelly', 'crawler'], ruins: 9,
  },
};
Object.entries(PLANETS).forEach(([key, p]) => { p.key = key; });

// ---------- Tvorové ----------
const CREATURES = {
  grazer: { name: 'Mechovec', sprite: 'c_grazer', r: .75, hp: 30, dmg: 0, speed: 3, ai: 'graze', drop: { biomass: 4 }, text: 'Spásá mech a hvízdá. Neublíží ti.' },
  icegrazer: { name: 'Jíněk', sprite: 'c_grazer', tint: [.75, 1.1, 1.5], r: .75, hp: 34, dmg: 0, speed: 2.6, ai: 'graze', drop: { biomass: 5 }, text: 'Olizuje led a celou zimu nespí. Ta tu trvá věčně.' },
  ashgrazer: { name: 'Popelář', sprite: 'c_grazer', tint: [1.35, .62, .42], r: .75, hp: 40, dmg: 0, speed: 3.4, ai: 'graze', drop: { sulfur: 2 }, text: 'Válí se v teplém popelu a hoří jen trochu.' },
  dustgrazer: { name: 'Prachoun', sprite: 'c_grazer', tint: [1.05, 1, 1.12], r: .75, hp: 30, dmg: 0, speed: 3, ai: 'graze', drop: { biomass: 3 }, text: 'Žije z lišejníku pod kameny. Skáče, kam ho tíže pustí.' },
  riftgrazer: { name: 'Stínoun', sprite: 'c_grazer', tint: [.85, .55, 1.6], r: .75, hp: 46, dmg: 0, speed: 3.6, ai: 'graze', drop: { spore: 2 }, glow: [.3, .15, .5], text: 'Poslední zvíře u zhaslé hvězdy. Světlo si nosí s sebou.' },
  flyer: { name: 'Skřelout', sprite: 'c_flyer', r: .5, hp: 24, dmg: 6, speed: 8, ai: 'fly', drop: { spore: 1 }, text: 'Krouží nad krajinou. Útočí, jen když ho vyrušíš.', shy: true },
  crawler: { name: 'Pancéřník', sprite: 'c_crawler', r: .7, hp: 45, dmg: 10, speed: 5.5, ai: 'crawl', drop: { spore: 1, biomass: 2 }, text: 'Přivádí ho hluk strojů. Leze i po stropě jeskyní.' },
  spitter: { name: 'Plivnice', sprite: 'c_spitter', r: .7, hp: 50, dmg: 12, speed: 0, ai: 'spit', drop: { biomass: 5, spore: 1 }, text: 'Rostlina, která se brání. Drží se na jednom místě.' },
  jelly: { name: 'Vznášenka', sprite: 'c_jelly', r: .7, hp: 40, dmg: 9, speed: 3, ai: 'drift', drop: { spore: 2 }, glow: [.3, .9, 1], text: 'Pluje za teplem skafandru a pálí.' },
  worm: { name: 'Vrtavec', sprite: 'c_wormhead', r: .75, hp: 160, dmg: 18, speed: 9, ai: 'worm', drop: { spore: 4 }, text: 'Prokousává se skálou. Slyší vrtání na sto kroků.' },
  guard: { name: 'Strážce', sprite: 'c_guard', r: 1.5, hp: 900, dmg: 20, speed: 7, ai: 'guard', drop: { guardcore: 1, datacore: 2 }, glow: [1.2, .3, .5], boss: true, text: 'Stroj Stavitelů. Hlídá bránu, dokud ho někdo nevypne.' },
};

// ---------- Vyprávění ----------
const LOGS = [
  'Zápis Stavitelů 1: Slunce slábne rychleji, než jsme spočítali. Máme čtyři generace, ne čtyřicet.',
  'Zápis 2: Šest světů, šest dílen. Každý dá to, co druhým chybí. Žádný z nich nestačí sám.',
  'Zápis 3: Mechovci se naučili hvízdat naši hymnu. Děti jim nosí mech. Je to pěkné ráno.',
  'Zápis 4: Selen jsme pojmenovali podle ticha. V dílnách tam slyšíš jen vlastní dech.',
  'Zápis 5: Strážci mají hlídat brány, než se vrátíme. Zapomněli jsme jim říct, jak nás poznají.',
  'Zápis 6: Na Pyře taje i odvaha. Tři směny za sebou tavili wolfram a nikdo neodešel.',
  'Zápis 7: Kovárna funguje jen na papíře. Potřebuje kostru, čočku a jádro. A někoho, kdo ji spustí.',
  'Zápis 8: Thalassa zalila poslední archiv. Platinové desky vydrží. My asi ne.',
  'Zápis 9: Slunce zhaslo za svítání. Kdo přijde po nás: slitina musí být ze všech světů.',
  'Zápis 10: Nechali jsme brány otevřené. Nebojíme se cizích. Bojíme se, že nikdo nepřijde.',
  'Zápis 11: Trhlina není hrob. Je to ohniště. Stačí do něj znovu přiložit.',
  'Zápis 12: Pokud tohle čteš, jsi dílenský mistr. Vítej v práci.',
];

// ---------- Úkoly ----------
/** done(stav) vrací postup [kolik, z kolika]. */
const have = (key, n) => s => [Math.min(n, s.inv[key] || 0), n], made = (key, n) => s => [Math.min(n, s.made[key] || 0), n], built = (key, n = 1) => s => [Math.min(n, s.built[key] || 0), n], known = key => s => [s.techs[key] ? 1 : 0, 1];
/** Nejbližší ložisko některé z rud, jako cíl úkolu. */
const nodeAim = (...ores) => (w, p) => { let best = null, d = 1e9; for (const n of w.nodes) if (ores.includes(n.ore)) { const g = gap(n.x, n.y, p.x, p.y); if (g < d) { d = g; best = n; } } return best && [best.x, best.y - 1.2, nameOf(nodeItem(best.ore))]; };
const QUESTS = [
  ['Rozhlédni se', 'Pohyb A a D, mezerník skáče, podržením letíš na trysky. Vydej se kousek od vraku.', s => [Math.min(20, Math.floor(s.walked)), 20]],
  ['Paprskový vrták', 'Vrták máš v ruce (klávesa 1). Provrtej se levým tlačítkem půdou až na skálu a natěž 20 kusů kamení.', made('rubble', 20)],
  ['První pec', 'Otevři stavbu klávesou B a postav kamennou pec.', built('m_furnace')],
  ['Ruda a uhlí', 'Najdi pod povrchem měď, cín a uhlí. Rudy se v terénu lesknou.', s => [['ore_cu', 'ore_sn', 'coal'].filter(k => s.made[k] >= 6).length, 3], (w, p) => nodeAim(...['cu', 'sn', 'coal'].filter(k => !(Game.made[nodeItem(k)] >= 6)))(w, p)],
  ['Bronz', 'Vlož do pece rudu a uhlí. Ze tří mědí a jednoho cínu utav bronz.', made('in_bz', 8)],
  ['Pára', 'Vyrob plechy a kola (klávesa C) a postav parní generátor. Přilož do něj uhlí.', built('m_steam')],
  ['Těžba bez rukou', 'Najdi rudné ložisko, výchoz na povrchu nebo v jeskyni. Nikdy nedojde. Postav na něj těžní vrt a do 7 polí sloup vedení.', built('m_drill'), nodeAim('cu', 'fe', 'coal')],
  ['Dopravník', 'Veď rudu z vrtu dopravníkem do pece nebo do skladu.', built('m_belt', 10)],
  ['Věda', 'Sklo utavíš z písku, ten je v půdě. Postav laboratoř, vyrob vzorky mechaniky a vlož je dovnitř. Výzkum zvolíš klávesou T.', s => [Math.min(1, Object.keys(s.techs).length), 1]],
  ['Katalog', 'Skener (klávesa 3) zapíše tvory, rostliny a památky. Za každý objev je volný výzkum.', s => [Math.min(5, Object.keys(s.catalog).length), 5]],
  ['Linka', 'Vyzkoumej montážní linky a nech jednu pracovat za sebe.', built('m_assembler')],
  ['Elektronika', 'Pryskyřici uvaříš z biomasy, tu dávají rostliny. Vyrob 5 vzorků elektroniky.', made('sci2', 5)],
  ['Ocel', 'Vysoká pec potřebuje keramiku z jílu a 80 kW. Utav ocel ze železa a uhlí.', made('in_st', 20)],
  ['Vzhůru', 'Vyzkoumej raketový program a postav rampu. Palivo dělá chemický reaktor z uhlí a vody.', built('m_pad')],
  ['Selen', 'Klikni na rampu, vyber měsíc Selen a odleť. Vezmi si kyslík a materiál na modul.', s => [s.visited.selen ? 1 : 0, 1], w => { const b = [...w.builds.values()].find(q => q.k === 'm_pad'); return b && [b.x + 3.5, b.y - 5, 'Rampa']; }],
  ['Vzorky kosmu', 'Titan ze Selenu a křemíkové desky otevřou cestu dál.', made('sci3', 10)],
  ['Led a oheň', 'Skafandr III chrání před mrazem i žárem. Navštiv Kryos a Pyru.', s => [(s.visited.kryos ? 1 : 0) + (s.visited.pyra ? 1 : 0), 2]],
  ['Mezihvězdná doprava', 'Katapult a přijímač propojí továrny na různých planetách.', built('m_cata')],
  ['Strážce', 'Na mapě hledej bránu Stavitelů. Poraz jejího strážce a vezmi jádro.', made('guardcore', 1), w => !w.gateOpen && [w.gate[0], w.gate[1], 'Brána Stavitelů']],
  ['Hlubina', 'Skafandr IV vydrží tlak Thalassy. Najdi platinu.', made('ore_pt', 20), nodeAim('pt')],
  ['Trhlina', 'Dosáhni místa, kde zhasla hvězda, a najdi prázdnit.', made('exo', 20), nodeAim('exo')],
  ['Kovárna hvězd', 'Postav Kovárnu, přiveď 2 500 kW a vlož hvězdné jádro.', s => [s.won ? 1 : 0, 1]],
].map(([name, text, done, aim]) => ({ name, text, done, aim }));
