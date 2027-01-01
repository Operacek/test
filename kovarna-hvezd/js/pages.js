'use strict';
/**
 * Obsah oken. Každé okno je funkce, která vrátí [nadpis, html, třída]. Platí jednotná pravidla:
 * vlevo rozcestník, uprostřed obsah, vpravo podrobnosti o vybrané věci. Klik v batohu, výrobě a výzkumu
 * jen vybírá, samotná akce je vždycky tlačítko vpravo.
 */
const TABS = [['bag', 'Batoh', 'm_chest', 'Výstroj a všechno, co neseš'], ['craft', 'Výroba', 'm_assembler', 'Co jde vyrobit a z čeho'], ['build', 'Stavba', 'm_drill', 'Stroje, které můžeš postavit'], ['research', 'Výzkum', 'sci2', 'Strom technologií'], ['power', 'Energie', 'm_battery', 'Kdo proud dává a kdo bere'], ['map', 'Mapa', 'm_radar', 'Planeta, ložiska a trosky'], ['stars', 'Hvězdy', 'rocket', 'Lety na jiné světy'], ['archive', 'Archiv', 'relic', 'Objevy a zápisy Stavitelů'], ['menu', 'Systém', 'ge_fe', 'Uložení, nastavení a nápověda']];
const SHORTCUTS = [['Tab', 'rychlý batoh, dá se u něj chodit i vrtat'], ['E', 'batoh'], ['C', 'výroba'], ['B', 'stavba'], ['T', 'výzkum'], ['P', 'energie'], ['M', 'mapa'], ['N', 'hvězdy'], ['K', 'archiv'], ['Esc', 'systém, zavřít okno']];
const INSPECTED = ['bag', 'craft', 'build', 'machine', 'research'], HOVERED = ['build', 'machine'];
const LEVEL = ['', 'I', 'II', 'III', 'IV'];
const BOLT = '<svg class="bolt" viewBox="0 0 12 16" aria-hidden="true"><path d="M7 0 0 9h5l-1 7 8-10H7z"/></svg>';
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const kw = n => Math.abs(n) >= 1000 ? (n / 1000).toFixed(1).replace('.', ',').replace(',0', '') + ' MW' : Math.round(n) + ' kW';
const span = s => s >= 5400 ? Math.round(s / 3600) + ' h' : s >= 90 ? Math.round(s / 60) + ' min' : Math.ceil(s) + ' s';
const outOf = r => Object.keys(r.out)[0];
const sheetArt = (key, size) => { const [x, y, w, h] = ART[key], k = size / Math.max(w, h); return `<i class="planet" style="width:${size}rem;height:${size}rem;background-size:${SHEET.w * k}rem ${SHEET.h * k}rem;background-position:${-x * k + (size - w * k) / 2}rem ${-y * k + (size - h * k) / 2}rem;clip-path:inset(${(size - h * k) / 2}rem ${(size - w * k) / 2}rem)"></i>`; };

// ---------- Společné stavebnice ----------
/** Levý rozcestník. list: [klíč, název, počet] */
const rail = (page, list) => `<nav class="rail">${list.map(([k, name, n]) => `<button class="${UI.sub[page] === k ? 'on' : ''}" data-a="sub:${k}"><span>${name}</span>${n === undefined ? '' : `<i>${n}</i>`}</button>`).join('')}</nav>`;
const layout = (page, list, html) => `<div class="cols">${rail(page, list)}<section>${html}</section></div>`;
const search = label => `<input id="find" type="text" placeholder="${label}" value="${esc(UI.find)}" aria-label="${label}" autocomplete="off">`;
const cell = (k, n, a, extra = '') => `<button class="cell" data-a="${a}" data-tip="${k}">${icon(k)}${n !== null ? `<b>${short(n)}</b>` : ''}${extra}</button>`;
/** Štítek, kolik proudu stroj bere nebo dává. */
const powerChip = m => m.use ? `<i class="chip use">${BOLT}bere ${kw(m.use)}</i>` : m.gen ? `<i class="chip gen">${BOLT}dává ${m.solar ? 'až ' : ''}${kw(m.gen)}</i>` : m.store ? `<i class="chip gen">${BOLT}uloží ${short(m.store)} kJ</i>` : '';
/** Řádky surovin s tím, kolik jich hráč má. Klik na řádek otevře podrobnosti o surovině. */
const needs = (bag, times = 1) => `<ul>${Object.entries(bag).map(([k, n]) => { const own = Game.player?.inv[k] || 0; return `<li class="${own >= n * times ? 'ok' : ''}"><button data-a="look:${k}">${icon(k)}<span>${nameOf(k)}</span><b>${short(own)} / ${n * times}</b></button></li>`; }).join('')}</ul>`;
const mini = bag => `<span class="mini">${Object.entries(bag).map(([k, n]) => `<i class="${(Game.player.inv[k] || 0) >= n ? 'ok' : ''}">${icon(k)}${n}</i>`).join('')}</span>`;

/** Co stroj právě dělá. @returns [druh, text] */
function stateOf(w, b) {
  const m = MACHINES[b.k], bad = Factory.trouble(w, b), r = RECIPE[b.now], plan = RECIPE[b.recipe], isFull = b.out && b.k !== 'm_receiver' && countOf(b.out) >= (b.k === 'm_drill' || b.k === 'm_pump' ? 12 : 15);
  if (bad) return ['bad', bad];
  if (isFull) return ['bad', 'Plný výstup, odvez věci dopravníkem'];
  if (r) return ['good', 'Vyrábí ' + nameOf(outOf(r)).toLowerCase()];
  if (b.k === 'm_drill' && b.ore) return ['good', 'Těží ' + nameOf(b.ore).toLowerCase()];
  if (plan) return ['bad', 'Čeká na: ' + Object.keys(plan.in).filter(k => (b.in[k] || 0) < plan.in[k]).map(k => nameOf(k).toLowerCase()).join(', ')];
  if (Factory.isAuto(b.k)) return ['bad', 'Čeká na suroviny'];
  if (b.k === 'm_lab' && !b.active) return ['bad', 'Čeká na vzorky'];
  if (m.gen && !b.isOn) return ['bad', m.solar ? 'Čeká na slunce' : 'Stojí'];
  return ['good', 'V provozu'];
}

// ---------- Podrobnosti o věci ----------
const Detail = {
  /** @param key předmět, stroj, r:postup nebo t:výzkum */
  html(key) {
    const [kind, id] = key.includes(':') ? key.split(':') : ['', key];
    const back = UI.trail.length ? `<button class="back" data-a="back">Zpět na: ${esc(nameOf(UI.trail.at(-1)))}</button>` : '';
    return back + (kind === 't' ? this.tech(TECH[id]) : kind === 'r' ? this.item(outOf(RECIPE[id]), RECIPE[id]) : MACHINES[id] ? this.machine(id) : this.item(id));
  },
  head(k, sub = '') { const r = rarity(k), it = ITEMS[k] || MACHINES[k]; return `<div class="big">${icon(k)}</div><h4>${nameOf(k)}</h4><small>${r ? `<b style="color:${r[1]}">${r[0]}</b>` : ''}${r && sub ? ', ' : ''}${r ? sub : sub && cap(sub)}</small>${it.text ? `<p>${it.text}</p>` : ''}`; },
  toBar: k => `<h5>Dát do lišty</h5><div class="keysbar">${Game.player.hot.map((h, i) => `<button class="${h === k ? 'on' : ''}" data-a="bar:${k}:${i}" title="${h ? nameOf(h) : 'Volné'}">${(i + 5) % 10}</button>`).join('')}</div>`,

  machine(k) {
    const m = MACHINES[k], isOpen = Game.hasMachine(k), t = TECHS.find(q => q.machines.includes(k)), net = UI.nearNet(Game.world, Game.player);
    const spare = net ? net.supply - net.demand : 0;
    const energy = m.use ? `<div class="energy"><b>${BOLT}Bere ${kw(m.use)}, když pracuje</b><span>${!net ? 'Poblízku není žádná síť. Potřebuje sloup vedení a generátor.' : spare >= m.use ? `Tvoje síť to utáhne, v záloze má ${kw(spare)}.` : `Tvoje síť má v záloze jen ${kw(Math.max(0, spare))}. Přidej generátor.`}</span></div>`
      : m.gen ? `<div class="energy"><b>${BOLT}Dává ${m.solar ? 'až ' : ''}${kw(m.gen)}</b><span>${m.solar ? `Tady ve dne ${kw(m.gen * Game.world.planet.sun)}, v noci nic.` : m.fuel ? `Kus uhlí hoří ${FUELS.coal} s, biomasa ${FUELS.biomass} s.` : Object.entries(m.burns).map(([f, s]) => `${nameOf(f)} hoří ${s} s`).join(', ') + '.'} Utáhne například ${Math.floor(m.gen * (m.solar ? Game.world.planet.sun : 1) / 20)} vrtů.</span></div>`
        : m.store ? `<div class="energy"><b>${BOLT}Uloží ${m.store} kJ</b><span>Vrtu by to vydrželo ${span(m.store / 20)}, montážní lince ${span(m.store / 40)}.</span></div>` : m.fuel ? `<div class="energy"><b>Nepotřebuje elektřinu</b><span>Topí se uhlím nebo biomasou.</span></div>` : '';
    return `${this.head(k, `Zabere ${m.w} × ${m.h} pole`)}${energy}<h5>Na stavbu potřebuješ</h5>${needs(m.cost)}${m.gives ? `<small>Vyjdou z toho ${m.gives} kusy.</small>` : ''}
      ${isOpen ? `<div class="acts"><button class="main" data-a="build:${k}">Postavit</button></div>${this.toBar(k)}` : `<p class="warn">Nejdřív vyzkoumej: ${t?.name}</p><div class="acts"><button data-a="look:t:${t?.key}">Ukázat výzkum</button></div>`}`;
  },

  /** Odkud surovina je. */
  sources(k) {
    const list = [], ore = TERRAIN.find(t => t?.item === k && t.isOre), worlds = ore ? Object.values(PLANETS).filter(p => p.ores.some(q => q[0] === ore.key)) : [];
    if (ore) list.push(`Žíly a ložiska: ${worlds.map(p => p.name).join(', ')}. ${ore.hard > 1 ? `Potřebuješ vrták ${LEVEL[ore.hard]}.` : 'Stačí základní vrták.'}`);
    if (k === 'sand' || k === 'clay') list.push('Vrtáním půdy těsně pod povrchem.' + (k === 'clay' ? ' Má i vlastní ložiska.' : ''));
    if (k === 'rubble') list.push('Vrtáním skály, z balvanů a z ložisek.');
    const plants = Object.entries(HARVEST).filter(([f, h]) => h[0] === k && !['f_boulder', 'f_spire'].includes(f)).map(([f]) => SCENERY[f][0]);
    if (plants.length) list.push(`${plants.join(', ')}. Čím vyšší, tím víc.`);
    const mobs = Object.values(CREATURES).filter(c => c.drop[k]).map(c => c.name);
    if (mobs.length) list.push('Vypadne z: ' + mobs.join(', ') + '.');
    if (k === 'water' || k === 'methane') list.push(`Čerpadlo v kapalině: ${Object.values(PLANETS).filter(p => p.liquid?.type === k).map(p => p.name).join(', ')}.`);
    if (k === 'relic' || k === 'datacore') list.push('V zásobnících v troskách Stavitelů.');
    return list.length ? `<h5>Kde to najdeš</h5>${list.map(s => `<p>${s}</p>`).join('')}` : '';
  },
  item(k, only = null) {
    const p = Game.player, it = ITEMS[k], own = p.inv[k] || 0, lock = LOCKED_RECIPES[k], isLocked = lock && !Research.techs[lock], hand = RECIPES.find(r => r.hand && r.out[k]), g = /^(drill|gun|jet|suit)(\d)$/.exec(k), isWorn = g && p.gear[g[1]] >= +g[2];
    const ways = (only ? [only] : RECIPES.filter(r => r.out[k])).filter(r => r !== hand || only);
    let make = '';
    if (hand && !only && !isWorn) {
      const n = UI.amount, plan = Game.plan(p.inv, hand, n), full = plan.steps ? plan.steps.filter(id => id === hand.id).length : 0, lack = Object.keys(plan.missing)[0];
      make = `<h5>Vyrobit v ruce${hand.out[k] > 1 ? ` (po ${hand.out[k]} kusech)` : ''}</h5>${needs(hand.in, n)}
        ${isLocked ? `<p class="warn">Nejdřív vyzkoumej: ${TECH[lock].name}</p>` : `<div class="count"><button data-a="amount:-1" aria-label="Méně">−</button><b>${n}×</b><button data-a="amount:1" aria-label="Více">+</button><button data-a="amount:5">+5</button><button class="main" data-a="craft:${hand.id}" ${full ? '' : 'disabled'}>${full && full < n ? `Vyrobit ${full}` : 'Vyrobit'}</button></div>${lack && !full ? `<small class="lack">Nejdřív sežeň: ${nameOf(lack)}</small>` : Object.keys(hand.in).some(q => (p.inv[q] || 0) < hand.in[q] * n) && full ? '<small>Chybějící díly se vyrobí samy.</small>' : ''}`}`;
    }
    const uses = [...RECIPES.filter(r => r.in[k]).map(outOf), ...Object.keys(MACHINES).filter(m => MACHINES[m].cost[k])], some = [...new Set(uses)];
    return `${this.head(k, g ? '' : `v batohu ${own}`)}
      ${it.use || ['relic', 'datacore'].includes(k) ? `<div class="acts"><button class="main" data-a="${it.use ? 'use' : 'study'}:${k}" ${own ? '' : 'disabled'}>${it.use ? 'Použít' : 'Prozkoumat'}</button></div>` : ''}
      ${isWorn ? '<p class="fine">Máš na sobě tuhle nebo lepší</p>' : ''}${make}${it.use ? this.toBar(k) : ''}
      ${ways.length ? `<h5>${only ? 'Postup' : 'Vyrobí stroj'}</h5>${ways.slice(0, 6).map(r => `<div class="way"><button data-a="look:${r.m}" title="${nameOf(r.m)}">${icon(r.m === 'hand' ? 'm_assembler' : r.m)}</button><span class="flowline">${Object.entries(r.in).map(([q, n]) => `<button data-a="look:${q}" title="${nameOf(q)}">${icon(q)}<b>${n}</b></button>`).join('')}<em>→</em><b>${r.out[k]}×</b></span><small>${r.time} s</small></div>`).join('')}` : ''}
      ${this.sources(k)}${some.length ? `<h5>K čemu je</h5><div class="uses">${some.slice(0, 18).map(q => `<button data-a="look:${q}" title="${nameOf(q)}">${icon(q)}</button>`).join('')}</div>` : ''}`;
  },
  tech(t) {
    const isDone = !!Research.techs[t.key], isOpen = Research.isOpen(t), got = Research.points[t.key] || {}, isNow = Research.current === t.key, labs = [...Game.world.builds.values()].some(b => b.k === 'm_lab');
    const gets = [...t.machines, ...t.recipes];
    return `<div class="big">${t.planets.length ? UI.planetArt(t.planets[0], 11) : icon(gets[0] || 'm_drill')}</div><h4>${t.name}</h4><small>${isDone ? '<b style="color:var(--good)">Vyzkoumáno</b>' : isNow ? `<b style="color:var(--sun)">Právě se zkoumá</b>, hotovo ${Math.round(Research.done(t) / Research.total(t) * 100)} %` : isOpen ? 'Připraveno k výzkumu' : 'Zamčeno'}</small><p>${t.text}</p>
      ${gets.length || t.planets.length ? `<h5>Odemkne</h5>${gets.map(k => `<button class="get" data-a="look:${k}">${icon(k)}<span><b>${nameOf(k)}</b><small>${(MACHINES[k] || ITEMS[k]).text}</small></span></button>`).join('')}${t.planets.map(k => `<div class="get">${UI.planetArt(k, 3)}<span><b>${PLANETS[k].name}</b><small>${PLANETS[k].kind}</small></span></div>`).join('')}` : ''}
      ${isDone ? '' : `<h5>Potřebuje vzorky</h5><ul>${Object.entries(t.cost).map(([k, n]) => `<li class="${(got[k] || 0) >= n ? 'ok' : ''}"><button data-a="look:${k}">${icon(k)}<span>${nameOf(k)}</span><b>${got[k] || 0} / ${n}</b></button></li>`).join('')}</ul>
        ${!isOpen ? `<p class="warn">Nejdřív vyzkoumej: ${t.req.filter(k => !Research.techs[k]).map(k => TECH[k].name).join(', ')}</p>` : `<div class="acts">${isNow ? '' : `<button class="main" data-a="tech:${t.key}">Zkoumat</button>`}${isNow && Research.free ? `<button class="main" data-a="free">Použít volný výzkum (${Research.free})</button>` : ''}</div><small>${labs ? 'Vzorky vkládej do laboratoře ručně nebo dopravníkem.' : 'Postav laboratoř a vkládej do ní vzorky.'} Volný výzkum získáš skenováním a z terminálů.</small>`}`}`;
  },
};

// ---------- Elektřina ----------
const Energy = {
  log: new Map(),
  /** Sítě na planetě, od největší. */
  nets(w) { return (w.nets || []).filter(n => n.builds.size).sort((a, b) => b.builds.size - a.builds.size); },
  lonely: w => [...w.builds.values()].filter(b => { const m = MACHINES[b.k]; return (m.use || m.gen || m.store) && !(b.power >= 0) && !b.isFree; }),
  sample(w) { for (const n of w.nets || []) { const id = w.key + n.poles[0]?.id, l = this.log.get(id) || []; l.push([n.supply, n.demand]); if (l.length > 200) l.shift(); this.log.set(id, l); } },
  /** Jedna věta o stavu sítě. @returns [druh, text] */
  verdict(n) {
    const lack = n.demand - n.supply;
    if (!n.supply && !n.stored) return ['bad', 'Síť nic nevyrábí. Připoj generátor a dej do něj palivo.'];
    if (n.share < .99) return ['bad', `Chybí ${kw(lack)}, stroje běží jen na ${Math.round(n.share * 100)} %. Přidej generátor nebo palivo.`];
    if (lack > 1) return ['warn', `Bere se ze zásoby, vydrží ${span(n.stored / lack)}. Přidej generátor.`];
    return ['good', `Proudu je dost, v záloze zbývá ${kw(-lack)}.`];
  },
  group(n) {
    const makers = {}, takers = {}, stores = { n: 0, charge: 0 }, sun = daylight(Game.world.planet, Game.time) * Game.world.planet.sun;
    for (const b of n.builds) {
      const m = MACHINES[b.k];
      if (m.store) { stores.n++; stores.charge += b.charge || 0; } else if (m.gen) {
        const q = makers[b.k] ||= { n: 0, now: 0, max: 0, left: Infinity }, f = m.burns || FUELS;
        q.n++; q.max += m.gen * (m.solar ? Game.world.planet.sun : 1); q.now += m.solar ? m.gen * sun : b.isOn ? m.gen : 0;
        if (!m.solar) q.left = Math.min(q.left, (b.burn > 0 ? b.burn : 0) + Object.entries(b.in).reduce((s, [k, c]) => s + (f[k] || 0) * c, 0));
      } else { const q = takers[b.k] ||= { n: 0, now: 0, max: 0, busy: 0 }; q.n++; q.max += m.use; q.now += b.isBusy ? m.use : m.use * .05; if (b.isBusy) q.busy++; }
    }
    return { makers, takers, stores };
  },
  guide: `<div class="steps"><div>${icon('m_steam')}<span><b>1. Vyrob proud</b><small>Parní generátor spaluje uhlí nebo biomasu a dává 60 kW. Později přijde slunce, plyn a fúze.</small></span></div><div>${icon('m_pole')}<span><b>2. Rozveď ho</b><small>Sloup vedení zapojí všechno do 7 polí kolem sebe a spojí se se sloupem do 14 polí.</small></span></div><div>${icon('m_drill')}<span><b>3. Spotřebuj ho</b><small>Stroj bere plný příkon, jen když pracuje. V klidu mu stačí dvacetina.</small></span></div><div>${icon('m_battery')}<span><b>4. Schovej přebytek</b><small>Akumulátor se nabíjí, když proud zbývá, a vrací ho, když chybí.</small></span></div></div>
    <p class="q">Když je spotřeba větší než výroba, nic se nerozbije, jen všechny stroje v síti stejně zpomalí. Žlutý blesk nad strojem znamená, že mu chybí proud.</p>`,
  draw() {
    const cv = $('watts'); if (!cv) return;
    const d = Math.min(devicePixelRatio || 1, 2), w = cv.width = cv.clientWidth * d, h = cv.height = cv.clientHeight * d, c = cv.getContext('2d'), l = this.log.get(cv.dataset.net) || [];
    const top = Math.max(20, ...l.map(q => Math.max(...q))) * 1.15, X = i => w - (l.length - 1 - i) * w / 199, Y = v => h - 2 - v / top * (h - 6);
    c.strokeStyle = 'rgba(243,241,236,.1)'; c.lineWidth = d; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, h * i / 4); c.lineTo(w, h * i / 4); c.stroke(); }
    if (l.length < 2) return;
    const line = (q, color, fill) => { c.beginPath(); l.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](X(i), Y(v[q]))); c.strokeStyle = color; c.lineWidth = 2 * d; c.stroke(); if (fill) { c.lineTo(w, h); c.lineTo(X(0), h); c.fillStyle = fill; c.fill(); } };
    line(0, '#9fe0b4', 'rgba(159,224,180,.1)'); line(1, '#ffad42');
  },
};

// ---------- Rozložení stromu výzkumu ----------
const Tree = {
  /** Sloupec = kolik kroků vede k technologii, řádek podle předchůdců, aby se čáry nekřížily. */
  get places() {
    if (this.done) return this.done;
    const col = {}, depth = t => col[t.key] ??= t.req.length ? 1 + Math.max(...t.req.map(k => depth(TECH[k]))) : 0, rows = [], at = {};
    for (const t of TECHS) (rows[depth(t)] ||= []).push(t);
    rows.forEach((list, x) => { const want = t => t.req.length ? t.req.reduce((s, k) => s + at[k][1], 0) / t.req.length : TECHS.indexOf(t); list.sort((a, b) => want(a) - want(b)); const free = (5 - list.length) / 2; list.forEach((t, i) => { at[t.key] = [x, x ? free + i : i]; }); });
    return this.done = at;
  },
};

// ---------- Okna ----------
const Pages = {
  /** Políčka batohu seskupená podle druhu. Jméno a podrobnosti ukáže najetí myší. */
  slots(action, isCompact) {
    const p = Game.player, order = Object.keys(ITEMS), q = plain(UI.find), cur = UI.sub.bag, by = UI.sort;
    const all = Object.entries(p.inv).filter(([k]) => ITEMS[k]), list = all.filter(([k]) => (cur === 'all' || ITEMS[k].group === cur) && (!q || plain(nameOf(k)).includes(q)));
    list.sort((a, b) => by === 'n' ? b[1] - a[1] : by === 'rare' ? (ITEMS[b[0]].rare ?? -1) - (ITEMS[a[0]].rare ?? -1) : order.indexOf(a[0]) - order.indexOf(b[0]));
    const box = ([k, n]) => `<button class="slotbox ${!isCompact && UI.sel.bag === k ? 'on' : ''}" style="--r:${rarity(k)?.[1] || 'rgba(243,241,236,.22)'}" data-a="${ITEMS[k].use && isCompact ? 'use' : action}:${k}" data-tip="${k}">${icon(k)}<b>${short(n)}</b></button>`;
    const body = by === 'kind' && cur === 'all' && !q ? Object.entries(GROUPS).map(([g, name]) => { const l = list.filter(([k]) => ITEMS[k].group === g); return l.length ? `<h5>${name}<i>${l.length}</i></h5><div class="slots">${l.map(box).join('')}</div>` : ''; }).join('') : `<div class="slots">${list.map(box).join('')}</div>`;
    const ART_OF = { raw: 'ore_cu', fluid: 'water', part: 'pl_fe', elec: 'chip1', sci: 'sci1', gear: 'medkit', find: 'relic', star: 'starcore' };
    const kinds = [['all', 'Všechno', 'm_chest'], ...Object.entries(GROUPS).filter(([g]) => all.some(([k]) => ITEMS[k].group === g)).map(([g, name]) => [g, name, ART_OF[g]])];
    return `<div class="tools"><div class="kinds">${kinds.map(([k, name, art]) => `<button class="${cur === k ? 'on' : ''}" data-a="kind:${k}" aria-label="${name}">${icon(art)}<span>${name}</span></button>`).join('')}</div><div class="sorts">${[['kind', 'Druh'], ['n', 'Počet'], ['rare', 'Vzácnost']].map(([k, name]) => `<button class="${by === k ? 'on' : ''}" data-a="sort:${k}">${name}</button>`).join('')}</div></div>
      ${search('Hledat')}${list.length ? body : `<p class="q">${all.length ? 'Nic takového v batohu nemáš.' : 'Batoh je prázdný. Zkus něco odvrtat.'}</p>`}`;
  },
  gear() {
    const p = Game.player, GEAR = [['drill', 'Vrták', n => ['', 'Zvládne běžné rudy', 'Zvládne i titan, síru a lithium', 'Zvládne všechno'][n], 3], ['gun', 'Zbraň', n => `${n > 1 ? 34 : 12} poškození`, 2], ['jet', 'Trysky', n => `${String(JET[n]).replace('.', ',')} s letu`, 3], ['suit', 'Skafandr', n => `${SUIT_AIR[n]} s vzduchu`, 4]];
    return GEAR.map(([k, name, what, top]) => { const n = p.gear[k], next = n < top ? k + (n + 1) : null; return `<button class="gear ${UI.sel.bag === next ? 'on' : ''}" data-a="pick:${next || k + n}">${icon(ITEMS[k + n] ? k + n : k + 2)}<span><b>${name} ${LEVEL[n]}</b><small>${what(n)}</small><u>${Array.from({ length: top }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</u>${next ? `<em>${Research.techs[LOCKED_RECIPES[next]] ? 'Jde vylepšit' : 'Výzkum: ' + TECH[LOCKED_RECIPES[next]].name}</em>` : ''}</span></button>`; }).join('');
  },
  bag() { return ['Batoh', `<div class="cols bagcols"><aside class="body"><h5>Na sobě</h5>${this.gear()}</aside><section>${this.slots('pick')}</section></div>`]; },
  quick() { return ['Batoh', this.slots('none', true), 'dock']; },

  craft() {
    const p = Game.player, q = plain(UI.find), cur = UI.sub.craft, keys = Object.keys(ITEMS).filter(k => RECIPES.some(r => r.out[k])), recipeOf = k => RECIPES.find(r => r.hand && r.out[k]) || RECIPES.find(r => r.out[k]);
    const isWorn = k => { const g = /^(drill|gun|jet|suit)(\d)$/.exec(k); return g && p.gear[g[1]] >= +g[2]; }, isLocked = k => LOCKED_RECIPES[k] && !Research.techs[LOCKED_RECIPES[k]];
    const ready = new Set(keys.filter(k => { const r = recipeOf(k); return r.hand && !isLocked(k) && !isWorn(k) && Game.plan(p.inv, r).steps; }));
    const list = keys.filter(k => q ? plain(nameOf(k)).includes(q) : cur === 'now' ? ready.has(k) : ITEMS[k].group === cur);
    const state = k => { const r = recipeOf(k); return isWorn(k) ? ['', 'Už máš'] : isLocked(k) ? ['', 'Výzkum: ' + TECH[LOCKED_RECIPES[k]].name] : ready.has(k) ? ['good', 'Jde vyrobit'] : r.hand ? ['bad', 'Chybí suroviny'] : ['', MACHINES[r.m].name]; };
    const queue = p.queue?.length ? `<div class="queue"><span>${[...new Set(p.queue)].slice(0, 9).map(id => icon(outOf(RECIPE[id]))).join('')}</span><div><b>Vyrábí se ${nameOf(outOf(RECIPE[p.queue[0]])).toLowerCase()}</b><small>Zbývá kroků: ${p.queue.length}</small><div class="bar"><i style="width:${Math.min(100, (p.craftT || 0) / (RECIPE[p.queue[0]].time * .6) * 100)}%"></i></div></div><button data-a="cancel">Zrušit</button></div>` : '';
    const names = { now: 'Jde vyrobit teď', part: 'Díly', elec: 'Elektronika', gear: 'Výstroj a zásoby', sci: 'Vzorky pro výzkum', raw: 'Zpracování surovin', fluid: 'Kapsle', star: 'Kovárna hvězd' };
    return ['Výroba', layout('craft', Object.entries(names).map(([k, name]) => [k, name, k === 'now' ? ready.size : undefined]), `${queue}${search('Hledat jakýkoli výrobek')}
      <div class="rows">${list.map(k => { const [c, text] = state(k); return `<button class="rowi ${UI.sel.craft === k ? 'on' : ''} ${isLocked(k) ? 'lock' : ''}" data-a="pick:${k}" data-tip="${k}">${icon(k)}<b>${nameOf(k)}</b>${mini(recipeOf(k).in)}<em class="${c}">${text}</em></button>`; }).join('') || `<p class="q">${q ? 'Nic takového se nevyrábí.' : 'Z toho, co máš u sebe, teď nic vyrobit nejde. Podívej se do ostatních oddílů, co chybí.'}</p>`}</div>`)];
  },

  build() {
    const p = Game.player, sets = { mine: ['Těžba a tavení', ['m_drill', 'm_furnace', 'm_blast', 'm_pump', 'm_green']], refine: ['Zpracování', ['m_crusher', 'm_washer', 'm_centri', 'm_chem']], make: ['Výroba a výzkum', ['m_assembler', 'm_lab']], move: ['Doprava a sklady', ['m_belt', 'm_sorter', 'm_chest', 'm_cata', 'm_receiver']], power: ['Energie', ['m_pole', 'm_steam', 'm_solar', 'm_battery', 'm_gas', 'm_fusion']], base: ['Základna', ['m_lamp', 'm_turret', 'm_radar', 'm_hab', 'm_pad', 'm_forge']] };
    const cards = list => `<div class="cards">${list.map(k => { const m = MACHINES[k], isOpen = Game.hasMachine(k), ok = Object.keys(m.cost).every(c => (p.inv[c] || 0) >= m.cost[c]), t = TECHS.find(q => q.machines.includes(k)); return `<button class="card ${isOpen ? ok ? '' : 'poor' : 'lock'}" data-a="${isOpen ? 'build:' + k : 'look:t:' + t.key}" data-tip="${k}">${icon(k)}<span><b>${m.name}</b>${powerChip(m)}${isOpen ? mini(m.cost) : `<small>Výzkum: ${t.name}</small>`}</span></button>`; }).join('')}</div>`;
    const cur = UI.sub.build, net = UI.nearNet(Game.world, p);
    return ['Stavba', layout('build', [['all', 'Všechno'], ...Object.entries(sets).map(([k, [name, list]]) => [k, name, `${list.filter(m => Game.hasMachine(m)).length}/${list.length}`])], `${cur === 'power' ? `<p class="q">${net ? Energy.verdict(net)[1] : 'Poblízku žádná síť není. Začni parním generátorem a sloupem vedení.'}</p>` : ''}${cur === 'all' ? Object.values(sets).map(([name, list]) => `<h5>${name}</h5>${cards(list)}`).join('') : cards(sets[cur][1])}<p class="q">Klik začne stavět. Ve světě stroj podržením pravého tlačítka rozebereš a všechno se ti vrátí.</p>`)];
  },

  machine(id) {
    const w = Game.world, b = w.builds.get(id);
    if (!b) { setTimeout(() => UI.close()); return ['', '']; }
    const m = MACHINES[b.k], p = Game.player, r = RECIPE[b.now || b.recipe], [state, doing] = stateOf(w, b), choices = ['m_assembler', 'm_chem', 'm_centri', 'm_blast'].includes(b.k) ? Factory.recipesOf(b.k, w.key) : [];
    const bag = (list, from, none) => { const e = Object.entries(list || {}); return e.length ? `<div class="grid">${e.map(([k, n]) => cell(k, n, `take:${from}:${k}`)).join('')}</div>` : `<p class="q">${none}</p>`; };
    const fits = Object.keys(p.inv).filter(k => Factory.accepts(w, b, k) || (b.in && b.in[k] && b.k !== 'm_chest' && RECIPES.some(q => q.m === b.k && q.in[k])));
    const store = b.k === 'm_chest' || b.k === 'm_receiver', net = w.nets?.[b.power], v = net && Energy.verdict(net), node = b.k === 'm_drill' && w.nodeUnder(b.x, b.y);
    const energy = m.use || m.gen || m.store ? `<div class="energy ${v?.[0] || 'bad'}"><b>${BOLT}${m.use ? b.isFree ? 'Má vlastní zdroj' : `Teď bere ${kw(net ? b.isBusy ? m.use * net.share : m.use * .05 : 0)} z ${kw(m.use)}` : m.gen ? `Teď dává ${kw(b.isOn ? m.gen * (m.solar ? daylight(w.planet, Game.time) * w.planet.sun : 1) : 0)}` : `Nabito ${Math.round(b.charge)} z ${m.store} kJ`}</b><span>${b.isFree ? 'Sloup vedení nepotřebuje.' : net ? v[1] : 'Není v síti. Postav do 7 polí sloup vedení.'}</span>${net ? '<button data-a="page:power">Přehled sítě</button>' : ''}</div>` : '';
    return [m.name, `<div class="mach"><div class="pic">${icon(b.k)}</div><div><p>${m.text}</p><p class="${state === 'bad' ? 'warn' : 'fine'}">${doing}</p>${energy}
      ${b.burn > 0 ? `<small>Palivo dohoří za ${span(b.burn)}</small>` : ''}${node ? `<small>${GRADES[node.rich][0]} ložisko: ${nameOf(nodeItem(node.ore)).toLowerCase()}, ${Math.round(Factory.rate(node) * (b.level || 0))} za minutu</small>` : ''}
      ${r ? `<div class="flow">${Object.entries(r.in).map(([k, n]) => `<span data-tip="${k}">${icon(k)}<b>${b.in[k] || 0} / ${n}</b></span>`).join('')}<em>→</em>${Object.entries(r.out).map(([k, n]) => `<span data-tip="${k}">${icon(k)}<b>${n}</b></span>`).join('')}</div>${b.now ? `<div class="bar"><i style="width:${Math.min(100, b.t / r.time * 100)}%"></i></div>` : ''}` : ''}</div></div>
      ${choices.length ? `<h5>Co má vyrábět</h5><div class="grid">${b.k === 'm_blast' ? `<button class="cell ${b.recipe ? '' : 'on'}" data-a="recipe:">Vše</button>` : ''}${choices.map(q => `<button class="cell ${b.recipe === q.id ? 'on' : ''}" data-a="recipe:${q.id}" data-tip="r:${q.id}">${icon(outOf(q))}</button>`).join('')}</div>` : ''}
      ${b.k === 'm_cata' ? `<h5>Cíl</h5><div class="row">${Object.keys(PLANETS).filter(k => k !== w.key && Game.visited[k]).map(k => `<button class="${b.to === k ? 'on' : ''}" data-a="to:${k}">${PLANETS[k].name}</button>`).join('') || '<p class="q">Nejdřív jinou planetu navštiv.</p>'}</div>` : ''}
      ${b.k === 'm_sorter' || b.k === 'm_chest' ? `<h5>${b.k === 'm_sorter' ? 'Rovně pustí jen' : 'Na dopravník vydává jen'}</h5><div class="grid"><button class="cell ${b.only ? '' : 'on'}" data-a="only:">Vše</button>${[...new Set([b.only, ...Object.keys(b.in || {}), ...Object.keys(p.inv)])].filter(Boolean).slice(0, 40).map(k => `<button class="cell ${b.only === k ? 'on' : ''}" data-a="only:${k}" data-tip="${k}">${icon(k)}</button>`).join('')}</div>` : ''}
      ${(b.in || b.out) && !['m_solar', 'm_battery', 'm_lamp', 'm_turret', 'm_radar', 'm_hab', 'm_pole'].includes(b.k) ? `<div class="two"><section>${store || b.k === 'm_drill' || b.k === 'm_pump' ? '' : `<h5>Uvnitř</h5>${bag(b.in, 'in', 'Prázdno')}`}${m.gen ? '' : `<h5>${store ? 'Obsah' : 'Hotovo'}</h5>${bag(b.k === 'm_chest' ? b.in : b.out, b.k === 'm_chest' ? 'in' : 'out', 'Zatím nic')}<div class="row"><button class="${countOf((b.k === 'm_chest' ? b.in : b.out) || {}) ? 'main' : ''}" data-a="takeall">Vzít všechno</button></div>`}</section>
      ${b.k === 'm_drill' || b.k === 'm_pump' || b.k === 'm_receiver' ? '' : `<section><h5>Vložit z batohu</h5>${fits.length ? `<div class="grid">${fits.map(k => cell(k, p.inv[k], 'put:' + k)).join('')}</div><p class="q">Klik vloží deset kusů, se Shiftem všechno.</p>` : '<p class="q">Nemáš u sebe nic, co by sem patřilo.</p>'}</section>`}</div>` : ''}`];
  },

  power() {
    const w = Game.world, nets = Energy.nets(w), lonely = Energy.lonely(w), near = UI.nearNet(w, Game.player), index = /^\d+$/.test(UI.sub.power) ? Math.min(+UI.sub.power, nets.length - 1) : Math.max(0, nets.indexOf(near)), page = ['lonely', 'guide'].includes(UI.sub.power) ? UI.sub.power : nets.length ? String(index) : 'guide';
    UI.sub.power = page;
    const n = nets[page], list = [...nets.map((q, i) => [String(i), q === near ? 'Síť u tebe' : `Síť ${i + 1}`, q.builds.size]), ...(lonely.length ? [['lonely', 'Nezapojené stroje', lonely.length]] : []), ['guide', 'Jak to funguje']];
    if (page === 'lonely') { const kinds = {}; for (const b of lonely) kinds[b.k] = (kinds[b.k] || 0) + 1; return ['Nezapojené stroje', layout('power', list, `<p class="q">Tyhle stroje nemají v dosahu sloup vedení. Postav ho do 7 polí od nich.</p><div class="rows">${Object.entries(kinds).map(([k, c]) => `<div class="rowi">${icon(k)}<b>${c}× ${nameOf(k)}</b>${powerChip(MACHINES[k])}</div>`).join('')}</div>`)]; }
    if (!n) return ['Elektřina', layout('power', list, `${nets.length ? '' : `<p class="q">Na planetě ${w.planet.name} zatím žádná síť není.</p>`}${Energy.guide}`)];
    const { makers, takers, stores } = Energy.group(n), [kind, text] = Energy.verdict(n), most = Object.values(takers).reduce((s, q) => s + q.max, 0), can = Object.values(makers).reduce((s, q) => s + q.max, 0), top = Math.max(n.supply, n.demand, 1);
    const part = (q, k, note) => `<div class="rowi">${icon(k)}<b>${q.n}× ${nameOf(k)}</b><span class="load"><i style="width:${q.max ? q.now / q.max * 100 : 0}%"></i></span><em>${kw(q.now)}</em><small>${note}</small></div>`;
    return ['Elektřina', layout('power', list, `<p class="${kind === 'good' ? 'fine' : 'warn'}">${text}</p>
      <div class="watts"><div class="make"><small>Výroba</small><b>${kw(n.supply)}</b><span class="load"><i style="width:${n.supply / top * 100}%"></i></span></div><div class="take"><small>Spotřeba</small><b>${kw(n.demand)}</b><span class="load"><i style="width:${n.demand / top * 100}%"></i></span></div>${stores.n ? `<div class="keep"><small>Zásoba</small><b>${short(Math.round(stores.charge))} kJ</b><span class="load"><i style="width:${stores.charge / (stores.n * MACHINES.m_battery.store) * 100}%"></i></span></div>` : ''}</div>
      <canvas id="watts" data-net="${w.key + n.poles[0].id}"></canvas><p class="legend"><i class="make"></i>výroba<i class="take"></i>spotřeba za poslední minutu</p>
      <div class="two"><section><h5>Kdo vyrábí</h5><div class="rows">${Object.entries(makers).map(([k, q]) => part(q, k, MACHINES[k].solar ? 'podle slunce' : q.left > 0 ? `palivo na ${span(q.left)}` : 'došlo palivo')).join('') || '<p class="q">Nikdo. Připoj generátor.</p>'}</div></section>
      <section><h5>Kdo spotřebuje</h5><div class="rows">${Object.entries(takers).sort((a, b) => b[1].now - a[1].now).map(([k, q]) => part(q, k, `pracuje ${q.busy} z ${q.n}`)).join('') || '<p class="q">Zatím nic.</p>'}</div></section></div>
      <p class="q">Kdyby všechno běželo naráz, síť by potřebovala ${kw(most)}. Generátory umí nejvýš ${kw(can)}.</p>`)];
  },

  research() {
    const at = Tree.places, CW = 14.4, RH = 5.7, NW = 12, NH = 4.7, cur = TECH[Research.current], cols = Math.max(...Object.values(at).map(q => q[0])) + 1;
    const lines = TECHS.flatMap(t => t.req.map(k => { const [ax, ay] = at[k], [bx, by] = at[t.key], x1 = ax * CW + NW, y1 = ay * RH + NH / 2, x2 = bx * CW, y2 = by * RH + NH / 2, m = (x1 + x2) / 2; return `<path class="${Research.techs[k] ? 'done' : ''} ${UI.sel.research === 't:' + t.key || UI.sel.research === 't:' + k ? 'on' : ''}" d="M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}"/>`; })).join('');
    return ['Výzkum', `<div class="now">${cur ? `<span>Zkoumá se <b>${cur.name}</b></span><div class="bar"><i style="width:${Research.done(cur) / Research.total(cur) * 100}%"></i></div><small>${Research.done(cur)} z ${Research.total(cur)} vzorků</small>` : '<span>Laboratoř nemá zadání. Vyber technologii a vpravo dej Zkoumat.</span>'}<span class="free">Volný výzkum <b>${Research.free}</b></span></div>
      <div id="tree" data-keep="1"><div style="width:${cols * CW}rem;height:${5 * RH}rem"><svg viewBox="0 0 ${cols * CW} ${5 * RH}">${lines}</svg>${TECHS.map(t => { const [x, y] = at[t.key], isDone = Research.techs[t.key], isOpen = Research.isOpen(t); return `<button class="node ${isDone ? 'done' : isOpen ? 'open' : 'lock'} ${UI.sel.research === 't:' + t.key ? 'on' : ''} ${Research.current === t.key ? 'cur' : ''}" style="left:${x * CW}rem;top:${y * RH}rem" data-a="pick:t:${t.key}">${t.planets.length ? UI.planetArt(t.planets[0], 3) : icon([...t.machines, ...t.recipes][0] || 'm_drill')}<span><b>${t.name}</b><small>${isDone ? 'Hotovo' : Research.current === t.key ? 'Zkoumá se' : isOpen ? 'Lze zkoumat' : 'Zamčeno'}</small></span></button>`; }).join('')}</div></div>`];
  },

  map: () => [`Mapa: ${Game.world.planet.name}`, '<canvas id="big"></canvas><p class="q">Planeta je kulatá, pravý okraj navazuje na levý. Tažením posouváš, kolečkem přibližuješ.</p>', 'wide'],
  stars() {
    const here = Game.world.key, hasPad = [...Game.world.builds.values()].some(b => b.k === 'm_pad'), p = Game.player;
    return ['Hvězdná mapa', `<div class="sys"><canvas id="sys"></canvas>${Object.values(PLANETS).map(q => `<button class="orb ${q.key === here ? 'here' : ''}" data-a="fly:${q.key}" style="--x:${q.orbit[0] * 100}%;--y:${(50 + Math.sin(q.orbit[1]) * 30).toFixed(1)}%">${UI.planetArt(q.key, q.key === 'selen' ? 3.4 : 5.4)}<b>${q.name}</b></button>`).join('')}</div>
      <p class="q">${hasPad ? `Palivo v batohu: ${p.inv.fuel || 0}` : 'K letu potřebuješ startovní rampu na téhle planetě.'}</p>
      <div class="cards">${Object.values(PLANETS).map(q => { const can = Game.canFly(q.key), need = Game.fuelTo(q.key); return `<div class="card world ${can ? '' : 'lock'}">${UI.planetArt(q.key, 4)}<span><b>${q.name}</b><small>${q.kind}, tíže ${String(q.g).replace('.', ',')} g${q.need > 1 ? `, skafandr ${LEVEL[q.need]}` : ''}</small><small>${q.text}</small><span class="mini">${q.ores.map(([o]) => `<i class="ok" title="${nameOf(nodeItem(o))}">${icon(nodeItem(o))}</i>`).join('')}</span>${q.key === here ? '<em>Tady jsi</em>' : !can ? `<em>Výzkum: ${TECHS.find(t => t.planets.includes(q.key))?.name}</em>` : `<button data-a="fly:${q.key}" ${hasPad && (p.inv.fuel || 0) >= need ? '' : 'disabled'}>Letět (${need} paliva)</button>`}</span></div>`; }).join('')}</div>`, 'wide'];
  },
  archive() {
    const c = Game.catalog, sets = { mobs: ['Tvorové', Object.entries(CREATURES).map(([k, v]) => [k, v.name, v.text, v.sprite])], flora: ['Příroda', Object.entries(SCENERY).filter(([k]) => k[0] === 'f').map(([k, v]) => [k, ...v, k])], ruins: ['Památky', Object.entries(SCENERY).filter(([k]) => k[0] === 'r').map(([k, v]) => [k, ...v, k])] }, cur = UI.sub.archive;
    const cards = sets[cur]?.[1].map(([k, n, t, art]) => `<div class="card ${c[k] ? '' : 'lock'}">${sheetArt(art, 5)}<span><b>${c[k] ? n : 'Neznámé'}</b><small>${c[k] ? t : 'Najdi to a prozkoumej skenerem (klávesa 3).'}</small>${c[k] && HARVEST[k] ? `<small>Dává: ${nameOf(HARVEST[k][0]).toLowerCase()}, podle výšky</small>` : ''}</span></div>`).join('');
    return ['Archiv', layout('archive', [...Object.entries(sets).map(([k, [name, l]]) => [k, name, `${l.filter(q => c[q[0]]).length}/${l.length}`]), ['logs', 'Zápisy Stavitelů', `${Game.logs.length}/${LOGS.length}`]], cur === 'logs' ? Game.logs.map(i => `<p class="note">${LOGS[i]}</p>`).join('') || '<p class="q">Terminály najdeš v troskách. Radar ti je ukáže na mapě.</p>' : `<div class="cards">${cards}</div>`)];
  },
  log: text => ['Terminál Stavitelů', `<p class="note big">${text}</p><button class="main" data-a="close">Zavřít</button>`, 'small'],
  win: () => ['Hvězda se rozhořela', `<p class="note big">Kovárna se roztočila a v prstenci vzplálo slunce. Šest světů, jedna dílna, jeden mistr. Stavitelé se vrátit nemohou, ale jejich ohniště zase hřeje.</p><p>Hrál jsi ${Math.round(Game.time / 60)} minut. Továrny běží dál, takže můžeš pokračovat, jak chceš.</p><button class="main" data-a="close">Pokračovat</button>`, 'small'],

  menu() {
    const seg = (k, list) => `<span class="row">${list.map(([v, n]) => `<button class="${Settings[k] === v ? 'on' : ''}" data-a="set:${k}:${v}">${n}</button>`).join('')}</span>`, line = (name, note, html) => `<div class="line"><span>${name}${note ? `<small>${note}</small>` : ''}</span>${html}</div>`, range = (k, name) => `<label class="line"><span>${name}</span><input type="range" min="0" max="1" step=".05" value="${Settings[k]}" data-range="${k}"></label>`, isOn = Game.isRunning;
    if (!isOn && UI.sub.menu === 'game') UI.sub.menu = 'picture';
    const parts = {
      game: () => `<div class="choices"><button class="main" data-a="close"><b>Pokračovat</b><small>${Game.world.planet.name}, ${Math.round(Game.time / 60)} minut hraní</small></button><button data-a="save"><b>Uložit teď</b><small>Hra se ukládá i sama každých 25 vteřin.</small></button><button data-a="net"><b>Hrát spolu</b><small>${Net.isOn ? `Hra je otevřená, hráčů ${Net.players.size + 1}` : 'Otevři svou hru ostatním, stačí jim kód.'}</small></button><button data-a="quit"><b>Do hlavní nabídky</b><small>Hra se předtím uloží.</small></button></div>`,
      picture: () => line('Rozlišení', 'Nižší šetří grafickou kartu a baterii.', seg('scale', [[.6, 'Úsporné'], [.8, 'Střední'], [1, 'Plné'], [1.4, 'Zjemněné']])) + line('Přizpůsobit výkonu', 'Když hra nestíhá, sama ubere rozlišení.', seg('auto', [[true, 'Ano'], [false, 'Ne']])) + line('Strop snímků', '60 je nejšetrnější k počítači.', seg('cap', [[30, '30'], [60, '60'], [0, 'Bez']])) + line('Velikost písma', '', seg('ui', [[.85, 'Menší'], [1, 'Běžná'], [1.2, 'Větší']])) + line('Otřesy obrazu', '', seg('shake', [[1, 'Ano'], [0, 'Ne']])) + line('Snímky za vteřinu', 'Ukazatel pod minimapou.', seg('fps', [[true, 'Ano'], [false, 'Ne']])),
      sound: () => range('sound', 'Zvuky') + range('music', 'Hudba'),
      keys: () => `${line('Kolečko myši', 'Druhá možnost je vždycky se Shiftem.', seg('wheel', [[0, 'Vybírá v liště'], [1, 'Přibližuje']]))}<div class="two"><section><h5>Pohyb a nástroje</h5>${this.keys([['A D', 'pohyb'], ['Mezerník', 'skok, podržením trysky'], ['1 až 4', 'vrták, zbraň, skener, zasypat'], ['5 až 0', 'lišta'], ['Levé tlačítko', 'nástroj, stavba, okno stroje'], ['Pravé tlačítko', 'rozebrat stroj, zrušit stavbu'], ['R', 'otočit dopravník'], ['F', 'prozkoumat vedle sebe'], ['H', 'lékárnička']])}</section><section><h5>Okna</h5>${this.keys([...SHORTCUTS, ['Enter', 'chat']])}</section></div>`,
      help: () => `<h5>Co je cílem</h5><p class="lead">Ztroskotal jsi u zhaslého slunce. Těž, stav továrnu, zkoumej a létej mezi šesti světy, až postavíš Kovárnu hvězd a zažehneš nové.</p>
        <h5>Ukazatele vlevo dole</h5><div class="keys"><b>Zdraví</b><span>Vrací se samo, když tě chvíli nic nezraní. Rychleji v modulu.</span><b>Vzduch</b><span>Ubývá pod vodou a na světech bez vzduchu. Doplní ho modul a kapsle kyslíku.</span><b>Trysky</b><span>Palivo na let. Na zemi se hned dobije.</span><b>Hluk</b><span>Stroje a vrtání dělají hluk. Čím víc, tím častěji přijdou nepřátelé. Pomůžou obranné věže.</span></div>
        <h5>Elektřina</h5>${Energy.guide}<h5>Vzácnost surovin</h5><div class="rarity">${RARITY.map(([name, color], i) => `<div><b style="color:${color}">${name}</b><span>${Object.keys(ITEMS).filter(k => ITEMS[k].rare === i).map(k => icon(k, `title="${nameOf(k)}"`)).join('')}</span></div>`).join('')}</div>`,
    };
    return [isOn ? 'Systém' : 'Nastavení', layout('menu', [...(isOn ? [['game', 'Hra']] : []), ['picture', 'Obraz'], ['sound', 'Zvuk'], ['keys', 'Ovládání'], ['help', 'Jak hrát']], parts[UI.sub.menu]())];
  },
  keys: list => `<div class="keys">${list.map(([k, t]) => `<b>${k}</b><span>${t}</span>`).join('')}</div>`,
  net: () => ['Hrát spolu', NetUI.html()],
};
