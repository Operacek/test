// Arch modelů do světa: barva (art/sprites.webp), směr povrchu a záře (art/sprites_n.webp), rozměry (art/sprites.js).
Bake.start();
const old = await Bake.old('art/sprites.js', 'ART'), oldColor = old && await Bake.image('art/sprites.webp'), oldNormal = old && await Bake.image('art/sprites_n.webp'), isKept = b => old?.[b.key]?.[2] === b.w && old[b.key][3] === b.h;
const WIDTH = 4096, PAD = 3, boxes = Object.entries(Sprites).map(([key, s]) => ({ key, s, w: s.fixed || Math.round(s.view[0] * 2 * s.px), h: s.fixed || Math.round(s.view[1] * 2 * s.px) })).sort((a, b) => b.h - a.h);
let x = PAD, y = PAD, row = 0;
for (const b of boxes) { if (x + b.w + PAD > WIDTH) { x = PAD; y += row + PAD * 2; row = 0; } b.x = x; b.y = y; x += b.w + PAD * 2; row = Math.max(row, b.h); }
const height = Math.ceil((y + row + PAD) / 256) * 256, make = () => { const c = document.createElement('canvas'); c.width = WIDTH; c.height = height; return c; }, color = make(), normal = make(), cc = color.getContext('2d'), nc = normal.getContext('2d');
nc.fillStyle = 'rgb(128,128,0)'; nc.fillRect(0, 0, WIDTH, height);
for (let q = 0; q < boxes.length; q += 28) {
  const part = boxes.slice(q, q + 28);
  await Bake.prepare(part.filter(b => !isKept(b)).map(b => Object.assign(b.s, { name: b.key })));
  for (const b of part) { if (isKept(b)) { const [ox, oy] = old[b.key]; for (const [c, i] of [[cc, oldColor], [nc, oldNormal]]) c.drawImage(i, ox, oy, b.w, b.h, b.x, b.y, b.w, b.h); continue; } cc.drawImage(Bake.render(b.s, b.w, b.h, 0, 3), b.x, b.y); nc.drawImage(Bake.render(b.s, b.w, b.h, 1, 2), b.x, b.y); }
}
await save('art/sprites.webp', color); await save('art/sprites_n.webp', normal);
const meta = Object.fromEntries(boxes.map(b => [b.key, [b.x, b.y, b.w, b.h, ...b.s.view.concat([0, 0]).slice(0, 4)]]));
await save('art/sprites.js', new Blob([`'use strict';\n// Vyrobil tools/bake.ps1, neupravovat ručně. Klíč: [x, y, šířka, výška v archu, půlšířka, půlvýška, posun x, posun y v polích]\nconst SHEET = ${JSON.stringify({ w: WIDTH, h: height })};\nconst ART = ${JSON.stringify(meta)};\n`]));
await say(`modelů: ${boxes.length}, arch ${WIDTH} x ${height}`);