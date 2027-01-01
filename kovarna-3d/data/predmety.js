'use strict';
/** Předměty, jejich vzácnost a co dávají rostliny a skály. */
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
