// Testy moderního hráčského rozhraní (ElvUI styl) pro page.ps1 (Edge bez GPU).
{ const e0 = console.error; console.error = (...a) => { say('CHYBA KONZOLE ' + a.join(' ').slice(0, 300)); e0(...a); }; }
while (!Game.isReady) await slp(50);
window.requestAnimationFrame = () => 0;
await slp(100);
Main.isSure = true;
await Main.fresh();
Gfx.render = () => { for (const k in Gfx.live) Gfx.live[k].n = 0; Gfx.fxN = 0; };
Gfx.ready = async () => {};

let bad = 0;
const ok = async (n, v, m = '') => { if (!v) bad++; await say((v ? 'OK    ' : 'CHYBA ') + n + (m ? ' ' + m : '')); };

// 1. Spuštění hrdiny a vykreslení HUDu
if (UI.page === 'class') { Hero.name = 'UITester'; Clicks.pick(1); }
UI.close();
for (let i = 0; i < 10; i++) { Game.step(1 / 60); Game.draw(1 / 60); }

// 2. Kontrola, že se načetl vzhled i prvky, které na něm stojí
const rootStyle = getComputedStyle(document.documentElement);
const uiBarva = rootStyle.getPropertyValue('--a').trim(), uiPrvky = rootStyle.getPropertyValue('--p-gold').trim();
await ok('theme.css a prvky.css nacteno', !!uiBarva && !!uiPrvky, uiBarva);
await ok('ikony, vaky, mounti a zkusebni rezim jsou zapojene', typeof Ikony === 'object' && typeof Mounty === 'object' && Ladeni.zalozky.length > 8 && ItemDB.list.some(i => i.cat === 'bag'));

// 3. Existence prvků HUDu
const hudIds = ['gw', 'gwmenu', 'bar', 'orb', 'skl', 'skr', 'stam', 'xp', 'mini', 'party', 'foe'];
const missing = hudIds.filter(id => !$(id));
await ok('vsechny prvky HUD existuji', missing.length === 0, missing.join(', '));

// 4. Zaoblené rohy a viditelnost
const barStyle = getComputedStyle($('bar'));
const menuStyle = getComputedStyle($('gwmenu'));
await ok('zaobleni akcni listy a menu', parseFloat(barStyle.borderRadius) > 0 && parseFloat(menuStyle.borderRadius) > 0, `${barStyle.borderRadius} / ${menuStyle.borderRadius}`);

// 5. Geometrie a kontrola překryvů
const overlap = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
const rBar = $('bar').getBoundingClientRect();
const rMini = $('mini').getBoundingClientRect();
const rMenu = $('gwmenu').getBoundingClientRect();
await ok('HUD prvky maji nenulovou velikost', rBar.width > 100 && rMini.width > 80 && rMenu.width > 80, `bar=${Math.round(rBar.width)} mini=${Math.round(rMini.width)}`);
await ok('akcni lista se neprekryva s minimapou', !overlap(rBar, rMini));
await ok('horni menu je uvnitr okna', rMenu.left >= 0 && rMenu.top >= 0 && rMenu.right <= innerWidth);

// 6. Test všech oken: otevření, obsah bez NaN/undefined, platné akce data-a
const pages = ['bag', 'atlas', 'goals', 'menu', 'class'];
const badPages = [];
const badActions = [];
for (const pg of pages) {
  UI.open(pg);
  await slp(20);
  const html = $('win').innerHTML.replace(/data:image[^"]+/g, '');
  if (/undefined|NaN|\[object/.test(html)) badPages.push(pg);
  for (const btn of $('win').querySelectorAll('[data-a]')) {
    const act = btn.dataset.a.split(':')[0];
    if (typeof Clicks[act] !== 'function') badActions.push(`${pg}:${act}`);
  }
  const winStyle = getComputedStyle($('win'));
  if (parseFloat(winStyle.borderRadius) <= 0) badPages.push(pg + '(radius)');
  UI.close();
}
await ok('vsechna okna bez NaN/undefined a se zaoblenim', badPages.length === 0, badPages.join(', '));
await ok('vsechna tlacitka data-a maji obsluhu v Clicks', badActions.length === 0, badActions.join(', '));

// 7. Test nastavení velikosti a průhlednosti rozhraní
Settings.set('uiScale', 1.1);
Settings.set('uiAlpha', 0.75);
const sAfter = getComputedStyle(document.documentElement);
await ok('nastaveni uiScale a uiAlpha se propise do CSS',
  sAfter.getPropertyValue('--ui-scale').trim() === '1.1' && sAfter.getPropertyValue('--ui-alpha').trim() === '0.75');
Settings.set('uiScale', 1);
Settings.set('uiAlpha', 0.88);

await ok('zadne herni chyby', !Game.errors, String(Game.errors || 0));
await say(bad ? 'SELHALO ' + bad : 'VSE PROSLO');
