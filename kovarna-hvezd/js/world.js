'use strict';
/**
 * Planeta. Terén není z kostek: každé pole nese hustotu 0–255 a skutečný povrch vede tam,
 * kde vyhlazená hustota protne polovinu. Kopání hustotu po štětci ubírá. Planeta je dokola uzavřená.
 */
const TAU = Math.PI * 2, W = 960, H = 300, SOLID = 128, RICH = 9;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a, b) => a + Math.random() * (b - a), chance = p => Math.random() < p, pick = list => list[Math.floor(Math.random() * list.length)], approach = (v, to, by) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));
const wrap = x => ((x % W) + W) % W;
/** Nejkratší vodorovný rozdíl na kulaté planetě. */
const dx = (from, to) => { const d = wrap(to - from); return d > W / 2 ? d - W : d; };
const gap = (ax, ay, bx, by) => Math.hypot(dx(ax, bx), by - ay);
const randomOf = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** Šum hladký ve třech rozměrech. Planeta se obtáčí kolem válce, takže na sebe navazuje. */
class Noise {
  constructor(seed) { const random = randomOf(seed); this.table = Float32Array.from({ length: 512 }, () => random()); this.perm = Uint8Array.from({ length: 512 }, () => random() * 256); }
  at(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), p = this.perm, t = this.table;
    let u = x - X, v = y - Y, w = z - Z;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const h = (i, j, k) => t[p[p[(X + i) & 255] + ((Y + j) & 255) & 511] + ((Z + k) & 255) & 511];
    return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
  }
  /** @param size velikost útvarů v polích */
  field(x, y, size, octaves = 3) {
    let sum = 0, amp = .5, total = 0, k = 1 / size;
    const a = x / W * TAU, R = W / TAU;
    for (let o = 0; o < octaves; o++) { sum += this.at(Math.cos(a) * R * k + 40 + o * 7, y * k + o * 13, Math.sin(a) * R * k + 40) * amp; total += amp; amp *= .5; k *= 2.03; }
    return sum / total;
  }
}

class World {
  constructor(key, seed) {
    Object.assign(this, { key, seed, planet: PLANETS[key], den: new Uint8Array(W * H), mat: new Uint8Array(W * H), liq: new Uint8Array(W * H), seen: new Uint8Array(W * H), surf: new Int16Array(W), grid: new Int32Array(W * H) });
    Object.assign(this, { flora: [], things: [], nodes: [], builds: new Map(), nextId: 1, mobs: [], shots: [], noise: 0, spawnIn: 20, dirty: null, flow: [], isFlowing: new Uint8Array(W * H), changes: [] });
  }
  i(x, y) { return y * W + wrap(x); }
  solid(x, y) { return y >= H || (y >= 0 && this.den[y * W + wrap(x)] >= SOLID); }

  /** Vyhlazená hustota 0–1, stejná, jakou kreslí grafika. Podle ní se chodí. */
  field(x, y) {
    x -= .5; y -= .5;
    const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y;
    const a = [(1 - u) ** 3 / 6, (3 * u ** 3 - 6 * u * u + 4) / 6, (-3 * u ** 3 + 3 * u * u + 3 * u + 1) / 6, u ** 3 / 6], b = [(1 - v) ** 3 / 6, (3 * v ** 3 - 6 * v * v + 4) / 6, (-3 * v ** 3 + 3 * v * v + 3 * v + 1) / 6, v ** 3 / 6];
    let sum = 0;
    for (let j = 0; j < 4; j++) { const yy = Y + j - 1; if (yy < 0) continue; for (let i = 0; i < 4; i++) sum += a[i] * b[j] * (yy >= H ? 255 : this.den[yy * W + wrap(X + i - 1)]); }
    return sum / 255;
  }
  /** Směr ven z terénu. */
  normal(x, y) { const e = .35, nx = this.field(x - e, y) - this.field(x + e, y), ny = this.field(x, y - e) - this.field(x, y + e), l = Math.hypot(nx, ny) || 1; return [nx / l, ny / l]; }
  isLiquid(x, y) { const X = Math.floor(x), Y = Math.floor(y); if (Y < 0 || Y >= H) return false; const l = this.liq[Y * W + wrap(X)]; return l > 20 && Y + 1 - l / 255 <= y + .15; }
  ray(ax, ay, bx, by) { const d = gap(ax, ay, bx, by), n = Math.ceil(d * 2), w = dx(ax, bx); for (let i = 1; i < n; i++) if (this.solid(Math.floor(ax + w * i / n), Math.floor(lerp(ay, by, i / n)))) return false; return true; }

  // ---------- Vznik planety ----------
  * generate() {
    const p = this.planet, noise = new Noise(this.seed), random = this.random = randomOf(this.seed * 7 + 3), base = 104, { den, mat, liq, surf } = this;
    yield 'Tvaruju krajinu';
    const craters = p.craters ? Array.from({ length: 26 }, () => [random() * W, 5 + random() * 17]) : [];
    for (let x = 0; x < W; x++) {
      let h = (noise.field(x, 3, 150, 2) - .5) * 74 * p.rough + (noise.field(x, 40, 34, 3) - .5) * 26 * p.rough + (noise.field(x, 90, 9, 2) - .5) * 5;
      for (const [cx, r] of craters) { const d = Math.abs(dx(cx, x)) / r; if (d < 1.3) h += d < 1 ? (1 - d * d) * r * .5 : -(1.3 - d) * r * .5; }
      const near = Math.abs(dx(0, x)); // u místa přistání je rovina
      const shore = p.liquid && p.liquid.level < 0 ? p.liquid.level - 5 : 0; // na oceánském světě se přistává na ostrově
      h = lerp(clamp(h, -6, 0) + shore, h, smooth(12, 46, near));
      surf[x] = Math.round(clamp(base + h, 46, 170));
    }
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x, depth = y - surf[x];
        let d;
        if (p.islands) {
          const shell = noise.field(x, y, 46, 3), lane = Math.abs(noise.field(x, y + 500, 90, 2) - .5);
          d = (shell - .53 - lane * .12 + smooth(40, 90, y) * .02 - smooth(H - 60, H - 20, y) * .4 - smooth(34, 8, y) * .5) * 14;
          const home = Math.hypot(dx(0, x), (y - 108) * 2.4);
          d = Math.max(d, y >= 104 ? (26 - home) * .5 : -9);
          if (y < 104 && Math.abs(dx(0, x)) < 20 && y > 84) d = -1;
        } else {
          d = depth + .5;
          if (depth > 3 && y < H - 8) {
            const worm = Math.abs(noise.field(x, y * 1.5, 40, 3) - .5), room = noise.field(x, y * 1.25 + 300, 27, 2), open = smooth(3, 16, depth);
            d = Math.min(d, (worm - .02 - .016 * open) * 70 + (1 - open) * 4, (.71 - room) * 34);
          }
        }
        if (y > H - 6) d = 9;
        den[i] = clamp((d + .5) * 255, 0, 255);
        const soil = 4 + noise.field(x, 200, 20, 2) * 9, deepAt = 78 + noise.field(x, y, 40, 2) * 60;
        const under = p.islands ? 6 + noise.field(x, y, 14, 2) * 22 : depth;
        mat[i] = y > H - 6 ? TID.bed : under < soil ? TID.soil : under < deepAt ? TID.rock : TID.deep;
      }
      if (y % 50 === 49) yield 'Tvaruju krajinu';
    }
    yield 'Ukládám rudy';
    p.ores.forEach(([key, from, to, share], n) => {
      const id = TID[key];
      for (let y = 0; y < H - 6; y++) for (let x = 0; x < W; x++) {
        const depth = p.islands ? y : y - surf[x];
        if (depth < from || depth > to) continue;
        const v = noise.field(x, y + 1000 * (n + 1), 13, 2);
        if (v > .775 - share * .035 - smooth(from, from + 60, depth) * .015) mat[y * W + x] = id;
      }
    });
    yield 'Stavím památky';
    this.placeRuins(random);
    yield 'Napouštím moře';
    if (p.liquid) this.placeWater(random, base + p.liquid.level);
    this.placeNodes(randomOf(this.seed * 13 + 5));
    yield 'Sázím život';
    this.placeFlora(random);
    this.start = this.floorAt(0, 40);
    if (this.key === 'vesna') this.things.push({ k: 'r_wreck', x: 9, y: this.floorAt(9, 60), done: 1 });
    this.reveal(0, this.start, 40);
  }

  /** Prohlubeň pod danou hladinou: propojená volná pole od místa (x, y) níž než řádek `top`. @returns null, když je větší než limit */
  hollow(x, y, top, limit) {
    const found = new Set([this.i(x, y)]), list = [...found];
    for (let n = 0; n < list.length; n++) {
      const i = list[n], X = i % W, Y = i / W | 0;
      for (const [a, b] of [[X - 1, Y], [X + 1, Y], [X, Y - 1], [X, Y + 1]]) { const q = b * W + wrap(a); if (b < top || b >= H || found.has(q) || this.den[q] >= SOLID) continue; found.add(q); list.push(q); }
      if (list.length > limit) return null;
    }
    return list;
  }
  /** Voda leží jen tam, kde by se sama ustálila: v mořích po hladinu a v uzavřených jeskynních pánvích. */
  placeWater(random, sea) {
    const { den, liq, surf, mat } = this, isOcean = this.planet.liquid.level < 0;
    for (let x = 0; x < W; x++) {
      if (surf[x] < sea || this.solid(x, sea) || liq[this.i(x, sea)]) continue;
      if (isOcean) { for (const i of this.hollow(x, sea, sea, W * H)) liq[i] = 255; continue; }
      for (let y = sea; y < H && !this.solid(x, y); y++) { if (y > surf[x] + 5) { den[this.i(x, y)] = 255; break; } liq[this.i(x, y)] = 255; } // dno moře je celistvé
    }
    if (!isOcean) for (let y = sea; y < H; y++) for (let x = 0; x < W; x++) if (liq[this.i(x, y)]) for (const s of [-1, 1]) { const i = this.i(x + s, y); if (den[i] < SOLID && !liq[i]) { den[i] = 255; mat[i] = TID.rock; } }
    for (let q = 0; q < 160; q++) {
      const x = Math.floor(random() * W), from = Math.floor(lerp(118, H - 20, random()));
      if (this.solid(x, from) || Math.abs(dx(0, x)) < 26 || (this.gate && gap(x, from, ...this.gate) < 46)) continue;
      const y = this.floorAt(x, from) - 1;
      if (liq[this.i(x, y)] || this.things.some(t => Math.abs(dx(t.x, x)) < 16 && Math.abs(t.y - y) < 12)) continue;
      let pool = null;
      for (let h = 1; h < 8; h++) { const next = this.hollow(x, y, y - h + 1, 380); if (!next) break; pool = next; }
      if (pool && pool.length > 14) for (const i of pool) liq[i] = 255;
    }
  }

  floorAt(x, from = 0) { x = Math.floor(wrap(x)); let y = Math.max(0, Math.floor(from)); while (y < H - 7 && !this.solid(x, y)) y++; return y; }

  /** Srovná plochu a podloží ji základovou deskou. */
  level(x, y, w, h, base = TID.base) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, 0);
    let isHeld = false;
    for (let i = 0; i < w && !isHeld; i++) for (let j = 0; j < 4; j++) if (this.solid(x + i, y + h + j)) { isHeld = true; break; }
    if (!isHeld) { for (let i = 0; i < w; i++) this.set(x + i, y + h, 225, base); return; } // ve vzduchu jen tenká plošina
    for (let i = -1; i <= w; i++) for (let j = 0; j < 2; j++) if (j === 0 || !this.solid(x + i, y + h + j)) this.set(x + i, y + h + j, j ? 200 : 255, base);
  }

  placeRuins(random) {
    const { ruins } = this.planet, put = (k, x, y, more = {}) => this.things.push({ k, x: wrap(x), y, ...more });
    const cave = (from, to) => { for (let q = 0; q < 400; q++) { const x = Math.floor(random() * W), y = Math.floor(lerp(from, to, random())); if (Math.abs(dx(0, x)) > 50 && !this.solid(x, y) && this.den[this.i(x, y - 4)] < SOLID) { const f = this.floorAt(x, y); if (f - y < 14 && f < H - 14) return [x, f]; } } return null; };
    for (let n = 0; n < ruins; n++) {
      const x = Math.floor((n + .3 + random() * .5) * W / ruins), isDeep = n % 2, spot = isDeep ? cave(130, H - 40) : [x, this.floorAt(x, 30)];
      if (!spot || Math.abs(dx(0, spot[0])) < 34) continue;
      const [cx, floor] = spot, w = 15;
      for (let i = -9; i < 10; i++) for (let j = 1; j < 8 - Math.abs(i) * .3; j++) this.set(cx + i, floor - j, 0);
      for (let i = -w / 2 | 0; i <= w / 2; i++) for (let j = 0; j < 3; j++) this.set(cx + i, floor + j, 255, TID.wall);
      put('r_pillar', cx - 6, floor); put('r_pillar', cx + 6, floor); put('r_term', cx - 1.5, floor, { log: 1 }); put('r_pod', cx + 2.5, floor, { loot: 1 + (isDeep ? 1 : 0) });
    }
    for (let n = 0; n < 16; n++) { const spot = cave(125, H - 20); if (spot) put('r_pod', spot[0], spot[1], { loot: 1 }); }
    // brána se strážcem v hluboké síni
    const gx = Math.floor(W * (.35 + random() * .3)), gy = this.planet.islands ? 190 : 225;
    for (let j = -15; j < 16; j++) for (let i = -26; i < 27; i++) { const d = Math.hypot(i / 25, j / 14); if (d < 1) this.set(gx + i, gy + j, j > 9 ? 255 : 0, TID.wall); else if (d < 1.16) this.set(gx + i, gy + j, 255, TID.wall); }
    for (const s of [-1, 1]) for (let i = 18; i < 40; i++) for (let j = 5; j < 10; j++) this.set(gx + s * i, gy + j, 0);
    put('r_gate', gx, gy + 10, { gate: 1 });
    for (const s of [-1, 1]) { put('r_pillar', gx + s * 12, gy + 10); put('r_term', gx + s * 17, gy + 10, { log: 1 }); }
    this.gate = [gx, gy];
  }

/**
   * Ložiska: ke každé rudě planety několik výchozů, na povrchu chudší, hluboko bohaté.
   * Na domovské planetě je základní čtveřice a kamenolom vždy v dosahu přistání.
   */
  placeNodes(random) {
    const p = this.planet, isFree = (x, y) => Math.abs(dx(0, x)) > 17 && !this.nodes.some(n => gap(n.x, n.y, x, y) < 9) && !this.things.some(t => Math.abs(dx(t.x, x)) < 9 && Math.abs(t.y - y) < 9) && !(this.gate && gap(x, y, ...this.gate) < 34);
    const dry = (x, y) => !this.liq[this.i(x, y - 1)] && !this.liq[this.i(x, y - 3)] && y < H - 14, flat = (x, y) => [-2, 2].every(i => Math.abs(this.floorAt(x + i, y - 5) - y) < 4);
    const add = (ore, near, rich) => {
      for (let q = 0; q < 700; q++) {
        const isDeep = rich > 1 && q < 500, x = Math.floor(near ? (random() < .5 ? -1 : 1) * lerp(20, near + q * .15, random()) : random() * W), from = isDeep || p.islands ? Math.floor(lerp(rich > 2 ? 160 : 122, rich > 2 ? H - 24 : 190, random())) : 20;
        if ((isDeep || p.islands) && this.solid(x, from)) continue;
        const y = this.floorAt(x, from);
        if ((isDeep && y - from > 22) || !dry(x, y) || !flat(x, y) || !isFree(x, y)) continue;
        this.addNode(ore, x, y, rich);
        return;
      }
    };
    if (this.key === 'vesna') for (const k of ['cu', 'fe', 'coal', 'sn', 'rubble', 'clay']) add(k, 75, 1);
    for (const [k] of p.ores) { const [, , , usual, rich] = rarity(nodeItem(k)); add(k, 0, 1); for (let i = 0; i < usual; i++) add(k, 0, 2); for (let i = 0; i < rich; i++) add(k, 0, 3); }
    for (const k of ['rubble', 'clay']) { add(k, 0, 2); add(k, 0, 1); }
  }
  /** Srovná místo na tři pole široko a položí výchoz. */
  addNode(ore, x, y, rich) {
    for (let i = -2; i < 3; i++) for (let j = 1; j < 5; j++) this.set(x + i, y - j, 0);
    for (let i = -3; i < 4; i++) for (let j = 0; j < 3 - (Math.abs(i) > 2 ? 1 : 0); j++) this.set(x + i, y + j, 255, this.solid(x + i, y + j) ? 0 : TID.rock);
    this.flora = this.flora.filter(f => !(Math.abs(dx(x, f.x)) < 4 && Math.abs(f.y - y) < 4));
    const node = { ore, x: wrap(x + .5), y, rich };
    this.nodes.push(node);
    return node;
  }
  /** Ložisko, na které přesně sedne vrt s levým horním rohem x, y. */
  nodeUnder(x, y) { return this.nodes.find(n => n.y === y + 3 && Math.abs(dx(n.x, x + 1.5)) < .6) || null; }

  placeFlora(random) {
    const kinds = this.planet.flora, sea = this.planet.liquid ? 104 + this.planet.liquid.level : 999;
    let last = -9;
    for (let x = 0; x < W; x++) {
      if (x - last < 2.2 || random() > .42 || Math.abs(dx(0, x)) < 7) continue;
      let y = this.floorAt(x, this.planet.islands ? Math.floor(random() * 200) : 20);
      if (y > H - 10 || Math.abs(this.floorAt(x + 1, y - 4) - y) > 2 || this.things.some(t => Math.abs(dx(t.x, x)) < 7 && Math.abs(t.y - y) < 6) || this.nodes.some(t => Math.abs(dx(t.x, x)) < 4 && Math.abs(t.y - y) < 6)) continue;
      const isWet = y > sea + 1, k = kinds[Math.floor(random() ** 1.3 * kinds.length)];
      if (isWet && !['f_kelp', 'f_anem', 'f_boulder'].includes(k) && this.planet.liquid.type !== 'lava') continue;
      const isTree = ['f_fern', 'f_cap', 'f_kelp'].includes(k), s = isTree ? .6 + random() * .6 + random() ** 4 * .8 : .7 + random() * .6; // sem tam vyroste obr
      this.flora.push({ k, x: x + .5, y: y + .25, s, f: random() < .5 ? -1 : 1 });
      last = x + (k === 'f_fern' ? 1.5 : 0);
    }
    const inside = this.key === 'vesna' ? ['f_cap', 'f_bush'] : [kinds[1] || kinds[0], kinds[0]];
    for (let q = 0; q < 900; q++) { // život v jeskyních
      const x = Math.floor(random() * W), y = Math.floor(lerp(110, H - 20, random()));
      if (this.solid(x, y) || y < this.surf[x] + 8) continue;
      const f = this.floorAt(x, y);
      if (f - y < 12 && !this.flora.some(a => Math.abs(a.x - x) < 3 && Math.abs(a.y - f) < 4)) this.flora.push({ k: inside[q % 2], x: x + .5, y: f + .25, s: .5 + random() * .5, f: random() < .5 ? -1 : 1 });
    }
  }

  // ---------- Změny terénu ----------
  set(x, y, value, material) {
    if (y < 0 || y >= H) return;
    const i = y * W + wrap(x);
    if (this.mat[i] === TID.bed) return;
    this.den[i] = value;
    if (material) this.mat[i] = material;
    if (value >= SOLID) this.liq[i] = 0;
    this.touch(i);
  }
  /** Označí pole ke znovunahrání do grafiky, mapy a k odeslání spoluhráčům. */
  touch(i) {
    const x = i % W, y = i / W | 0, d = this.dirty;
    if (!d) this.dirty = [y, y]; else { if (y < d[0]) d[0] = y; if (y > d[1]) d[1] = y; }
    if (this.isShared) this.changes.push(i);
    if (this.liq[i] || this.planet.liquid) for (const k of [i, i - W, i + W, y * W + wrap(x - 1), y * W + wrap(x + 1)]) this.wake(k);
  }

  /** Paprsek vrtáku. @returns získané věci {klíč: počet} a jestli narazil na moc tvrdou horninu */
  dig(cx, cy, radius, power, level) {
    const got = {};
    let isHard = false, hit = 0;
    for (let y = Math.floor(cy - radius); y <= cy + radius; y++) for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      if (y < 0 || y >= H) continue;
      const i = y * W + wrap(x), d = Math.hypot(x + .5 - cx, y + .5 - cy);
      if (d > radius || !this.den[i] || this.grid[i]) continue;
      const t = TERRAIN[this.mat[i]];
      if (this.builtOn(x, y) || this.nodes.some(n => y >= n.y && y < n.y + 3 && Math.abs(dx(n.x, x + .5)) < 2.6)) continue;
      if (t.hard > level) { if (this.den[i] >= SOLID) isHard = true; continue; }
      const before = this.den[i], after = Math.max(0, before - power * (1.25 - d / radius) / (t.tough || 1));
      if (before === after) continue;
      this.den[i] = after;
      hit = this.mat[i];
      if (before >= SOLID && after < SOLID && t.item && chance(t.chance)) { const k = t.also && chance(.5) ? t.also : t.item; got[k] = (got[k] || 0) + 1; }
      this.touch(i);
    }
    return { got, isHard: isHard && !hit, hit };
  }
  /** Základ pod strojem se nedá podkopat. */
  builtOn(x, y) { for (let j = 1; j < 3; j++) { const b = this.builds.get(this.grid[this.i(x, Math.max(0, y - j))]); if (b && b.k !== 'm_belt' && this.mat[this.i(x, y)] === TID.base) return true; } return false; }

  fill(cx, cy, radius) {
    let used = 0;
    for (let y = Math.floor(cy - radius); y <= cy + radius; y++) for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      if (y < 0 || y >= H) continue;
      const i = y * W + wrap(x);
      if (Math.hypot(x + .5 - cx, y + .5 - cy) > radius || this.den[i] >= SOLID || this.grid[i]) continue;
      this.den[i] = 255; this.mat[i] = TID.rock; this.liq[i] = 0;
      used++;
      this.touch(i);
    }
    return used;
  }

  reveal(x, y, r) {
    let isNew = false;
    for (let j = Math.floor(y - r); j <= y + r; j++) { if (j < 0 || j >= H) continue; const w = Math.sqrt(Math.max(0, r * r - (j - y) ** 2)); for (let i = Math.floor(x - w); i <= x + w; i++) { const k = j * W + wrap(i); if (!this.seen[k]) { this.seen[k] = 1; isNew = true; } } }
    if (isNew) this.mapDirty = true;
  }

  // ---------- Kapaliny ----------
  wake(i) { if (i >= 0 && i < W * H && this.liq[i] && !this.isFlowing[i]) { this.isFlowing[i] = 1; this.flow.push(i); } }
  /**
   * Voda padá, dokud má kam. Na pevném dně nebo na plné vodě se celý souvislý úsek řádku srovná najednou,
   * takže hladina je rovná a přes hranu přepadá. Množství se zachovává.
   */
  stepLiquid() {
    const { liq, den } = this, list = this.flow, free = i => i < W * H && den[i] < SOLID, stamp = this.stamp ||= new Int32Array(W * H), turn = this.turn = (this.turn || 0) + 1;
    if (!list.length) return;
    this.flow = [];
    for (const i of list) this.isFlowing[i] = 0;
    list.sort((a, b) => b - a); // odspodu, ať sloupec padá celý
    const put_ = (i, value) => {
      if (liq[i] === value) return;
      liq[i] = value;
      const x = i % W, y = i / W | 0, d = this.dirty;
      if (!d) this.dirty = [y, y]; else { if (y < d[0]) d[0] = y; if (y > d[1]) d[1] = y; }
      if (this.isShared) this.changes.push(i);
      this.wake(i); this.wake(i - W); this.wake(y * W + wrap(x - 1)); this.wake(y * W + wrap(x + 1));
    };
    for (const i of list) {
      const level = liq[i], below = i + W;
      if (!level || stamp[i] === turn) continue;
      if (den[i] >= SOLID) { put_(i, 0); continue; }
      if (free(below) && liq[below] < 255) {
        const m = Math.min(level, 255 - liq[below]);
        put_(below, liq[below] + m); put_(i, level - m);
        if (level - m < 1 || liq[below] < 250) continue;
      }
      const row = (i / W | 0) * W, x = i - row, span = [i];
      stamp[i] = turn;
      for (const s of [-1, 1]) for (let n = 1; n < 48; n++) { // až ke stěně, nebo přes hranu, kde voda spadne
        const q = row + wrap(x + s * n);
        if (den[q] >= SOLID || stamp[q] === turn) break;
        stamp[q] = turn;
        if (s < 0) span.unshift(q); else span.push(q);
        if (free(q + W) && liq[q + W] < 250) break;
      }
      let sum = 0, high = 0, low = 255;
      for (const q of span) { const v = liq[q]; sum += v; if (v > high) high = v; if (v < low) low = v; }
      if (sum < span.length * 5) { for (const q of span) put_(q, 0); continue; } // poslední kapky se vsáknou
      if (high - low < 2) continue;
      const even = Math.floor(sum / span.length), rest = sum - even * span.length;
      span.forEach((q, n) => put_(q, even + (n < rest ? 1 : 0)));
    }
  }
}
/** Den a noc: 0 = půlnoc, 0,5 = poledne. */
const dayTime = (planet, time) => ((time / planet.day + .32) % 1 + 1) % 1;
const daylight = (planet, time) => (planet.rift ? .3 : smooth(.2, .32, dayTime(planet, time)) * (1 - smooth(.72, .84, dayTime(planet, time))));
