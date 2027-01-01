'use strict';
/** Tvorové a jejich kořist. */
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
