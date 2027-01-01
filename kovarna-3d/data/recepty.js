'use strict';
/** Výrobní postupy. Potřebuje METAL_NAMES z predmety.js. */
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
