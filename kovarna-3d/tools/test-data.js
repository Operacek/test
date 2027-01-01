// Důkaz, že soubory data/*.js dávají přesně totéž co původní js/data.js. Končí řádkem VSE PROSLO.
// Obě verze se spustí zvlášť, každá ve vlastní funkci, a všechny jejich názvy se hluboce porovnají i s pořadím klíčů.
let bad = 0; const ok = async (n, v, m = '') => { if (!v) bad++; await say((v ? 'OK    ' : 'CHYBA ') + n + (m ? ' ' + m : '')); };
const read = async f => { const r = await fetch(f); if (!r.ok) throw new Error('chybí ' + f); return (await r.text()).replace(/\r/g, ''); };
const index = await read('index.html'), FILES = [...index.matchAll(/src="(data\/\w+\.js)"/g)].map(m => m[1]);
const was = await read('js/data.js'), now = (await Promise.all(FILES.map(read))).join('\n');

// názvy na nejvyšší úrovni: vyzkouší se každé slovo, za kterým je rovnítko
const words = src => [...new Set([...src.matchAll(/([A-Za-z_$][\w$]*)\s*=(?![=>])/g)].map(m => m[1]))];
const load = (src, names) => new Function('const window=undefined;' + src + `;return {${names.map(n => `get ${n}(){ return typeof ${n}==='undefined'?undefined:${n}; }`).join(',')}};`)();
const names = [...new Set([...words(was), ...words(now)])], A = load(was, names), B = load(now, names), own = n => { try { new Function(was + `;${n};`)(); return true; } catch { return false; } }, top = names.filter(own);

let seen = 0;
/** Vrátí cestu k prvnímu rozdílu, nebo prázdný text. */
const diff = (a, b, path) => {
  seen++; if (typeof a !== typeof b) return path + ' typ';
  if (typeof a === 'function') return String(a) === String(b) ? '' : path + ' funkce';
  if (a === null || b === null || typeof a !== 'object') return Object.is(a, b) ? '' : `${path}: ${a} / ${b}`;
  if (Array.isArray(a) !== Array.isArray(b)) return path + ' pole';
  const x = Object.keys(a), y = Object.keys(b); if (x.length !== y.length || x.some((k, i) => k !== y[i])) return path + ' klíče nebo jejich pořadí';
  for (const k of x) { const d = diff(a[k], b[k], path + '.' + k); if (d) return d; } return '';
};
await ok('index.html nacita osm souboru a ne data.js', FILES.length === 8 && !/src="js\/data\.js"/.test(index), FILES.length + '');
await ok('nasly se vsechny tabulky', ['METAL_NAMES', 'ITEMS', 'RARITY', 'HARVEST', 'TERRAIN', 'TID', 'GRADES', 'NODE_ITEM', 'NODE_COLOR', 'RECIPES', 'RECIPE', 'MACHINES', 'START_MACHINES', 'FUELS', 'TECHS', 'TECH', 'LOCKED_RECIPES', 'PLANETS', 'CREATURES', 'LOGS', 'QUESTS'].every(k => top.includes(k)), top.join());
const bads = top.map(n => diff(A[n], B[n], n)).filter(Boolean);
await ok('vsechny nazvy maji stejny obsah i poradi', !bads.length, bads.length ? bads.join(' | ') : `${top.length} nazvu, ${seen} hodnot`);
await ok('zadny nazev nepribyl', names.filter(n => !top.includes(n) && B[n] !== undefined && A[n] === undefined).length === 0);
const clean = s => s.split('\n').filter(l => l.trim() && l !== "'use strict';" && !/^\/\*\* .* \*\/$/.test(l)).join('\n');
await ok('kod je stejny radek po radku', clean(was) === clean(now));
const broken = now.replace("rubble: 12", "rubble: 13"); await ok('porovnani pozna i jednu zmenenou cislici', broken !== now && !!diff(A.MACHINES, load(broken, names).MACHINES, 'MACHINES'));
await say(bad ? 'SELHALO ' + bad : 'VSE PROSLO');
