// Upeče všechny ikony jednoho zaměření do atlasů art/ikony. window.ZAM = zaměření, window.OD a window.DO omezí sety (jen na zkoušku).
// kovarna-3d\tools\page.ps1 -Page tools/pekac-ikon.html -Script kovarna-3d\tools\pec-ikony.js -Seconds 900 -Pre 'window.ZAM="mag";'
// Řádek = set, sloupec = místo v pořadí MISTA. Sloupce 8 a 9 jsou hruď a kalhoty ve střihu pro ženu.
const MISTA = ['helma', 'ramena', 'hrud', 'naramky', 'rukavice', 'opasek', 'kalhoty', 'boty'], SLOUPCE = [...MISTA.map(k => [k, 'm']), ['hrud', 'z'], ['kalhoty', 'z']], V = 192, z = window.ZAM, T0 = performance.now(), chybi = []; await Pekac.start();
const C = document.createElement('canvas'), g = C.getContext('2d'); C.width = SLOUPCE.length * V; C.height = 20 * V; const jine = new Set();
for (let n = window.OD || 0; n < (window.DO || 20); n++) {
  const set = `${z}_${String(n).padStart(2, '0')}`, a = await Hrdina.Vybava.nacti('set_' + set); { const { c } = a.o, K = Hrdina.Vybava.KUSY; for (let i = 0; i < c.length; i++) if (c[i] >> 4) jine.add(K[c[i] & 15]); }
  for (let s = 0; s < SLOUPCE.length; s++) { const [k, sex] = SLOUPCE[s], v = await Pekac.ikona(set, k, V, sex); if (v) g.drawImage(v, s * V, n * V); else chybi.push(`${set} ${k} ${sex}`); }
  if (n % 5 === 4) await say(`${z} ${n + 1}/20 za ${Math.round((performance.now() - T0) / 1000)} s`);
}
const blob = (c, q) => new Promise(r => c.toBlob(r, 'image/webp', q)), M = document.createElement('canvas'); M.width = C.width / 2; M.height = C.height / 2; const m = M.getContext('2d'); m.imageSmoothingQuality = 'high'; m.drawImage(C, 0, 0, M.width, M.height); await save(`art/ikony/${z}.webp`, await blob(C, .88)); await save(`art/ikony/${z}-96.webp`, await blob(M, .9));
await say(`${z} hotovo, prázdných ${chybi.length} ${chybi.slice(0, 8).join(', ')}; jiný střih pro ženu má: ${[...jine].join(', ') || 'nic'}; gl ${Pekac.gl.getError()}`);
