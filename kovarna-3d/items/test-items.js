// Test databáze předmětů (ItemDB) a jejího zapojení do hry (Veci) pro page.ps1. Končí řádkem VSE PROSLO.
{ const e0 = console.error; console.error = (...a) => { say('CHYBA HRY ' + a.join(' ').slice(0, 300)); e0(...a); }; }
while (!Game.isReady) await slp(50);
window.requestAnimationFrame = () => 0; await slp(100);
let bad = 0;
const ok = async (n, v, m = '') => { if (!v) bad++; await say((v ? 'OK    ' : 'CHYBA ') + n + (m ? ' ' + m : '')); }, L = ItemDB.list, pocet = c => L.filter(i => i.cat === c).length;

// ---------- Tabulky ----------
await ok('713 predmetu', L.length === 713, String(L.length));
await ok('pocty po tabulkach', L.length - pocet('weapon') - pocet('armor') - pocet('house') - pocet('decor') === 197 && pocet('weapon') === 72 && pocet('armor') === 192 && pocet('house') + pocet('decor') === 252);
const err = ItemDB.validate().filter(e => !/chce neznámé/.test(e) || !Object.keys(ITEMS).some(k => e.endsWith(' ' + k))); await ok('validace bez chyb', !err.length, err.slice(0, 5).join(' | '));
await ok('zadna dyka', !L.some(i => /dýk|dyk/i.test(i.name + i.id)));
await ok('texty bez NaN a undefined', !L.some(i => /NaN|undefined|\[object/.test(i.name + i.text)));
await ok('ikony se vygeneruji', L.every(i => ItemDB.icon(i.id).startsWith('data:image/svg+xml')));
await ok('nic nekoliduje se starymi predmety', L.every(i => ITEMS[i.id].db) && ['ore_cu', 'medkit', 'pl_fe'].every(k => ITEMS[k] && !ITEMS[k].db));
await ok('kazda vybava ma vlastni cislo a misto', Veci.kusy.size === 264 && L.filter(Veci.jeVybava).every(i => Veci.SLOT[i.slot] !== undefined));
await ok('stare recepty, trh a cile zustaly', !RECIPES.some(r => r.id.startsWith('db_')) && !Market.goods().some(k => ITEMS[k].db) && !Goals.lines.some(l => ITEMS[l.icon]?.db));

// ---------- Ekonomika ----------
{ const v = Market.base; await ok('vsechno ma cenu', L.every(i => Number.isFinite(v[i.id]) && v[i.id] > 0));
  const nikde = L.filter(i => i.cat !== 'loot' && (!RECIPE['db_' + i.id] || !Object.keys(i.craft).every(k => ITEMS[k] && v[k]))); await ok('vsechno krome koristi jde vyrobit', !nikde.length, nikde.slice(0, 4).map(i => i.id).join());
  const zisk = L.filter(i => i.craft && v[i.id] > Object.entries(i.craft).reduce((s, [k, n]) => s + v[k] * n, 0) * 1.17 && !Object.keys(i.craft).some(k => k.startsWith('l_'))); await ok('bez ulovene koristi se neda vydelavat donekonecna', !zisk.length, zisk.slice(0, 4).map(i => i.id).join());
  const cast = new Set(Veci.CASTI.map(c => c[0])), lze = new Set(L.filter(i => i.cat === 'loot' && Veci.mobi.includes(i.id.split('_')[1]) && cast.has(i.id.split('_')[2])).map(i => i.id)); await ok('vsechna korist muze padnout', lze.size === 84 && Veci.mobi.length === 14); }

// ---------- Ve hře ----------
Main.isSure = true; await Main.fresh(); Hero.name = 'Test'; Clicks.pick(0); if (UI.page) UI.close(); const p = Game.player, D = Home.data, stav = () => JSON.stringify([p.inv, D.store, p.credits]);
const zprava = []; { const m0 = UI.message.bind(UI); UI.message = (t, ...a) => { zprava.push(t); m0(t, ...a); }; }
{ const s = stav(); Veci.koupit('w_sword_0', 1); Veci.prodat('w_sword_0', 1); Veci.vyrobit('w_sword_0', 1); Veci.doVybavy('w_sword_0'); Veci.pouzit('p_health_0'); await ok('mimo mesto a dilnu se nic nestane', s === stav() && !D.jobs.length); }
{ const r0 = Math.random; let n = 0; for (let i = 0; i < 3000; i++) { const s = Object.values(p.inv).reduce((a, b) => a + b, 0); Veci.korist(1 + i % 99, 0); if (Object.values(p.inv).reduce((a, b) => a + b, 0) > s) n++; } await ok('korist pada asi z tretiny nepratel', n > 850 && n < 1200 && Object.keys(p.inv).every(k => ITEMS[k]), String(n)); Math.random = r0; for (const k in p.inv) delete p.inv[k]; Veci.korist(50, 2); await ok('vudce a boss ji ma vzdy', Object.entries(p.inv).some(([k, c]) => k.startsWith('l_') && c === 3)); }
{ for (let i = 0; i < 8; i++) Hero.event([3, 10, 5, 20, 1, 0, 0]); await ok('korist jde i pres opravdovou porazku', Object.keys(p.inv).filter(k => k.startsWith('l_')).length > 1); }

// výroba na ostrově
await Home.travel(); D.builds.push({ k: 'workshop', x: 0, y: 8, z: 0, r: 0 }); D.store = {}; for (const k in p.inv) delete p.inv[k]; p.inv.biomass = 200; p.inv.l_grazer_fang = 1;
const vyrob = (id, n) => { Veci.vyrobit(id, n); for (let i = 0; i < 60 * 200 && D.jobs.length; i++) Home.step(1 / 60); };
vyrob('m_10_crush', 6); vyrob('m_10_ingot', 2); await ok('z biomasy jsou ingoty', D.store.m_10_ingot === 2 && !D.store.m_10_crush, JSON.stringify(D.store)); vyrob('w_sword_0', 1); await ok('mec se vyrobi a suroviny zmizi', D.store.w_sword_0 === 1 && !D.store.m_10_ingot && !p.inv.l_grazer_fang);
{ UI.open('island'); sub.island = 'craft'; UI.html = null; UI.render(); await ok('z vyroby vede cesta ke katalogu', !!document.querySelector('#win [data-a="page:katalog"]')); Clicks.page('katalog'); UI.render(); await ok('v dilne jsou tlacitka Vyrobit', !!document.querySelector('#win [data-a^="vecdelej"]') && !document.querySelector('#win [data-a^="veckup"]')); UI.close(); Clicks.out('w_sword_0'); }

// výbava
{ const pred = Hero.list().length, a0 = Hero.v.attack; await ok('mec jde do vybavy', Veci.doVybavy('w_sword_0') && !p.inv.w_sword_0 && Hero.list().length === pred + 1); const i = Hero.list().at(-1); await ok('jmenuje se podle databaze', Hero.itemName(i) === 'Učňovský meč', Hero.itemName(i)); await ok('batoh ho rovnou ukaze', UI.gear === 'b0' && Pages.bag()[1].includes('Učňovský meč') && !Pages.bag()[1].includes('jen z dungeonu')); Clicks.wear(); await ok('a da se obleknout', Hero.itemName(Hero.list()[0]) === 'Učňovský meč' && Hero.v.attack === a0, `${a0} ${Hero.v.attack}`);
  p.inv.w_sword_11 = 1; Veci.doVybavy('w_sword_11'); Clicks.wear(); await ok('vysoka uroven se obleknout neda', Hero.itemName(Hero.list()[0]) === 'Učňovský meč'); const it = ItemDB.by.w_sword_11, q = Hero.list().at(-1); await ok('vykupni cena sedi s Rustem', Veci.vykup(it) === q.price, `${Veci.vykup(it)} ${q.price}`);
  let bad2 = []; for (const x of L.filter(Veci.jeVybava)) { if (Hero.list().length >= SLOTS + 50) while (Hero.list().length > SLOTS) Hero.core.rpg_drop(0); p.inv[x.id] = 1; if (!Veci.doVybavy(x.id)) { bad2.push(x.id); continue; } const g = Hero.list().at(-1); if (Hero.itemName(g) !== x.name || g.slot !== Veci.SLOT[x.slot] || g.rarity !== x.rar || g.level !== x.level) bad2.push(x.id); } await ok('vsech 264 kusu projde do vybavy spravne', !bad2.length, bad2.slice(0, 4).join());
  while (Hero.list().length < SLOTS + 60) Hero.core.rpg_add(0, 0, 1, 1, 0); p.inv.w_bow_0 = 1; await ok('plna vybava nic nespolkne', !Veci.doVybavy('w_bow_0') && p.inv.w_bow_0 === 1); while (Hero.list().length > SLOTS) Hero.core.rpg_drop(0); }

// uložení
{ p.inv.p_luck_2 = 7; Veci.doVybavy('w_bow_0'); await Save.now(); Main.saved = await Save.load(); await Main.resume(); await ok('batoh i vybava prezijou ulozeni', Game.player.inv.p_luck_2 === 7 && Hero.itemName(Hero.list().at(-1)) === ItemDB.by.w_bow_0.name && Hero.itemName(Hero.list()[0]) === 'Učňovský meč'); }

// obchod
await Home.travel('town'); { const p = Game.player; p.credits = 1e6; for (const k in p.inv) delete p.inv[k]; const c0 = p.credits, cena = Veci.cena('a_helm_heavy_4'); Veci.koupit('a_helm_heavy_4', 1); await ok('nakup stoji, co je napsano', p.inv.a_helm_heavy_4 === 1 && p.credits === c0 - cena, String(cena)); Veci.koupit('l_grazer_hide', 1); await ok('korist koupit nejde', !p.inv.l_grazer_hide); Veci.koupit('a_helm_heavy_4', -5); Veci.koupit('a_helm_heavy_4', NaN); await ok('nesmyslny pocet nic neudela', p.inv.a_helm_heavy_4 === 1 && p.credits === c0 - cena); Veci.prodat('a_helm_heavy_4', 1); await ok('prodej vynese min nez nakup', !p.inv.a_helm_heavy_4 && p.credits < c0);
  const levne = L.filter(i => Veci.jeVybava(i) && Veci.cena(i.id) < Veci.vykup(i)); await ok('koupit vybavu a hned prodat se nevyplati', !levne.length, levne.slice(0, 3).map(i => i.id).join());
  UI.open('katalog'); let vady = []; for (const [k] of Veci.DRUHY) { sub.veci = k; const h = Pages.katalog()[1].replace(/data:image[^"]*/g, ''); if (/undefined|NaN|\[object/.test(h)) vady.push(k); } sub.veci = 'armor'; UI.html = null; UI.render(); await ok('katalog ukaze vsech 192 kusu vystroje', document.querySelectorAll('#win .rowi').length === 192 && !vady.length, vady.join()); await ok('ve meste jde kupovat', !!document.querySelector('#win [data-a^="veckup"]') && !document.querySelector('#win [data-a^="vecdelej"]')); const ic = document.querySelector('#win .rowi .ic'); await ok('ikona je videt', getComputedStyle(ic).backgroundImage.startsWith('url("data:image/svg')); UI.close();
  UI.open('menu'); await ok('v nabidce Esc jsou Predmety', !!document.querySelector('#win [data-a="top:katalog"]')); await ok('nic zdarma v bezne nabidce', !/vzit|dbtake/.test(Pages.menu()[1] + Pages.katalog()[1])); UI.close(); }

// lektvary
{ const p = Game.player; for (const k of ['p_health_1', 'p_energy_1', 'p_might_3', 'p_haste_2', 'p_guard_1', 'p_luck_0', 'p_sight_0', 'p_breath_0', 'f_3']) p.inv[k] = 2; await ok('ve meste se lecit netreba', !Veci.pouzit('p_health_1') && p.inv.p_health_1 === 2); await Home.travel('vesna'); Hero.read(); const a0 = Hero.v.attack, h0 = Hero.v.haste;
  Hero.core.rpg_heal(-.6); Hero.read(); const hp = Hero.v.hp; Hero.drink = 0; await ok('lektvar zdravi leci', Veci.pouzit('p_health_1') && Hero.v.hp > hp && p.inv.p_health_1 === 1); await ok('dalsi az za chvili', !Veci.pouzit('f_3') && p.inv.f_3 === 2); Hero.drink = 0; await ok('jidlo take', Veci.pouzit('f_3')); Veci.pouzit('p_might_3'); Veci.pouzit('p_haste_2'); await ok('sila a rychlost', Math.abs(Hero.v.attack / a0 - 1.24) < .001 && Math.abs(Hero.v.haste - h0 - .18) < .001); Veci.pouzit('p_guard_1');
  Veci.pouzit('p_luck_0'); Veci.pouzit('p_sight_0'); await ok('stesti a svetlo', Veci.stesti[0] > Game.time && Veci.svetlo([0, 0, 0])?.length === 7);
  while (Hero.v.level < 60) Lad.uroven(); await Home.travel('kryos'); const mrzne = () => { const q = Game.player; q.warned = -99; q.hp = 90; for (let i = 0; i < 30; i++) Game.step(1 / 60); return q.warned > 0; }; Veci.dech = 0; const bez = mrzne(); Game.player.inv.p_breath_0 = 1; const vypil = Veci.pouzit('p_breath_0'), s = mrzne(); await ok('lektvar dechu chrani pred mrazem', Game.world.key === 'kryos' && vypil && bez && !s, `${bez} ${s}`); }
{ const veta = Object.keys(Veci.UCINKY).every(u => L.some(i => i.use === u)); await ok('kazdy ucinek ma predmet', veta && L.filter(i => i.use).every(i => Veci.UCINKY[i.use])); }

// zkušební režim
{ Ladeni.zal = 'veci'; const h = Pages.debug()[1]; await ok('zkusebni rezim rozdava predmety', /lad:vzit:w_sword_0/.test(h)); Clicks.lad('vzit', 'w_sword_0'); Clicks.lad('vzit', 'nesmysl'); await ok('a jen ty, co existuji', Game.player.inv.w_sword_0 === 1 && !('nesmysl' in Game.player.inv)); Ladeni.zal = 'obleceni'; }
await ok('bez hernich chyb', !Game.errors, String(Game.errors || 0));
await say(bad ? 'SELHALO ' + bad : 'VSE PROSLO');
