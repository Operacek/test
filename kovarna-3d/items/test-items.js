// Test databáze předmětů (ItemDB) pro page.ps1. Končí řádkem VSE PROSLO.
{ const e0 = console.error; console.error = (...a) => { say('CHYBA KONZOLE ' + a.join(' ').slice(0, 300)); e0(...a); }; }
while (!Game.isReady) await slp(50);
let bad = 0;
const ok = async (n, v, m = '') => { if (!v) bad++; await say((v ? 'OK    ' : 'CHYBA ') + n + (m ? ' ' + m : '')); };
await ok('ItemDB existuje', typeof ItemDB === 'object' && Array.isArray(ItemDB.list));
await ok('aspon 190 predmetu (po dokonceni vsech tabulek 700)', ItemDB.list.length >= 190, String(ItemDB.list.length));
const err = ItemDB.validate();
await ok('validace bez chyb', err.length === 0, err.slice(0, 5).join(' | '));
await ok('zadna dyka', !ItemDB.list.some(i => /dýk|dyk/i.test(i.name + i.id)));
await ok('jmena bez NaN a undefined', !ItemDB.list.some(i => /NaN|undefined|\[object/.test(i.name + i.text)));
await ok('ikony se vygeneruji', ItemDB.list.every(i => ItemDB.icon(i.id).startsWith('data:image/svg+xml')));
const t = ItemDB.by.p_health_3;
await ok('vse zdarma pri free', ItemDB.free && Object.keys(ItemDB.cost(t.id)).length === 0 && ItemDB.price(t.id) === 0);
ItemDB.free = false;
await ok('po vypnuti free plati receptura', Object.keys(ItemDB.cost(t.id)).length > 0 && ItemDB.price(t.id) > 0);
ItemDB.free = true;
await ok('mena Stripky', ItemDB.CUR.soft.name === 'Střípky');
await ok('bez herních chyb', !Game.errors, String(Game.errors || 0));
await say(bad ? 'SELHALO ' + bad : 'VSE PROSLO');
