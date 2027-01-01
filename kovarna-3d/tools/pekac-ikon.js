// Pekáč ikon: vyfotí skutečný 3D model kusu zbroje tak, jak je vidět na postavě. Bez těla, s průhledným pozadím
// a pro všechny kusy se stejným světlem. Kus se oblékne na hrdinu (stejný kód jako zkušební režim), takže ikona odpovídá hře.
// Použití ze skriptu pro tools/page.ps1: await Pekac.start(); const platno = await Pekac.ikona('paladin_11', 'helma', 192);
const Pekac = (() => {
  const c = document.getElementById('c'), gl = c.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: true }); let h, K, v3, Q, M4;
  /**
   * Pohled na každé místo: az otočení (0 = zepředu, kladné = z levého boku hrdiny), el výška kamery, okraj kolem kusu,
   * pul = jen levý kus z dvojice (jinak by byla ikona široká a uprostřed prázdná), rot = pootočení ikony.
   */
  const POHLED = { helma: { az: .55, el: .08 }, ramena: { az: .75, el: .30, pul: .02 }, hrud: { az: .38, el: .06 }, naramky: { az: 1.15, el: .10, pul: .10, rot: -.55 }, rukavice: { az: .95, el: .05, pul: .10, rot: -.45 }, opasek: { az: .35, el: .22 }, kalhoty: { az: .35, el: .05 }, boty: { az: .80, el: .20 } };
  const ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const start = async () => {
    gl.getExtension('EXT_color_buffer_float'); Hrdina.init(gl); ({ Kresli: K, v3, Q } = Hrdina); M4 = K.M4; Hrdina.Vybava.init(gl, '/art/vybava/'); const tex = {}; for (const n of ['m2', 'm3', 'z0', 'z3', 'nm', 'nz', 'cm', 'cz']) { const i = new Image(); i.src = `/art/hrdinove/${n}.jpg`; await i.decode(); gl.activeTexture(gl.TEXTURE10); tex[n] = Hrdina.texture(i); }
    h = Hrdina.create({ gl, data: HRDINOVE_DATA, mesh: new Hrdina.Sit(HRDINOVE_DATA), tex }); h.dress({ sex: 'm', head: 0, tone: 2, hair: 0, hairC: '#3b281d', beardC: '#3b281d', irisC: '#5f7f96', beard: 0, sval: .2, vaha: 0, stihlost: 0, vyska: 0, weapon: 'nic' });
  };
  /** Kosti postavy pro grafiku, stejný zápis jako v hra.js. */
  const kosti = p => { const o = new Float32Array(112 * 4), zapis = (q, b, e) => { const t = v3.sub(p.Q[b], Q.rot(q, p.J[b])); o.set([q[0], q[1], q[2], q[3], .5 * (t[0] * q[3] + t[1] * q[2] - t[2] * q[1]), .5 * (-t[0] * q[2] + t[1] * q[3] + t[2] * q[0]), .5 * (t[0] * q[1] - t[1] * q[0] + t[2] * q[3]), -.5 * (t[0] * q[0] + t[1] * q[1] + t[2] * q[2])], e); }; for (let b = 0; b < p.names.length; b++) zapis(p.G[b], b, b * 8); p.twists().forEach(([q, b], i) => zapis(q, b, (p.names.length + i) * 8)); return o; };
  const snimek = (B, V, r, cx, cy, px) => { // kolmý pohled: cx, cy střed v rovině kamery, r poloměr záběru
    const e = [Math.sin(V.az) * Math.cos(V.el), Math.sin(V.el), Math.cos(V.az) * Math.cos(V.el)], cil = [0, 1, 0], oko = v3.add(cil, e, 4), VM = M4.look(oko, cil); const P = M4.ortho(r, .1, 8), posun = new Float32Array(ID); posun[12] = -cx; posun[13] = -cy; const M = M4.mul(P, M4.mul(posun, VM)), SL = M4.mul(M4.ortho(1.3, 0, 8), M4.look(v3.add(cil, v3.norm([.62, .66, .58]), 4), cil));
    // světlo drží vůči kameře: scéna se natočí tak, aby hlavní světlo svítilo vždycky zleva shora
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, K.sfbo); gl.viewport(0, 0, K.SIZE, K.SIZE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); const model = M4.frame([0, 0, 0], [Math.cos(V.sv), 0, -Math.sin(V.sv)], [0, 1, 0], [Math.sin(V.sv), 0, Math.cos(V.sv)]); h.odev.kresli(K.P.dOdev, { uM: SL, uModel: model, uB: B }); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); c.width = c.height = px; gl.viewport(0, 0, px, px); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, K.smap); h.odev.kresli(K.P.odev, { uM: M, uModel: model, uB: B, uEye: oko, uS: 5, uL: SL, uClay: 0, uGlow: .25 }); gl.bindVertexArray(null); gl.finish();
  };
  /** Kde na snímku kus opravdu je. Vrací střed a poloměr v metrech. */
  const obrys = (r, cx, cy, px) => { const b = new Uint8Array(px * px * 4); gl.readPixels(0, 0, px, px, gl.RGBA, gl.UNSIGNED_BYTE, b); let x0 = px, x1 = -1, y0 = px, y1 = -1; for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) if (b[(y * px + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : { x0, x1, y0, y1, cx: cx + ((x0 + x1 + 1) / px - 1) * r, cy: cy + ((y0 + y1 + 1) / px - 1) * r, r: Math.max(x1 - x0 + 1, y1 - y0 + 1) / px * r }; };
  /** Vyfotí jeden kus. @returns plátno velikosti × velikost s průhledným pozadím */
  const ikona = async (set, kus, velikost = 192, sex = 'm') => {
    await Hrdina.Vybava.nacti('set_' + set); const S = h.S; if (S.sex !== sex) h.dress({ sex, sval: sex === 'z' ? 0 : .2 }); S.kusy = { [kus]: set }; const klid = { v: 0, side: 0, act: 0, time: 0, pace: .7, air: false, vy: 0, lean: [0, 0], yaw: 0 }; for (let i = 0; i < (['hrud', 'kalhoty'].includes(kus) ? 40 : 3); i++) h.play(klid, 1 / 60); const V = { ...POHLED[kus], sv: 0 }, B = kosti(h.names); V.sv = -(V.az - .30); V.az = .30; // postava se natočí, kamera i světlo stojí
    snimek(B, V, 1.25, 0, 0, 512); let o = obrys(1.25, 0, 0, 512); if (!o) return null;
    const pul = POHLED[kus].pul !== undefined; if (pul) { // z dvojice nech tu bližší: rozděl snímek v místě svislé mezery
      const b = new Uint8Array(512 * 512 * 4); gl.readPixels(0, 0, 512, 512, gl.RGBA, gl.UNSIGNED_BYTE, b); const sl = Array.from({ length: 512 }, (_, x) => { let n = 0; for (let y = 0; y < 512; y++) if (b[(y * 512 + x) * 4 + 3] > 20) n++; return n; }); const casti = []; let z = -1; for (let x = 0; x <= 512; x++) { if (sl[x] && z < 0) z = x; if (!sl[x] && z >= 0) { casti.push([z, x, sl.slice(z, x).reduce((p, q) => p + q, 0)]); z = -1; } } casti.sort((p, q) => q[2] - p[2]); const [a, d] = casti[0]; let y0 = 512, y1 = -1; for (let y = 0; y < 512; y++) for (let x = a; x < d; x++) if (b[(y * 512 + x) * 4 + 3] > 20) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } o = { cx: ((a + d) / 512 - 1) * 1.25, cy: ((y0 + y1 + 1) / 512 - 1) * 1.25, r: Math.max(d - a, y1 - y0 + 1) / 512 * 1.25, jen: [a, d] };
    }
    const rot = POHLED[kus].rot || 0, r = o.r * 1.06 * (rot ? 1.06 : 1); snimek(B, V, r, o.cx, o.cy, 768); const meziplatno = document.createElement('canvas'); meziplatno.width = meziplatno.height = 768; const m = meziplatno.getContext('2d'); if (o.jen) { const kx = x => ((x / 512 * 2 - 1) * 1.25 - o.cx) / r * 384 + 384; m.beginPath(); m.rect(kx(o.jen[0]) - 2, 0, kx(o.jen[1]) - kx(o.jen[0]) + 4, 768); m.clip(); } m.drawImage(c, 0, 0);
    const v = document.createElement('canvas'); v.width = v.height = velikost; const g = v.getContext('2d'); g.imageSmoothingQuality = 'high'; g.translate(velikost / 2, velikost / 2); g.rotate(rot); g.drawImage(meziplatno, -velikost / 2, -velikost / 2, velikost, velikost); return v;
  };
  return { start, ikona, POHLED, gl };
})();
