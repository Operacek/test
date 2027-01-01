'use strict';
/** Rozhraní: ukazatele, okna, mapy a popisky. Okna se skládají z HTML a klikání řeší jediný posluchač přes data-a. */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const GROUPS = { raw: 'Suroviny', fluid: 'Kapsle', part: 'Díly', elec: 'Elektronika', sci: 'Vzorky', gear: 'Výstroj', find: 'Nálezy', star: 'Kovárna' };
const TOOLS = [['drill', 'Vrták'], ['gun', 'Zbraň'], ['scan', 'Skener'], ['fill', 'Zasypat']];
const icon = (key, more = '') => { const i = ICON_AT[key] ?? 0; return `<i class="ic" style="background-position:${(i % ICONS.cols) / (ICONS.cols - 1) * 100}% ${Math.floor(i / ICONS.cols) / (ICONS.rows - 1) * 100}%;background-size:${ICONS.cols * 100}% ${ICONS.rows * 100}%" ${more}></i>`; };
const nameOf = k => (ITEMS[k] || MACHINES[k] || TECH[k.slice(2)])?.name || k;
const short = n => (n >= 10000 ? Math.round(n / 1000) + 'k' : n);

const Settings = {
  scale: 1, auto: true, cap: 60, wheel: 0, shake: 1, v: 2, sound: .6, music: .4, ui: 1,
  load() { try { const old = JSON.parse(localStorage.getItem('kovarna-nastaveni') || '{}'); if (old.v !== 2) { delete old.cap; old.v = 2; } Object.assign(this, old); } catch { } this.apply(); },
  set(k, v) { this[k] = v; if (k === 'scale') Gfx.quality = 1; try { localStorage.setItem('kovarna-nastaveni', JSON.stringify(this)); } catch { } this.apply(); },
  apply() { document.documentElement.style.fontSize = clamp(Math.min(innerWidth / 1280, innerHeight / 720), .7, 1.6) * 16 * this.ui + 'px'; Sound.volume(); },
};

const UI = {
  page: null, arg: null, dirty: false, tab: 'raw', find: '', isTyping: false, shown: {}, picks: {}, pops: [], trail: [], amount: 1, sort: 'kind', sel: {}, sub: { bag: 'all', craft: 'now', build: 'all', power: 'near', archive: 'mobs', menu: 'game' },
  get isOpen() { return !!this.page; },
  get isPaused() { return this.page === 'menu' || this.page === 'net'; },

  /** Zapíše do stránky jen změnu. */
  show(id, what, v) { const key = id + what; if (this.shown[key] === v) return; this.shown[key] = v; const e = $(id); if (what === 'html') e.innerHTML = v; else if (what === 'text') e.textContent = v; else if (what === 'hidden') e.hidden = v; else if (what === 'w') e.style.setProperty('--v', v); else e.classList.toggle(what, v); },

  // ---------- Okna ----------
  open(page, arg = null) { if (this.page === page && this.arg === arg) return this.close(); this.page = page; this.arg = arg; this.find = ''; this.trail = []; this.shownPage = null; this.looked = null; Game.mouse.l = Game.mouse.r = false; Game.build = Game.held = null; $('win').hidden = false; document.body.classList.toggle('busy', page !== 'quick'); this.render(); Sound.play('open'); },
  close() { this.page = null; $('win').hidden = true; document.body.classList.remove('busy'); this.tip(null); if (this.isTyping) { this.isTyping = false; $('chat').hidden = true; } if (!Game.isRunning) $('title').hidden = false; },
  /** Vybraná věc na otevřené stránce. */
  get now() { return HOVERED.includes(this.page) ? this.looked?.[0] === this.page ? this.looked[1] : null : this.sel[this.page]; },
  set now(key) { if (HOVERED.includes(this.page)) this.looked = [this.page, key]; else this.sel[this.page] = key; },
  /** Přejde na podrobnosti o jiné věci. Zpět vede tlačítko nahoře. */
  look(key) { if (key.startsWith('t:') && this.page !== 'research') this.open('research'); else if (this.now) this.trail.push(this.now); this.now = key; },
  render() {
    this.dirty = false;
    const p = Game.player, body = $('body'), isNew = this.shownPage !== this.page, focus = document.activeElement?.id === 'find' ? document.activeElement.selectionStart : null;
    if (this.page === 'bag') this.sel.bag ||= Object.keys(ITEMS).find(k => p.inv[k]) || 'drill2';
    if (this.page === 'craft') this.sel.craft ||= 'wire';
    if (this.page === 'research') this.sel.research ||= 't:' + (Research.current || TECHS.find(t => Research.isOpen(t))?.key || 'forge');
    const [title, html, cls = ''] = Pages[this.page](this.arg);
    $('head').textContent = title;
    $('win').className = 'win ' + this.page + ' ' + cls;
    if (isNew || html !== this.html) { // překreslí se jen skutečná změna, jinak by blikala tlačítka pod myší
      const top = isNew ? 0 : body.scrollTop, keep = isNew ? [] : [...body.querySelectorAll('[data-keep]')].map(e => [e.id, e.scrollLeft, e.scrollTop]);
      this.html = html; body.innerHTML = html; body.scrollTop = top;
      for (const [id, x, y] of keep) if ($(id)) { $(id).scrollLeft = x; $(id).scrollTop = y; }
      if (focus !== null && $('find')) { $('find').focus(); $('find').setSelectionRange(focus, focus); }
    }
    this.show('tabs', 'html', (Game.isRunning ? TABS : [['menu', 'Nastavení', 'ge_fe', 'Obraz, zvuk a ovládání'], ['net', 'Hrát spolu', 'suit2', 'Připojit se k ostatním']]).map(([k, name, art, text]) => `<button class="${k === this.page ? 'on' : ''}" data-a="page:${k}" aria-label="${name}">${icon(art)}<span><b>${name}</b><small>${text}</small></span></button>`).join(''));
    if (isNew) { this.shownPage = this.page; const m = $('main'); m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); }
    if (HOVERED.includes(this.page) && !this.now) this.now = body.querySelector('[data-tip]')?.dataset.tip;
    this.inspect(INSPECTED.includes(this.page) ? this.now : null);
    if (isNew && this.page === 'research') this.toNode();
    if (this.page === 'map') Maps.full(); if (this.page === 'stars') Maps.stars(); if (this.page === 'power') Energy.draw();
  },
  toNode() { const n = document.querySelector('#tree .cur, #tree .on'), t = $('tree'); if (n) t.scrollLeft = n.offsetLeft - t.clientWidth / 2 + n.offsetWidth / 2; },
  // ---------- Každý snímek ----------
  frame(dt) {
    const p = Game.player, w = Game.world, max = SUIT_AIR[p.gear.suit];
    this.show('hp', 'w', Math.round(p.hp)); this.show('hpn', 'text', Math.ceil(p.hp));
    this.show('air', 'w', Math.round(p.air / max * 100)); this.show('airn', 'text', Math.ceil(p.air) + ' s'); this.show('airbox', 'low', p.air < 20);
    this.show('jet', 'w', Math.round(p.jet * 100)); this.show('jetn', 'text', Math.round(p.jet * 100) + ' %'); this.show('hpbox', 'low', p.hp < 30);
    this.aim(w, p);
    this.show('down', 'hidden', !(p.dead > 0));
    if (p.dead > 0) this.show('down', 'html', `<b>Ztratil jsi vědomí</b><span>Podlehl jsi ${esc(p.why || 'zranění')}. Modul tě oživí za ${Math.ceil(p.dead)} s.</span>`);
    const boss = w.mobs.find(m => CREATURES[m.k].boss && m.angry);
    this.show('boss', 'hidden', !boss);
    if (boss) this.show('bossv', 'w', Math.round(boss.hp / boss.max * 100));
    if (this.scanFor > 0) { this.scanFor -= dt; if (this.scanFor <= 0) this.show('scan', 'hidden', true); }
    let changed = false;
    for (const k in this.picks) if ((this.picks[k].t -= dt) <= 0) { delete this.picks[k]; changed = true; }
    if (changed) this.renderPicks();
    if ((this.slowT = (this.slowT || 0) - dt) > 0) return;
    this.slowT = .3;
    const t = dayTime(w.planet, Game.time), hour = Math.floor(t * 24), q = QUESTS[Game.quest], net = this.nearNet(w, p), warn = p.gear.suit < w.planet.need && !p.isHome;
    this.show('place', 'html', `<b>${w.planet.name}</b><span>${hour}:${String(Math.floor(t * 24 % 1 * 6) * 10).padStart(2, '0')}</span><span class="${warn ? 'bad' : ''}">${warn ? 'Skafandr nechrání: ' + w.planet.hazard : p.isHome ? 'V bezpečí modulu' : w.planet.air ? 'Dýchatelný vzduch' : 'Bez vzduchu'}</span>`);
    this.show('quest', 'html', q ? `<small>Úkol ${Game.quest + 1} z ${QUESTS.length}</small><b>${q.name}</b><p>${q.text}</p>${Game.progress ? `<div class="bar"><i style="width:${Game.progress[0] / Game.progress[1] * 100}%"></i></div><small>${Game.progress[0]} z ${Game.progress[1]}</small>` : ''}` : '<b>Hvězda hoří</b><p>Stav, objevuj a posílej náklady mezi světy.</p>');
    Energy.sample(w);
    this.show('power', 'html', net ? `<div><span><b>${BOLT}Elektřina</b> ${net.share < .99 ? `chybí ${kw(net.demand - net.supply)}` : `${Math.round(net.demand)} z ${kw(net.supply)}`}</span><div class="bar"><i style="width:${Math.min(100, net.demand / Math.max(1, net.supply) * 100)}%"></i></div>${net.stored > 1 ? `<small>v zásobě ${short(Math.round(net.stored))} kJ</small>` : ''}</div>` : '');
    this.show('power', 'low', !!net && net.share < .99);
    this.show('noise', 'w', Math.round(w.noise)); this.show('noisebox', 'loud', w.noise > 50); this.show('noisen', 'text', w.noise < 15 ? 'klid' : w.noise < 50 ? 'slyšet' : w.noise < 80 ? 'láká tvory' : 'nájezd');
    const r = TECH[Research.current];
    this.show('tech', 'html', r ? `${icon('m_lab')}<span>${r.name}</span><div class="bar"><i style="width:${Research.done(r) / Research.total(r) * 100}%"></i></div>` : Research.free > 0 ? `${icon('datacore')}<span>Volný výzkum: ${Research.free} (T)</span>` : '');
    this.show('craft', 'html', p.queue?.length ? `${icon(Object.keys(RECIPE[p.queue[0]].out)[0])}<span>Vyrábím, ve frontě ${p.queue.length}</span>` : '');
    this.show('fps', 'text', Settings.fps ? Math.round(Game.fps || 0) + ' fps' : '');
    this.renderHot(p);
    Maps.mini(w, p);
    if (this.page && (this.dirty || ['machine', 'research', 'power', 'quick'].includes(this.page) || (this.page === 'craft' && p.queue?.length)) && !document.querySelector('#body select:focus')) this.render();
  },
  /** Popisek u kurzoru: co to je, co to dělá a kolik to bere proudu. */
  aim(w, p) {
    const isOn = !this.page && !Game.build && !(p.dead > 0) && !this.overHud, e = $('aim');
    if (isOn) e.style.transform = `translate(${Math.min(Game.mouse.x + 22, innerWidth - 300)}px,${Math.min(Game.mouse.y + 18, innerHeight - 130)}px)`;
    if (Game.tick % 6 && isOn === this.wasAim) return;
    this.wasAim = isOn;
    let html = '';
    const b = isOn && Factory.at(w, p.mx, p.my);
    if (b && b.k !== 'm_belt') {
      const m = MACHINES[b.k], [state, doing] = stateOf(w, b), live = w.nets?.[b.power];
      html = `<b>${m.name}</b><span class="${state}">${doing}</span>${m.use && !b.isFree ? `<small>${BOLT}bere ${kw(live ? b.isBusy ? m.use : m.use * .05 : 0)} z ${kw(m.use)}</small>` : m.gen ? `<small>${BOLT}dává ${kw(b.isOn ? m.gen * (m.solar ? daylight(w.planet, Game.time) * w.planet.sun : 1) : 0)}</small>` : m.store ? `<small>${BOLT}nabito ${Math.round(b.charge)} z ${m.store} kJ</small>` : ''}`;
    } else if (isOn && p.tool === 1 && gap(p.x, p.y - 1.5, p.mx, p.my) < 16) {
      const f = w.flora.find(q => { const a = ART[q.k]; return Math.abs(dx(q.x, p.mx)) < Math.min(1.4, a[4] * q.s * .6) && p.my < q.y + .2 && p.my > q.y - a[5] * 2 * q.s; }), y = Math.floor(p.my), i = y >= 0 && y < H ? w.i(Math.floor(p.mx), y) : -1, t = i >= 0 && w.den[i] >= SOLID ? TERRAIN[w.mat[i]] : null;
      if (f && HARVEST[f.k]) html = `<b>${SCENERY[f.k][0]}</b><span>dá ${harvestOf(f)}× ${nameOf(HARVEST[f.k][0]).toLowerCase()}</span>`;
      else if (t?.isOre) html = `<b>${t.name}</b><small style="color:${rarity(t.item)[1]}">${rarity(t.item)[0]}</small>${t.hard > p.gear.drill ? `<span class="bad">Potřebuješ vrták ${LEVEL[t.hard]}</span>` : ''}`;
    }
    this.show('aim', 'hidden', !html);
    if (html) this.show('aim', 'html', html);
  },
  nearNet(w, p) { let best = null, d = 22; for (const b of w.builds.values()) if (b.k === 'm_pole' && b.net >= 0) { const g = gap(b.x, b.y, p.x, p.y); if (g < d) { d = g; best = w.nets?.[b.net]; } } return best; },
  renderHot(p) {
    const now = Game.slotNow, slot = (i, art, name, a, tip, n) => `<button class="slot ${now === i ? 'on' : ''} ${n === 0 ? 'none' : ''}" data-a="${a}" ${tip ? `data-tip="${tip}"` : ''}>${art ? icon(art) : ''}<u>${(i + 1) % 10}</u>${name ? `<em>${name}</em>` : ''}${n === undefined ? '' : `<b>${short(n)}</b>`}</button>`;
    const tools = TOOLS.map(([k, name], i) => { const art = k === 'scan' ? 'lens' : k === 'fill' ? 'rubble' : k + p.gear[k]; return slot(i, art, name, 'tool:' + (i + 1), art, k === 'fill' ? p.inv.rubble || 0 : undefined); }).join('');
    const hot = p.hot.map((k, i) => slot(i + 4, k, k && nameOf(k), 'hot:' + i, k, k && ITEMS[k] ? p.inv[k] || 0 : undefined)).join('');
    this.show('hot', 'html', tools + '<s></s>' + hot);
  },

  // ---------- Hlášky ----------
  message(text, kind = '') { const e = document.createElement('div'); e.className = kind; e.textContent = text; $('log').append(e); while ($('log').children.length > 5) $('log').firstChild.remove(); setTimeout(() => e.classList.add('out'), 6500); setTimeout(() => e.remove(), 7200); },
  pickup(k, n) { const p = this.picks[k]; if (p) { p.n += n; p.t = 2.2; } else this.picks[k] = { n, t: 2.2 }; this.dirty = true; this.renderPicks(); },
  renderPicks() { $('picks').innerHTML = Object.entries(this.picks).slice(-6).map(([k, p]) => `<div>${icon(k)}<span>${nameOf(k)}</span><b>+${p.n}</b></div>`).join(''); },
  questDone(q) { const e = document.createElement('div'); e.className = 'cheer'; e.innerHTML = `<small>Splněno</small><b>${q.name}</b><span>Odměna: bod volného výzkumu</span>`; $('toasts').append(e); setTimeout(() => e.remove(), 5000); Sound.play('quest'); },
  scan(text, k) { this.scanFor = .25; this.show('scan', 'hidden', !text); this.show('scan', 'html', `<span>${esc(text)}</span><div class="bar"><i style="width:${Math.min(1, k) * 100}%"></i></div>`); },
  log(text) { this.open('log', text); },
  win() { Gfx.flash = 3; cam.shake = 3; Sound.play('boss'); setTimeout(() => this.open('win'), 1800); },

  /** Přelet mezi planetami. `work` mezitím připraví cíl. */
  async flight(from, to, work) {
    const e = $('flight');
    e.innerHTML = `<div class="voyage"></div><div class="from">${this.planetArt(from)}</div><div class="to">${this.planetArt(to)}</div><div class="ship">${icon('rocket')}</div><p><b>${PLANETS[from].name} → ${PLANETS[to].name}</b><span id="fstep">Zážeh</span></p>`;
    e.hidden = false;
    await new Promise(r => setTimeout(r, 700));
    await Promise.all([work(text => { if ($('fstep')) $('fstep').textContent = text; }), new Promise(r => setTimeout(r, 2600))]);
    e.classList.add('out');
    setTimeout(() => { e.hidden = true; e.classList.remove('out'); e.innerHTML = ''; }, 700);
  },
  planetArt(key, size = 9) { const [x, y, w, h] = ART['w_' + key], k = size / w; return `<i class="planet" style="width:${size}rem;height:${size * h / w}rem;background-size:${SHEET.w * k}rem ${SHEET.h * k}rem;background-position:${-x * k}rem ${-y * k}rem"></i>`; },

  // ---------- Popisek pod myší ----------
  toBar(k, i) { Game.player.hot[i] = k; this.message(`${nameOf(k)} je v liště na klávese ${(i + 5) % 10}.`, 'good'); if (this.page) this.render(); },
  /** Pravý sloupec okna s velkým náhledem vybrané věci. */
  inspect(key) { this.show('inspect', 'hidden', !key); if (key) this.show('inspect', 'html', Detail.html(key)); },
  tip(key, x = 0, y = 0) {
    const e = $('tip');
    if (!key) { e.hidden = true; this.tipKey = null; return; }
    const isNew = this.tipKey !== key;
    this.tipKey = key;
    if (INSPECTED.includes(this.page)) { e.hidden = true; if (isNew && HOVERED.includes(this.page)) { this.trail = []; this.now = key; this.inspect(key); } return; }
    if (isNew || e.hidden) e.innerHTML = this.tipHtml(key);
    e.hidden = false;
    e.style.transform = `translate(${Math.min(x + 18, innerWidth - e.offsetWidth - 8)}px,${clamp(y - 20, 8, innerHeight - e.offsetHeight - 8)}px)`;
  },
  tipHtml(key) {
    if (key.startsWith('n:')) { const [name, text] = NOTES[key.slice(2)]; return `<h4>${name}</h4><p>${text}</p>`; }
    const [kind, id] = key.includes(':') ? key.split(':') : ['', key], inv = Game.player?.inv || {}, r = kind === 'r' ? RECIPE[id] : null, k = r ? Object.keys(r.out)[0] : id, it = ITEMS[k], m = MACHINES[k];
    const needs = bag => Object.entries(bag).map(([q, n]) => `<li class="${(inv[q] || 0) >= n ? 'ok' : ''}">${icon(q)}<span>${nameOf(q)}</span><b>${inv[q] || 0}/${n}</b></li>`).join('');
    const facts = m ? [m.use && `Příkon ${m.use} kW`, m.gen && `Výkon ${m.gen} kW`, `${m.w} × ${m.h} pole`].filter(Boolean).join(', ') : '';
    const ways = it && !r ? RECIPES.filter(q => q.out[k] && !q.id.includes('_hand')).slice(0, 3) : [];
    return `<div class="big">${icon(k)}</div><h4>${nameOf(k)}</h4>${rarity(k) ? `<small style="color:${rarity(k)[1]}">${rarity(k)[0]}</small>` : ''}${it?.text || m?.text ? `<p>${it?.text || m.text}</p>` : ''}${facts ? `<small>${facts}</small>` : ''}
      ${m ? `<ul>${needs(m.cost)}</ul>${m.gives ? `<small>Vyjdou z toho ${m.gives} kusy</small>` : ''}` : ''}${r ? `<ul>${needs(r.in)}</ul>` : ''}${ways.map(q => `<small>${q.m === 'hand' ? 'V ruce' : MACHINES[q.m].name}: ${Object.entries(q.in).map(([a, n]) => `${n}× ${nameOf(a)}`).join(' + ')}</small>`).join('')}`;
  },

  // ---------- Kreslení přes obraz ----------
  beginOverlay() {
    const c = this.layer ||= $('over').getContext('2d'), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
    if (c.canvas.width !== w || c.canvas.height !== h) { c.canvas.width = w; c.canvas.height = h; this.isDrawn = true; }
    if (this.isDrawn) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); this.isDrawn = false; }
    c.setTransform(d, 0, 0, d, 0, 0);
  },
  at(x, y) { this.isDrawn = true; return [(dx(cam.x, x) / cam.hw * .5 + .5) * innerWidth, ((y - cam.y) / cam.hh * .5 + .5) * innerHeight, innerHeight / cam.hh / 2]; },
  label(text, x, y, color = '#fff4de') { const [X, Y] = this.at(x, y), c = this.layer; c.font = '600 15px Barlow, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(12,16,28,.8)'; c.strokeText(text, X, Y); c.fillStyle = color; c.fillText(text, X, Y); },
  bar(x, y, k) { const [X, Y] = this.at(x, y), c = this.layer; c.fillStyle = 'rgba(12,16,28,.75)'; c.beginPath(); c.roundRect(X - 22, Y - 3, 44, 7, 3.5); c.fill(); c.fillStyle = k > .5 ? '#7fe0a0' : k > .25 ? '#ffc25a' : '#ff6a55'; c.beginPath(); c.roundRect(X - 21, Y - 2, 42 * clamp(k, .03, 1), 5, 2.5); c.fill(); },
  warn(x, y, sign) { const [X, Y] = this.at(x, y), c = this.layer; if (X < 0 || X > innerWidth) return; const r = 9 + Math.sin(Game.time * 5) * 1; c.fillStyle = sign === '?' ? '#5fd8e8' : sign === '⚡' ? '#ffd23f' : '#ff7a4d'; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); c.fillStyle = '#141a28'; c.font = '600 14px Barlow, sans-serif'; c.textAlign = 'center'; if (sign === '⚡') { c.beginPath(); [[1, -7], [-4, 1], [0, 1], [-1, 7], [4, -1], [0, -1]].forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](X + a, Y + b)); c.fill(); } else c.fillText(sign, X, Y + 4.5); },
  area(x, y, r, isOk = true) { const [X, Y, u] = this.at(x, y), c = this.layer; c.strokeStyle = isOk ? 'rgba(95,234,219,.55)' : 'rgba(255,110,90,.6)'; c.fillStyle = 'rgba(95,234,219,.06)'; c.setLineDash([6, 6]); c.lineWidth = 1.5; c.beginPath(); c.roundRect(X - r * u, Y - r * u, r * 2 * u, r * 2 * u, 12); c.fill(); c.stroke(); c.setLineDash([]); },
  box(x, y, w, h) { const [X, Y, u] = this.at(x, y), c = this.layer; c.strokeStyle = 'rgba(255,190,110,.7)'; c.fillStyle = 'rgba(255,190,110,.08)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(X, Y, w * u, h * u, 10); c.fill(); c.stroke(); },
  arrow(x, y, d) { const [X, Y, u] = this.at(x, y), c = this.layer; c.save(); c.translate(X, Y); c.rotate(d * Math.PI / 2); c.strokeStyle = '#fff4de'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-u * .28, 0); c.lineTo(u * .3, 0); c.moveTo(u * .08, -u * .2); c.lineTo(u * .3, 0); c.lineTo(u * .08, u * .2); c.stroke(); c.restore(); },
  newMap() { Maps.canvas = null; },
  /** Číslo, které vyskočí nad zasaženým místem. */
  pop(x, y, text, color = '#ffe0a8') { if (this.pops.length < 30) this.pops.push({ x: x + rnd(-.3, .3), y, text, color, t: 0 }); },
  drawPops(dt) { for (const q of this.pops) { q.t += dt; this.layer.globalAlpha = clamp(1.6 - q.t * 2, 0, 1); this.label(q.text, q.x, q.y - .4 - Math.sqrt(q.t) * 1.3, q.color); } this.layer.globalAlpha = 1; this.pops = this.pops.filter(q => q.t < .8); },
  /** Ukáže směr k cíli úkolu: nad ním poskakuje šipka, mimo obraz je u okraje i se vzdáleností. */
  pointer(x, y, text) {
    const [X, Y] = this.at(x, y), c = this.layer, w = innerWidth, h = innerHeight, isSeen = X > 60 && X < w - 60 && Y > 60 && Y < h - 130;
    let px = X, py = Y - 46 + Math.sin(Game.time * 4) * 4, a = Math.PI / 2;
    if (!isSeen) { a = Math.atan2(Y - h / 2, X - w / 2); const k = Math.min((w / 2 - 90) / Math.abs(Math.cos(a) || .001), (h / 2 - 150) / Math.abs(Math.sin(a) || .001)); px = w / 2 + Math.cos(a) * k; py = h / 2 + Math.sin(a) * k; }
    c.save(); c.translate(px, py); c.rotate(a); c.fillStyle = '#ffad42'; c.strokeStyle = 'rgba(10,12,17,.7)'; c.lineWidth = 3; c.beginPath(); c.moveTo(13, 0); c.lineTo(-7, 9); c.lineTo(-3, 0); c.lineTo(-7, -9); c.closePath(); c.stroke(); c.fill(); c.restore();
    c.font = '600 14px Barlow, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(10,12,17,.8)'; const s = isSeen ? text : `${text}, ${Math.round(gap(x, y, Game.player.x, Game.player.y))} m`; c.strokeText(s, px, py - 18); c.fillStyle = '#fff'; c.fillText(s, px, py - 18);
  },
};

const NOTES = { hp: ['Zdraví', 'Vrací se samo, když tě chvíli nic nezraní. V obytném modulu mnohem rychleji. Lékárnička je na klávese H.'], air: ['Vzduch', 'Ubývá pod vodou a na světech bez vzduchu. Doplní ho modul, kapsle kyslíku si skafandr vezme sám.'], jet: ['Trysky', 'Palivo na let. Drž mezerník a letíš, na zemi se hned dobije.'], noise: ['Hluk továrny', 'Stroje a vrtání dělají hluk. Čím víc, tím častěji přijdou nepřátelé. Pomůžou obranné věže.'] };
/** Kolik dá rostlina, když se vytěží. Roste s výškou. */
const harvestOf = f => Math.max(1, Math.round(ART[f.k][5] * 2 * f.s * (HARVEST[f.k]?.[1] || 1)));

// ---------- Mapy ----------
const Maps = {
  canvas: null, view: { x: 0, y: 120, z: 3 },
  paint(w) {
    if (!this.canvas) { this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H; this.image = this.canvas.getContext('2d').createImageData(W, H); this.key = w.key; const p = w.planet, c = h => rgb(h).map(v => v * 255), ORE = { coal: '#30343e', cu: '#ff8a4a', sn: '#dfe8ee', fe: '#c08a70', quartz: '#ffffff', sulfur: '#ffe04a', ti: '#c8a8f0', li: '#ffe0b8', w: '#7fc0a0', pt: '#eaffea', exo: '#c070ff', base: '#66758a', wall: '#6fe8d8', bed: '#15131c' }; this.colors = TERRAIN.map(t => c(!t ? '#000000' : t.key === 'soil' ? p.soil[1] : t.key === 'rock' ? p.rock[0] : t.key === 'deep' ? p.deep[1] : ORE[t.key])); this.sky = c(p.sky[0]); this.hole = c(p.deep[0]).map(v => v * .5); this.liquid = c(p.liquid?.color || '#000000'); }
    const d = this.image.data;
    for (let i = 0; i < W * H; i++) { const o = i * 4; if (!w.seen[i]) { d[o + 3] = 0; continue; } const c = w.den[i] >= SOLID ? this.colors[w.mat[i]] : w.liq[i] > 60 ? this.liquid : (i / W | 0) < w.surf[i % W] ? this.sky : this.hole; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
    this.canvas.getContext('2d').putImageData(this.image, 0, 0);
  },
  draw(cv, w, x, y, z, isFull) {
    const c = cv.getContext('2d'), W2 = cv.width / 2, H2 = cv.height / 2;
    c.imageSmoothingEnabled = true; c.fillStyle = '#0f1420'; c.fillRect(0, 0, cv.width, cv.height);
    for (const s of [-1, 0, 1]) c.drawImage(this.canvas, W2 + (s * W - x) * z, H2 - y * z, W * z, H * z);
    const dot = (px, py, color, r, text) => { const X = W2 + dx(x, px) * z, Y = H2 + (py - y) * z; if (X < -20 || Y < -20 || X > cv.width + 20 || Y > cv.height + 20) return; c.fillStyle = '#141a28'; c.beginPath(); c.arc(X, Y, r + 2, 0, TAU); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); if (isFull && text) { c.font = '700 13px Barlow, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(12,16,28,.85)'; c.strokeText(text, X, Y - r - 6); c.fillStyle = '#fff4de'; c.fillText(text, X, Y - r - 6); } };
    const known = (a, b) => w.seen[w.i(Math.floor(a), clamp(Math.floor(b), 0, H - 1))];
    for (const t of w.things) if (!t.done && t.k !== 'r_pillar' && known(t.x, t.y - 1)) dot(t.x, t.y - 1, t.gate ? '#ff5a7a' : '#6fe8d8', isFull ? 5 : 3, t.gate ? 'Brána' : t.log ? 'Terminál' : 'Zásobník');
    for (const n of w.nodes) if (known(n.x, n.y - 1)) dot(n.x, n.y - 1, NODE_COLOR[n.ore], (isFull ? 3.5 : 2) + n.rich * .8, isFull && z > 2.4 ? `${nameOf(nodeItem(n.ore))} (${GRADES[n.rich][0].toLowerCase()})` : '');
    for (const b of w.builds.values()) if (b.k !== 'm_belt') { const m = MACHINES[b.k]; c.fillStyle = b.k === 'm_hab' || b.k === 'm_pad' ? '#ffb070' : '#f2eadb'; c.fillRect(W2 + dx(x, b.x) * z, H2 + (b.y - y) * z, Math.max(2, m.w * z), Math.max(2, m.h * z)); }
    for (const m of w.mobs) if (CREATURES[m.k].dmg && !CREATURES[m.k].boss && gap(m.x, m.y, Game.player.x, Game.player.y) < 60) dot(m.x, m.y, '#ff6a55', 2.5);
    for (const p of Net.players.values()) if (p.planet === w.key && p.isIn) dot(p.x, p.y - 1.5, p.color || '#8fd0ff', isFull ? 6 : 4, p.name);
    dot(Game.player.x, Game.player.y - 1.5, '#fff4de', isFull ? 6 : 4, 'Ty');
  },
  mini(w, p) { if (!this.canvas || this.key !== w.key || w.mapDirty || Game.tick - (this.paintAt || 0) > 240) { w.mapDirty = false; if (!this.canvas || this.key !== w.key || Game.tick - (this.paintAt || -99) > 40) { this.paintAt = Game.tick; this.paint(w); } } const cv = $('mini'), d = Math.min(devicePixelRatio || 1, 2), cw = Math.round(cv.clientWidth * d), ch = Math.round(cv.clientHeight * d); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } this.draw(cv, w, p.x, p.y - 2, 1.7 * d * cw / 240 / d, false); },
  full() { const cv = $('big'), w = Game.world; if (!cv) return; cv.width = cv.clientWidth; cv.height = cv.clientHeight; if (!this.isPlaced || this.placedOn !== w.key) { Object.assign(this.view, { x: Game.player.x, y: Game.player.y, z: 3 }); this.isPlaced = true; this.placedOn = w.key; } this.paint(w); this.draw(cv, w, this.view.x, this.view.y, this.view.z, true); },
  stars() {
    const cv = $('sys'); if (!cv) return;
    const c = cv.getContext('2d'), w = cv.width = cv.clientWidth, h = cv.height = cv.clientHeight, random = randomOf(5);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,245,225,${.15 + random() * .7})`; c.beginPath(); c.arc(random() * w, random() * h, random() * 1.5, 0, TAU); c.fill(); }
    const g = c.createRadialGradient(0, h / 2, 0, 0, h / 2, h * .8); g.addColorStop(0, 'rgba(255,214,140,.95)'); g.addColorStop(.18, 'rgba(255,150,80,.55)'); g.addColorStop(1, 'rgba(255,120,60,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,244,222,.16)'; c.lineWidth = 1.5;
    for (const p of Object.values(PLANETS)) { const X = p.orbit[0] * w, Y = (.5 + Math.sin(p.orbit[1]) * .3) * h, r = Math.hypot(X, Y - h / 2); if (p.key === 'selen') continue; c.beginPath(); c.arc(0, h / 2, r, -1.5, 1.5); c.stroke(); }
  },
};

// ---------- Klikání v oknech ----------
const Clicks = {
  none() { }, close: () => UI.close(), page: k => { if (UI.page !== k) UI.open(k); }, tool: i => Game.pickSlot(i - 1), hot: i => Game.useSlot(+i),
  kind: k => { UI.sub.bag = k; UI.html = null; }, sort: k => { UI.sort = k; }, sub: k => { UI.sub[UI.page] = k; UI.find = ''; UI.html = null; $('body').scrollTop = 0; }, pick: (a, b) => { UI.trail = []; UI.now = b ? `${a}:${b}` : a; UI.amount = 1; }, look: (a, b) => UI.look(b ? `${a}:${b}` : a), back: () => { UI.now = UI.trail.pop(); }, bar: (k, i) => UI.toBar(k, +i), amount: n => { UI.amount = clamp((UI.amount === 1 && +n > 1 ? 0 : UI.amount) + +n, 1, 50); },
  craft: id => Game.act('craft', { id, n: UI.amount }), cancel: () => Game.act('cancel'), use: k => Game.useItem(k), study: k => Game.act('study', { k }),
  build: k => Game.setBuild(k), tech: k => Game.act('research', { k }), free: () => Game.act('free'),
  take: (from, k) => Game.act('take', { id: UI.arg, k, from }), takeall: () => Game.act('take', { id: UI.arg, from: Game.world.builds.get(UI.arg)?.k === 'm_chest' ? 'in' : 'out' }),
  put: (k, _, e) => Game.act('insert', { id: UI.arg, k, n: e.shiftKey ? 2000 : 10 }), recipe: id => Game.act('config', { id: UI.arg, recipe: id || null }), only: k => Game.act('config', { id: UI.arg, only: k || null }), to: k => Game.act('config', { id: UI.arg, to: k }),
  fly: to => { if (to !== Game.world.key) Game.act('launch', { to }); },
  set: (k, v) => { Settings.set(k, v === 'true' ? true : v === 'false' ? false : +v); UI.render(); }, save: async () => { UI.message(await Save.now() ? 'Uloženo' : 'Uložení se nepovedlo', 'good'); }, quit: () => Main.quit(),
  net: () => { UI.page = 'net'; UI.render(); NetUI.watch(); }, win(k) { UI.open(k); },
};
addEventListener('pointerdown', e => {
  const t = e.target.closest?.('[data-a]');
  if (!t || t.disabled || e.button) return;
  e.preventDefault();
  document.activeElement?.blur?.();
  const [a, ...args] = t.dataset.a.split(':'), fn = Clicks[a] || NetUI.clicks[a] || Main.clicks[a];
  if (!fn) return;
  if (a !== 'tool' && a !== 'none') Sound.play('click');
  fn(args[0], args[1], e);
  if (UI.page && !['close', 'fly', 'net', 'set'].includes(a)) UI.render();
});
addEventListener('pointerover', e => { const b = e.target.closest?.('button'); if (b && b !== UI.under && UI.page) Sound.play('hover'); UI.under = b; });
addEventListener('mousemove', e => { UI.overHud = e.target.id !== 'c'; const t = e.target.closest?.('[data-tip]'); UI.tip(t ? t.dataset.tip : null, e.clientX, e.clientY); if (UI.page === 'map' && e.buttons & 1 && e.target.id === 'big') { Maps.view.x = wrap(Maps.view.x - e.movementX / Maps.view.z); Maps.view.y = clamp(Maps.view.y - e.movementY / Maps.view.z, 0, H); Maps.full(); } });
addEventListener('input', e => { if (e.target.id === 'find') { UI.find = e.target.value; UI.render(); } if (e.target.dataset.range) Settings.set(e.target.dataset.range, +e.target.value); });
