'use strict';
/**
 * Jádro v Rustu: krajina, kopání, rostliny a nárazy do země. Dává stejné výsledky jako JavaScript, jen rychleji.
 * Když ho prohlížeč nespustí, zůstanou v platnosti původní metody světa a hra běží dál.
 */
const Rust = {
  core: null,
  async init() {
    try { const { instance } = await WebAssembly.instantiate(Uint8Array.from(atob(CORE_WASM), c => c.charCodeAt(0))); this.core = instance.exports; } catch (e) { return console.warn('Jádro v Rustu se nespustilo, počítá JavaScript.', e); }
    this.old = typeof FinalizationRegistry === 'undefined' ? null : new FinalizationRegistry(id => this.core.world_free(id)); // zapomenuté světy uvolní paměť
    for (const k in RustWorld) { const js = World.prototype[k], rs = RustWorld[k]; World.prototype[k] = function (...a) { return Rust.use(this) ? rs.apply(this, a) : js.apply(this, a); }; }
  },
  /** Připraví jádro pro svět. @returns jestli pro něj počítá Rust */
  use(w) {
    if (!this.core || w.isJs || w.p.isTown || w.edits.size) return false;
    const size = w.p.isIsland ? Home.radius : w.p.isDungeon ? -w.p.rooms : 0; if (w.rid && w.rsize === size) return true;
    if (w.rid) { this.old?.unregister(w); this.core.world_free(w.rid); }
    const p = w.p, l = w.look, flat = [size, p.sea, p.hill, p.peak, p.mesa || 0, ...l.grass[0], ...l.grass[1], ...l.soil, ...l.rock[0], ...l.rock[1], ...l.sand, ...l.snow, l.leaf.length, 0, 0, ...l.leaf.flat(), p.ores.length, ...p.ores.flatMap(([k, n]) => [...linear(ORE_LOOK[k]), n]), p.flora.length, ...p.flora.flatMap(([m, n, a, b]) => [n, a, b, STONES[m] ? 1 : 0])];
    const at = this.core.setup(); new Float64Array(this.core.memory.buffer, at, 256).fill(0).set(flat); // nejdřív adresa: volání může paměť zvětšit
    w.rid = this.core.world_new(w.seed >>> 0); w.rsize = size; this.old?.register(w, w.rid, w); return true;
  },
  /** Síť, platí jen do dalšího volání jádra. */
  mesh(at) { return new Float32Array(this.core.memory.buffer, at, this.core.mesh_len()); },
  chunk(w, x, z, size) { const data = this.mesh(this.core.chunk(w.rid, x, z, size)); return { data, lo: this.core.lowest(), hi: this.core.highest() }; },
  out(at, n) { return new Float64Array(this.core.memory.buffer, at, n); },
};
/** Metody světa, které převzal Rust. Stránka si o rozkopaných čtvercích vede jen přehled pro kreslení. */
const RustWorld = {
  openTile(tx, tz) {
    const k = this.key2(tx, tz); let t = this.tiles.get(k); if (t) return t;
    Rust.core.tile_open(this.rid, tx, tz); t = { tx, tz, blocks: new Map(), lo: Rust.core.lowest(), hi: Rust.core.highest() }; this.tiles.set(k, t);
    for (let y = Math.floor((t.lo - 1) / TILE); y <= Math.floor((t.hi + 1) / TILE); y++) this.block(t, y);
    for (let s = 32; s <= 2048; s *= 2) this.dugIn.add(Math.floor(tx * TILE / s) * s + ',' + Math.floor(tz * TILE / s) * s + ',' + s);
    return t;
  },
  node(x, y, z) { return Rust.core.node(this.rid, x, y, z); },
  den(x, y, z) { return Rust.core.density(this.rid, x, y, z); },
  floor(x, y, z) { return Rust.core.floor(this.rid, x, y, z); },
  sky(x, y, z) { return Rust.core.sky(this.rid, x, y, z); },
  ray(e, d, far) { return Rust.core.ray(this.rid, ...e, ...d, far); },
  carve(c, r, sign) {
    const q = Rust.out(Rust.core.carve(this.rid, ...c, r, sign > 0 ? 1 : 0), 3 + this.p.ores.length).slice(), got = {}; if (q[1]) got.soil = q[1]; if (q[2]) got.rock = q[2]; this.p.ores.forEach(([k], i) => { if (q[3 + i]) got[k] = q[3 + i]; });
    this.markDug(c, r); return { n: q[0], got };
  },
  meshOf(t, by) { const m = Rust.mesh(Rust.core.block_mesh(this.rid, t.tx, t.tz, by)); return m.length ? m : null; },
  push(p) { const o = Rust.out(Rust.core.push_out(this.rid, p.x, p.y, p.z, p.vx, p.vy, p.vz), 7); [, p.x, p.y, p.z, p.vx, p.vy, p.vz] = o; return o[0] ? [0, 1, 0] : null; },
  packDug() { const l = []; for (const t of this.tiles.values()) for (const b of t.blocks.values()) { const at = Rust.core.block_data(this.rid, t.tx, t.tz, b.y, 0); if (!at) continue; const d = new Float32Array(Rust.core.memory.buffer, at, TILE ** 3), a = new Int16Array(TILE ** 3); for (let i = 0; i < a.length; i++) a[i] = d[i] === d[i] ? Math.round(clamp(d[i], -500, 500) * 64) : -32768; l.push([t.tx, t.tz, b.y, a]); } return l; },
  unpackDug(l) { for (const [tx, tz] of l) this.openTile(tx, tz); for (const [tx, tz, y, a] of l) { this.block(this.openTile(tx, tz), y); const at = Rust.core.block_data(this.rid, tx, tz, y, 1), d = new Float32Array(Rust.core.memory.buffer, at, TILE ** 3); for (let i = 0; i < a.length; i++) d[i] = a[i] === -32768 ? NaN : a[i] / 64; } },
  grow(cx, cz, k) {
    const at = Rust.core.cell(this.rid, cx, cz), n = Rust.out(at, 1)[0], q = Rust.out(at, 1 + n * 12), F = this.p.flora;
    return Array.from({ length: n }, (_, i) => { const o = 1 + i * 12, isOre = q[o] >= F.length, model = isOre ? 'ore' : F[q[o]][0], item = isOre ? this.p.ores[q[o + 1]][0] : STONES[model] || 'biomass', g = { i, cell: k, model, x: q[o + 2], y: q[o + 3], z: q[o + 4], yaw: q[o + 5], s: q[o + 6], h: q[o + 7], seed: q[o + 8], tint: [q[o + 9], q[o + 10], q[o + 11]], item }; if (isOre) g.glow = .12; return g; });
  },
};