// Arch ikon: předměty a stroje, každý SIZE x SIZE bodů. Výstup art/items.webp a art/items.js.
Bake.start();
const old = await Bake.old('art/items.js', 'ICONS'), oldSheet = old && await Bake.image('art/items.webp');
const SIZE = 384, COLS = 12, list = { ...Items };
for (const [key, s] of Object.entries(Sprites)) if (/^m_|^rocket$/.test(key)) { const m = Math.max(s.view[0], s.view[1]) * 1.06; list[key] = { map: s.map, mats: s.mats, view: [m, m], ang: [.5, .32] }; }
const keys = Object.keys(list), sheet = document.createElement('canvas');
sheet.width = COLS * SIZE; sheet.height = Math.ceil(keys.length / COLS) * SIZE;
const ctx = sheet.getContext('2d');
for (let q = 0; q < keys.length; q += 32) {
  const part = keys.slice(q, q + 32), isKept = k => old?.keys.includes(k);
  await Bake.prepare(part.filter(k => !isKept(k)).map(k => Object.assign(list[k], { name: k })));
  part.forEach((k, i) => { const at = [(q + i) % COLS * SIZE, Math.floor((q + i) / COLS) * SIZE]; if (isKept(k)) { const o = old.keys.indexOf(k); return ctx.drawImage(oldSheet, o % old.cols * SIZE, Math.floor(o / old.cols) * SIZE, SIZE, SIZE, ...at, SIZE, SIZE); } ctx.drawImage(Bake.render(list[k], SIZE, SIZE, 0, 3), ...at); });
}
await save('art/items.webp', sheet);
await save('art/items.js', new Blob([`'use strict';\n// Vyrobil tools/bake.ps1, neupravovat ručně.\nconst ICONS = ${JSON.stringify({ cols: COLS, rows: Math.ceil(keys.length / COLS), keys })};\n`]));
await say(`ikon: ${keys.length}`);