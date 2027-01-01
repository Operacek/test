// Test nového systému předmětů (Items2) pro page.ps1. Končí řádkem VSE PROSLO.
{ const e0 = console.error; console.error = (...a) => { say('CHYBA KONZOLE ' + a.join(' ').slice(0, 300)); e0(...a); }; }
while (!Game.isReady) await slp(50);
let bad = 0;
const ok = async (n, v, m = '') => { if (!v) bad++; await say((v ? 'OK    ' : 'CHYBA ') + n + (m ? ' ' + m : '')); };
await ok('Items2 existuje', typeof Items2 === 'object' && Array.isArray(Items2.list));
await ok('aspon 700 predmetu', Items2.list.length >= 700, String(Items2.list.length));
const err = Items2.validate();
await ok('validace bez chyb', err.length === 0, err.slice(0, 5).join(' | '));
await ok('zadna dyka', !Items2.list.some(i => /dýk|dyk/i.test(i.name + i.id)));
await ok('jmena bez NaN a undefined', !Items2.list.some(i => /NaN|undefined|\[object/.test(i.name + i.text)));
await ok('ikony se vygeneruji', Items2.list.every(i => Items2.icon(i.id).startsWith('data:image/svg+xml')));
await ok('vse zdarma pri free', Items2.free && Object.keys(Items2.cost('w_sword_4')).length === 0 && Items2.price('w_sword_4') === 0);
Items2.free = false;
await ok('po vypnuti free plati receptura', Object.keys(Items2.cost('w_sword_4')).length > 0 && Items2.price('w_sword_4') > 0);
Items2.free = true;
await ok('mena Stripky', Items2.CUR.soft.name === 'Střípky');
await ok('bez herních chyb', !Game.errors, String(Game.errors || 0));
await say(bad ? 'SELHALO ' + bad : 'VSE PROSLO');
