'use strict';
/** Planety: barvy, ložiska, život. */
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
