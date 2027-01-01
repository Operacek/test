// Společná hra dvou oken. Spouští tools/test-net.ps1. První okno je hostitel a řídí druhé přes BroadcastChannel.
const Q = new URLSearchParams(location.search), CODE = Q.get('kod'), isGuest = Q.has('host'), bus = new BroadcastChannel('ridic-' + CODE);
const until = async (f, ms = 8000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = await f(); if (v && v !== 'TICHO') return true; await slp(60); } return false; };
await until(() => Game.isReady, 25000);
if (isGuest) {
  window.E = []; for (const k of ['error', 'warn']) { const o = console[k]; console[k] = (...a) => { E.push(a.map(q => q?.stack || String(q)).join(' ').slice(0, 260)); o(...a); }; }
  bus.onmessage = async ({ data }) => { if (!data.code) return; let v; try { v = await (0, eval)(`(async()=>{${data.code}})()`); } catch (e) { v = 'CHYBA ' + e.message; } bus.postMessage({ id: data.id, v }); };
  bus.postMessage({ hello: 1 });
  await new Promise(() => { });
}
let n = 0, bad = 0, hello; const wait = new Map(), met = new Promise(r => { hello = r; }), errs = [];
for (const k of ['error', 'warn']) { const o = console[k]; console[k] = (...a) => { errs.push(a.map(q => q?.stack || String(q)).join(' ').slice(0, 260)); o(...a); }; }
bus.onmessage = ({ data }) => { if (data.hello) hello(); else if (wait.has(data.id)) { wait.get(data.id)(data.v); wait.delete(data.id); } };
const R = code => new Promise(r => { const id = ++n; wait.set(id, r); bus.postMessage({ id, code }); setTimeout(() => r('TICHO'), 6000); });
const ok = async (name, v, more = '') => { if (!v) bad++; await say(`${v ? 'OK   ' : 'CHYBA'} ${name} ${more}`); };
Main.isSure = true; Main.clicks.fresh(); await until(() => Game.isRunning, 20000); Game.isGod = true;
const w = Game.world, p = Game.player; for (const k in ITEMS) p.inv[k] = 200; for (const t of TECHS) Research.techs[t.key] = 1;
for (let i = -3; i < 30; i++) for (let j = -14; j < 5; j++) w.set(20 + i, 95 + j, j < 0 ? 0 : 255, TID.rock);
Factory.place(w, 'm_chest', 22, 93).in.coal = 50; p.x = 28; p.y = 94.6;
await Net.host(true, CODE);
window.open(location.href + '&host=1', '_blank', 'noopener');
await met; const t0 = performance.now();
await R(`localStorage.setItem('kovarna-jmeno','Bára'); Main.begin(()=>Net.join('${CODE}')); return 1`);
await ok('připojení', await until(() => R('return Game.isRunning && Net.isClient'), 25000), Math.round(performance.now() - t0) + ' ms'); await R('Game.isGod=true');
const g = () => [...Net.players.values()][0], sum = 'let q=7;for(let i=0;i<W*H;i++)q=Math.imul(q,31)+w.den[i]*3+w.mat[i]|0;return q', same = async () => (await R(`const w=Game.world;${sum}`)) === eval(`(()=>{${sum}})()`);
await ok('stejná krajina', await until(same));
await ok('stejné stroje a výzkum', await until(() => R(`const b=[...Game.world.builds.values()]; return b.length===${w.builds.size} && b.some(q=>q.k==='m_chest'&&q.in.coal===50) && Research.techs.forge===1`)));
await R('Game.player.x=33;Game.player.y=94.6'); await ok('hráči se vidí', await until(() => Math.abs(g().x - 33) < 1) && await until(() => R(`return Math.abs([...Net.players.values()][0].x-${p.x})<1`)), JSON.stringify([g().x, g().y, p.x, await R('return [Game.player.x,Game.player.y,Game.player.dead,[...Net.players.values()].map(q=>[q.id,q.x,q.y,q.planet])]')]));
w.dig(40, 96, 1.8, 600, 3); await ok('výkop hostitele', await until(same));
await R("Game.act('dig',{x:36,y:96.5,r:1.25,p:600,l:1}); Game.act('dig',{x:36,y:96.5,r:1.25,p:600,l:1})"); await ok('výkop hosta a jeho kamení', await until(same) && await until(() => R('return Game.player.inv.rubble>0')));
g().inv = { in_bz: 40, in_fe: 60, coal: 10, fuel: 9, rubble: 40 }; Net.touchBag(g()); await until(() => R('return Game.player.inv.in_bz===40'));
await R("Game.act('place',{k:'m_chest',x:30,y:93,d:0})"); await ok('stavba hosta', await until(() => Factory.at(w, 30, 93)?.k === 'm_chest') && await until(() => R("return Factory.at(Game.world,30,93)?.k==='m_chest' && Game.player.inv.in_bz===36")));
const chest = Factory.at(w, 30, 93); await R(`Game.act('insert',{id:${chest.id},k:'coal',n:10})`); await ok('vložení do skladu', await until(() => chest.in.coal === 10) && await until(() => R(`return Game.world.builds.get(${chest.id}).in.coal===10 && !Game.player.inv.coal`)));
for (let i = 0; i < 5; i++) Factory.place(w, 'm_belt', 24 + i, 94, 0).items.push({ k: 'coal', p: .3 }); for (let i = 0; i < 5; i++) Net.touch(w, Factory.at(w, 24 + i, 94)); await ok('dopravník a věci na něm', await until(() => R("return Factory.at(Game.world,26,94)?.items.length>0")));
const m = Life.spawn(w, 'grazer', 37, 93); await ok('tvor u hosta', await until(() => R(`return Game.world.mobs.some(q=>q.id===${m.id})`))); m.x = 37; m.y = 94.2;
await R(`const m=Game.world.mobs.find(q=>q.id===${m.id}); for(let i=0;i<5;i++){ Game.act('shoot',{x:Game.player.x+.5,y:m.y,a:0}); await new Promise(r=>setTimeout(r,120)); }`); await ok('host tvora zasáhl', await until(() => m.hp < 30), m.hp + ' z 30');
await R("Net.chat('Ahoj <b>')"); await ok('chat', await until(() => $('log').textContent.includes('Bára: Ahoj <b>')));
await R("Game.act('craft',{id:'pl_fe',n:3})"); await ok('výroba hosta', await until(() => R('return Game.player.inv.pl_fe===3')));
Factory.place(w, 'm_pad', 42, 80); await until(() => R("return [...Game.world.builds.values()].some(b=>b.k==='m_pad')")); await R("Game.act('launch',{to:'selen'})"); await ok('host odletěl sám na Selen', await until(() => R("return Game.world.key==='selen' && !Game.isFlying"), 14000) && g().planet === 'selen' && Game.world.key === 'vesna');
const s = Game.worlds.selen; await R("Game.player.x=20;Game.player.y=Game.world.floorAt(20,40)-.3"); await slp(500); const fy = await R('return Game.player.y'); await R(`for(let i=0;i<4;i++) Game.act('dig',{x:20,y:${fy}+1,r:1.25,p:600,l:1})`); await ok('kope tam u hostitele', await until(() => s.den[s.i(20, Math.floor(fy + 1))] < SOLID));
const t1 = performance.now(); for (let i = 0; i < 40; i++) { Game.tick = Game.tick - Game.tick % Net.link.every; Net.step(); } await say('výměna ' + ((performance.now() - t1) / 40).toFixed(2) + ' ms' + (window.prenos ? ', přenos ' + Math.round(prenos() / 1024) + ' kB celkem' : ''));
await say('konzole hosta ' + JSON.stringify(await R('return [E, Game.errors||0]')) + ', hostitele ' + JSON.stringify([errs, Game.errors || 0]));
await say(bad ? 'SELHALO ' + bad : 'SPOJENÍ V POŘÁDKU');
