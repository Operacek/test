'use strict';
/** Vzhled: povrchy dílů, vzhledy výstroje z Obchodního města a obrázky do nabídek. */
const FINISH = Object.fromEntries(FINISHES.map(f => [f.k, f]));

/** Výhody jsou schválně malé, hlavně to má slušet. */
const SKINS = [
  { k: 'tool:sun', name: 'Vrták Slunečnice', t: [1, .62, .08], m: 13, perk: 1, dust: 6 }, { k: 'tool:night', name: 'Vrták Půlnoc', t: [.03, .04, .12], m: 13, perk: 2, dust: 14 }, { k: 'tool:moss', name: 'Vrták Mechovec', t: [.16, .3, .07], m: 10, perk: 2, dust: 18 }, { k: 'tool:wood', name: 'Vrták Dědova dílna', t: [1.1, .85, .6], m: 12, perk: 3, dust: 26 }, { k: 'tool:gold', name: 'Vrták Zlatá ruka', t: [1, .62, .18], m: 14, perk: 5, dust: 60 },
  { k: 'beam:ice', name: 'Ledový paprsek', c: [.35, .8, 1], perk: 1, dust: 6 }, { k: 'beam:leaf', name: 'Zelený paprsek', c: [.4, 1, .35], perk: 2, dust: 12 }, { k: 'beam:rose', name: 'Růžový paprsek', c: [1, .3, .65], perk: 3, dust: 22 }, { k: 'beam:rainbow', name: 'Duhový paprsek', c: 'rainbow', perk: 5, dust: 55 },
  { k: 'jet:blue', name: 'Modrý plamen trysek', c: [.3, .6, 1], perk: 2, dust: 8 }, { k: 'jet:green', name: 'Zelený plamen trysek', c: [.3, 1, .4], perk: 3, dust: 14 }, { k: 'jet:star', name: 'Hvězdná stopa trysek', c: [1, .9, .55], perk: 4, dust: 30 }, { k: 'jet:rainbow', name: 'Duhová stopa trysek', c: 'rainbow', perk: 6, dust: 60 },
  { k: 'pet:duck', name: 'Káčátko', model: 'b_duck', size: .28, turn: 0, perk: 5, dust: 10 }, { k: 'pet:hop', name: 'Srneček', model: 'l_roe', rig: 'roe', size: .5, perk: 8, dust: 20 }, { k: 'pet:cow', name: 'Bizůnek', model: 'l_bison', rig: 'bison', size: .3, perk: 10, dust: 30 }, { k: 'pet:robot', name: 'Čipík', model: 'c_robot', size: .42, turn: Math.PI, t: [.9, .5, .2], perk: 15, dust: 45 }, { k: 'pet:wolf', name: 'Vlček', model: 'l_wolf', rig: 'wolf', size: .6, perk: 12, dust: 40 },
];
const SKIN = Object.fromEntries(SKINS.map(s => [s.k, s])), SKIN_SLOTS = { tool: ['Vrták', 'z těžby'], beam: ['Paprsek', 'rychlosti vrtání'], jet: ['Trysky', 'délky letu'], pet: ['Mazlíček', 'zlata z vraků'] };
const Skins = {
  worn: slot => SKIN[Home.data.wear[slot]], perk(slot) { return this.worn(slot)?.perk || 0; },
  color(slot, usual) { const c = this.worn(slot)?.c; return !c ? usual : c === 'rainbow' ? [0, 2.1, 4.2].map(a => .55 + .45 * Math.sin(Game.time * 4 + a)) : c; },
  buy(k) { const s = SKIN[k], d = Home.data, slot = k.split(':')[0]; if (!d.skins[k]) { if (!Home.pay(0, s.dust, 'dust')) return; d.skins[k] = 1; UI.message(`Máš nový vzhled: ${s.name}.`, 'good'); } d.wear[slot] = d.wear[slot] === k ? null : k; },
};

/** Obrázky dílů do nabídek. Kreslí je procesor z modelu, grafická karta se jich netýká. */
const Thumb = {
  made: {},
  of(key, tint = W, size = 132) {
    const id = key + tint; if (this.made[id]) return this.made[id];
    const src = MODELS[key], m = typeof src === 'function' ? src() : src, c = document.createElement('canvas'), g = c.getContext('2d'), a = .62, b = .42, L = V.norm([.35, .8, .5]), P = []; c.width = c.height = size;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < m.v.length; i += 14) { const x = m.v[i] * Math.cos(a) - m.v[i + 2] * Math.sin(a), z = m.v[i] * Math.sin(a) + m.v[i + 2] * Math.cos(a), y = -m.v[i + 1] * Math.cos(b) + z * Math.sin(b), q = z * Math.cos(b) + m.v[i + 1] * Math.sin(b); P.push([x, y, q]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const k = (size - 12) / Math.max(x1 - x0, y1 - y0, .8), ox = size / 2 - (x0 + x1) / 2 * k, oy = size / 2 - (y0 + y1) / 2 * k, T = []; for (let i = 0; i < m.i.length; i += 3) { const [p, q, r] = [m.i[i], m.i[i + 1], m.i[i + 2]]; T.push([P[p][2] + P[q][2] + P[r][2], p, q, r]); } T.sort((p, q) => p[0] - q[0]);
    for (const [, p, q, r] of T) { const o = p * 14, n = [m.v[o + 3], m.v[o + 4], m.v[o + 5]], n2 = [n[0] * Math.cos(a) - n[2] * Math.sin(a), n[1], n[0] * Math.sin(a) + n[2] * Math.cos(a)], li = .34 + .8 * Math.max(0, V.dot(n2, L)) + m.v[o + 10] * .8, isT = m.v[o + 9] % 2 >= 1, tex = m.v[o + 9] > 30 ? Baked.color(...[6, 7, 8].map(j => (m.v[p * 14 + j] + m.v[q * 14 + j] + m.v[r * 14 + j]) / 3)) : null; g.fillStyle = g.strokeStyle = `rgb(${[0, 1, 2].map(j => Math.round(255 * Math.min(1, (tex ? tex[j] * 1.3 : m.v[o + 6 + j]) * (isT ? tint[j] : 1) * li) ** .4545))})`; g.beginPath(); for (const e of [p, q, r]) g.lineTo(P[e][0] * k + ox, P[e][1] * k + oy); g.closePath(); g.fill(); g.lineWidth = .6; g.stroke(); }
    return this.made[id] = c.toDataURL('image/png');
  },
};