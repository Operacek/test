'use strict';
/** Stroje, počáteční stroje a paliva. */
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
