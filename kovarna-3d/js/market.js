'use strict';
/**
 * Ekonomika Obchodního města: ceny, příkazy, aukce a zakázky. Zatím tu obchodují postavy řízené hrou.
 * Až poběží herní server, nahradí se tenhle soubor voláním serveru, zbytek hry se měnit nemusí.
 */
const IMPORTS = ['sulfur', 'methane', 'helium', 'ore_ti', 'ore_li', 'ore_w', 'ore_pt', 'exo']; // vozí je lodě z jiných planet
const RAW_VALUE = { rubble: 1, sand: 1, clay: 1.2, biomass: 1.5, water: 3, coal: 3, ore_cu: 4, ore_fe: 4.5, ore_sn: 5, quartz: 9, spore: 14, sulfur: 10, methane: 12, ore_ti: 24, ore_li: 26, helium: 45, ore_w: 60, ore_pt: 90, exo: 260 };
const BIDDERS = ['Kapitánka Vlna', 'Baron Šroub', 'Teta Kometa', 'Hladový Joe', 'Slečna Mlhovina', 'Kmotr Magnet', 'Robot 7B', 'Profesor Prach'];
const Market = {
  fresh: () => ({ push: {}, orders: [], lots: [], deals: [], spin: -999, id: 1 }),
  get data() { return Home.data.market ||= this.fresh(); },
  /** Základní cena: u surovin daná, u výrobků podle toho, z čeho jsou, plus práce. */
  get base() { if (this.v) return this.v; const v = { ...RAW_VALUE }; for (let n = 0; n < 14; n++) for (const r of RECIPES) { const out = Object.keys(r.out); if (out.length > 1 || RAW_VALUE[out[0]] || v[out[0]] || LOCKED_RECIPES[out[0]] || !Object.keys(r.in).every(k => v[k])) continue; v[out[0]] = (Object.entries(r.in).reduce((s, [k, c]) => s + v[k] * c, 0) * 1.16 + r.time * .8) / r.out[out[0]]; } return this.v = v; },
  goods() { return this.list ||= Goals.reachable().filter(k => this.base[k] && !/^(cr_|pu_)/.test(k)); },
  wave(k) { const h = hashOf(k.length * 31 + k.charCodeAt(0), k.charCodeAt(k.length - 1) * 7 + k.charCodeAt(1), 5), t = Game.time; return .17 * Math.sin(t / (420 + h % 500) + h % 97) + .09 * Math.sin(t / (110 + h % 90) + h % 53); },
  mid(k) { return this.base[k] * Math.max(.3, 1 + this.wave(k) + (this.data.push[k] || 0)); },
  get fee() { return .05 - up('trade') * .006 - Skill.get('trade') * .03; },
  has: k => (Game.player.inv[k] || 0) + (Home.data.store[k] || 0),
  move(k, n) { return Math.min(.4, n * this.base[k] / 40000); },
  /** Celková cena obchodu. Velký nákup cenu zvedá, velký prodej ji sráží. */
  quote(side, k, n) { const m = this.move(k, n), one = this.mid(k); return side === 'sell' ? Math.floor(one * (1 - m / 2) * .95 * (1 - this.fee) * n) : Math.ceil(one * (1 + m / 2) * 1.05 * (1 + this.fee) * n); },
  shift(k, v) { const p = this.data.push; p[k] = clamp((p[k] || 0) + v, -.6, .8); },
  arrive(k, n) { put(Game.player.inv, k, n); if (IMPORTS.includes(k)) Game.made[k] = (Game.made[k] || 0) + n; },
  count(k, n = 1) { Game.made[k] = (Game.made[k] || 0) + n; },
  sell(k, n) { n = Math.min(n, this.has(k)); if (n < 1) return; const kr = this.quote('sell', k, n); if (kr < 1) return UI.message('Za tak málo ti nikdo nic nedá. Přidej kusy.', 'bad'); Home.take({ [k]: n }); Game.earn(kr); this.shift(k, -this.move(k, n)); this.count('sold', n); Sound.play('coin'); },
  buy(k, n) { const kr = this.quote('buy', k, n); if (!Home.pay(kr, 0, 'money')) return; this.arrive(k, n); this.shift(k, this.move(k, n)); this.count('bought', n); Sound.play('coin'); },
  // ---------- Příkazy za vlastní cenu ----------
  limit(k) { return Math.round(clamp(20000 / this.base[k], 5, 5000)); },
  order(side, k, n, off) {
    const d = this.data, price = this.mid(k) * (1 + off / 100); n = Math.min(n, this.limit(k), side === 'sell' ? this.has(k) : 1e9); if (n < 1) return UI.message('Nemáš co nabídnout.', 'bad'); if (d.orders.length >= 10) return UI.message('Víc než deset příkazů najednou mít nemůžeš.', 'bad');
    if (side === 'sell') Home.take({ [k]: n }); else if (!Home.pay(Math.ceil(price * n * (1 + this.fee)), 0, 'money')) return; d.orders.push({ id: d.id++, side, k, n, all: n, price, fee: this.fee }); this.count('orders'); UI.message(`Příkaz zadán: ${side === 'sell' ? 'prodat' : 'koupit'} ${n}× ${nameOf(k).toLowerCase()}.`, 'good');
  },
  cancel(id) { const d = this.data, o = d.orders.find(q => q.id === +id); if (!o) return; d.orders.splice(d.orders.indexOf(o), 1); if (o.side === 'sell') put(Game.player.inv, o.k, o.n); else Game.player.credits += Math.floor(o.price * o.n * (1 + o.fee)); },
  fill(o) { const now = this.mid(o.k), edge = (o.side === 'sell' ? now - o.price : o.price - now) / now; if (edge < -.13 || !chance(clamp(.28 + edge * 2, .02, 1))) return; const n = Math.min(o.n, Math.max(1, Math.ceil(o.all * .06))); o.n -= n; if (o.side === 'sell') { Game.earn(Math.round(o.price * n * (1 - o.fee))); this.count('sold', n); } else { this.arrive(o.k, n); this.count('bought', n); } if (!o.n) { const d = this.data; d.orders.splice(d.orders.indexOf(o), 1); UI.message(`Příkaz vyřízen: ${nameOf(o.k).toLowerCase()}, ${o.all} kusů.`, 'good'); } },
  // ---------- Aukce ----------
  makeLot() {
    const r = Math.random(), free = SKINS.filter(s => !Home.data.skins[s.k] && !this.data.lots.some(l => l.skin === s.k)), fins = FINISHES.filter(f => f.price && !Home.data.fins[f.k] && !this.data.lots.some(l => l.fin === f.k)); let lot;
    const ups = Object.keys(UPGRADES).filter(k => UPGRADES[k].cost[up(k)] && !this.data.lots.some(l => l.up === k)); if (chance(.22) && ups.length) { const k = pick(ups), c = UPGRADES[k].cost[up(k)]; lot = { up: k, name: `Vylepšení: ${UPGRADES[k].name.toLowerCase()}`, worth: Object.entries(c).reduce((s, [q, n]) => s + this.base[q] * n, 0) * 1.25 + 300 }; } else if (r < .2 && free.length) { const s = pick(free); lot = { skin: s.k, name: s.name, worth: s.dust * 160 }; } else if (r < .38 && fins.length) { const f = pick(fins); lot = { fin: f.k, name: 'Povrch ' + f.name.toLowerCase(), worth: f.price[0] * .8 }; } else if (r < .52) { const n = Math.round(rnd(3, 12)); lot = { dust: n, name: n + ' hvězdného prachu', worth: n * 150 }; }
    else { const k = pick(r < .78 ? IMPORTS : this.goods().filter(q => this.base[q] > 12)), n = Math.round(clamp(rnd(400, 3500) / this.base[k], 1, 300)); lot = { k, n, name: `${n}× ${nameOf(k).toLowerCase()}`, worth: this.base[k] * n }; }
    return this.open(lot, rnd(70, 240));
  },
  open(lot, time) { const d = this.data; Object.assign(lot, { id: d.id++, price: Math.max(10, Math.round(lot.worth * .45)), by: null, end: Game.time + time, max: BIDDERS.map(() => lot.worth * rnd(.6, 1.15)) }); d.lots.push(lot); return lot; },
  next: l => l.by === null ? l.price : Math.ceil(l.price * 1.07 + 1),
  bid(id) { const l = this.data.lots.find(q => q.id === +id); if (!l || l.mine || l.by === 'ty') return; const kr = this.next(l); if (!Home.pay(kr, 0, 'money')) return; l.price = kr; l.by = 'ty'; l.end = Math.max(l.end, Game.time + 12); Sound.play('coin'); },
  offer(k, n) { n = Math.min(n, this.has(k)); const d = this.data; if (n < 1) return; if (d.lots.filter(l => l.mine).length >= 3) return UI.message('V aukci můžeš mít najednou tři věci.', 'bad'); Home.take({ [k]: n }); this.open({ k, n, mine: true, name: `${n}× ${nameOf(k).toLowerCase()}`, worth: this.mid(k) * n }, 90); UI.message('Tvoje zboží jde do aukce. Draží se minutu a půl.', 'good'); },
  /** Zbraň nebo zbroj z výbavy jde do aukce. */
  offerGear(n) { const i = Hero.list()[SLOTS + n]; if (!i) return; if (this.data.lots.filter(l => l.mine).length >= 3) return UI.message('V aukci můžeš mít najednou tři věci.', 'bad'); const name = Hero.itemName(i), sada = Podoba.set(i); Hero.core.rpg_drop(n); this.open({ gear: [i.slot, i.rarity, i.level, i.seed, i.source, i.plus], set: MISTO_KUS[i.slot] ? sada : undefined, mine: true, name, worth: i.price * 1.2 }, 90); UI.message(`${name} jde do aukce. Draží se minutu a půl.`, 'good'); },
  rival(l) { const i = Math.floor(Math.random() * BIDDERS.length), kr = this.next(l); if (l.by === i || l.max[i] < kr) return; if (l.by === 'ty') { Game.player.credits += l.price; UI.message(`${BIDDERS[i]} tě přeplatil(a): ${l.name}, ${money(kr)} zl.`, 'bad'); } l.price = kr; l.by = i; l.end = Math.max(l.end, Game.time + 12); },
  close(l) {
    if (l.gear && l.by === null && !Hero.core?.rpg_add(...l.gear)) { l.end = Game.time + 60; return UI.message(`O ${l.name} nebyl zájem a ve výbavě nemáš místo. Draží se dál.`); } if (l.set && l.by === null) { const [slot, , level, seed, source] = l.gear; Home.data.sady[Podoba.klic({ slot, level, seed, source })] = l.set; Podoba.sbirej(); }
    const d = this.data; d.lots.splice(d.lots.indexOf(l), 1);
    if (l.mine) { if (l.by === null) { if (!l.gear) put(Game.player.inv, l.k, l.n); UI.message(`O ${l.name} nebyl zájem, máš je zpět.`); } else { Game.earn(Math.round(l.price * (1 - this.fee))); this.count('auctioned'); UI.message(`Vydraženo: ${l.name} za ${money(l.price)} zl., koupil(a) ${BIDDERS[l.by]}.`, 'good'); } return; }
    if (l.by !== 'ty') return; this.count('won'); if (l.skin) Home.data.skins[l.skin] = 1; else if (l.fin) Home.data.fins[l.fin] = 1; else if (l.up) { if (UPGRADES[l.up].cost[up(l.up)]) Home.raise(l.up); else Game.earn(l.price); } else if (l.dust) Home.data.dust += l.dust; else this.arrive(l.k, l.n); UI.message(`Vyhrál jsi aukci: ${l.name}.`, 'good'); Sound.play('quest');
  },
  // ---------- Zakázky ----------
  makeDeal() { const k = pick(this.goods().filter(q => !IMPORTS.includes(q) && this.base[q] < 400)), worth = rnd(300, 2600) * (1 + Goals.done / 250), n = Math.round(clamp(worth / this.base[k], 2, 600)); return { id: this.data.id++, k, n, who: pick(BIDDERS), pay: Math.round(this.base[k] * n * rnd(1.35, 1.7) / 10) * 10, dust: 1 + Math.floor(worth / 1500), end: Game.time + rnd(900, 1800) }; },
  deliver(id) { const d = this.data, q = d.deals.find(x => x.id === +id); if (!q) return; if (!Home.has({ [q.k]: q.n })) return UI.message(`Chybí ti ${q.n - this.has(q.k)}× ${nameOf(q.k).toLowerCase()}.`, 'bad'); Home.take({ [q.k]: q.n }); Game.earn(q.pay); Home.data.dust += q.dust; this.count('deals'); d.deals.splice(d.deals.indexOf(q), 1); UI.message(`Zakázka splněna: ${money(q.pay)} zl. a ${q.dust} prachu.`, 'good'); Sound.play('quest'); },
  refuse(id) { const d = this.data; d.deals = d.deals.filter(q => q.id !== +id); this.wait = Math.max(this.wait || 0, 8); },
  // ---------- Čas ----------
  step(dt) {
    if ((this.t = (this.t || 0) + dt) < 1) return; this.t = 0; const d = this.data, now = Game.time; for (const k in d.push) { d.push[k] *= .9985; if (Math.abs(d.push[k]) < .001) delete d.push[k]; }
    if ((this.n = (this.n || 0) + 1) % 5 === 0) for (const o of [...d.orders]) this.fill(o);
    for (const l of [...d.lots]) if (now > l.end) this.close(l); else if (chance(.2)) this.rival(l);
    while (d.lots.filter(l => !l.mine).length < 6) this.makeLot(); d.deals = d.deals.filter(q => now < q.end); if ((this.wait = (this.wait || 0) - 1) <= 0 && d.deals.length < 5) d.deals.push(this.makeDeal());
  },
  /** Co je teď nejvýhodnější koupit a prodat, řekne věštkyně. */
  tip() { const l = this.goods().map(k => [this.mid(k) / this.base[k], k]).sort((a, b) => a[0] - b[0]); return [l[0][1], l.at(-1)[1]]; },
};