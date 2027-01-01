'use strict';
/**
 * Zapojení databáze předmětů (ItemDB) do hry. Všechno leží ve stejném batohu (Game.player.inv) jako ostatní suroviny.
 * Kořist padá z nepřátel, suroviny a hotové věci se vyrábějí v dílně na ostrově, obchoduje se ve městě.
 * Zbraně a zbroj nejsou suroviny: vyrobené, koupené i nalezené jdou rovnou do výbavy, kterou zvětšují vaky. Prodávají se jen u výkupčího nebo v aukci.
 * Jejich sílu počítá Rust z úrovně a vzácnosti, sloupce attack a armor jsou jen orientační.
 */
const Veci = {
  /** Kam kus patří ve výbavě. Plášť se nosí přes ramena. */
  SLOT: { weapon: 0, shield: 1, helm: 2, chest: 3, legs: 4, boots: 5, ring: 6, neck: 7, cloak: 8 },
  DRUHY: [['weapon', 'Zbraně'], ['armor', 'Výstroj'], ['potion', 'Lektvary'], ['food', 'Jídlo'], ['house', 'Podlahy a stěny'], ['decor', 'Dekorace'], ['mount', 'Sedla'], ['pet', 'Mazlíčci'], ['bag', 'Vaky'], ['material', 'Suroviny'], ['loot', 'Kořist'], ['mam', 'Co mám']],
  /** Z čeho se ve hře dělá drť: m_0 až m_14. */
  Z_CEHO: ['ore_cu', 'ore_sn', 'ore_fe', 'ore_ti', 'ore_w', 'ore_pt', 'ore_li', 'quartz', 'sulfur', 'exo', 'biomass', 'biomass', 'clay', 'coal', 'in_hs'],
  CASTI: [['hide', 40], ['fang', 27], ['claw', 15], ['gland', 12], ['heart', 4], ['essence', 2]],
  UCINKY: {
    health: n => `Hned vyléčí ${25 + n * 15} % zdraví.`, energy: n => `Hned doplní ${n * 25} energie.`, food: n => `Vyléčí ${n * 10} % zdraví a doplní ${n * 10} energie.`,
    might: n => `Tři minuty o ${n * 6} % silnější rány.`, haste: n => `Tři minuty o ${n * 6} % rychlejší útoky.`, guard: n => `Tři minuty dostáváš o ${n * 6} % menší rány.`,
    luck: n => `Pět minut o ${n * 20} % větší šance na kořist.`, sight: n => `Pět minut ti svítí na cestu do ${8 + n * 4} metrů.`, breath: n => `${n * 2} minuty tě chrání před mrazem, žárem a tlakem planet i bez skafandru.`,
  },
  kusy: new Map(), mobi: [], stesti: [0, 0], zrak: [0, 0], dech: 0,
  /** Dvě čísla, podle kterých se kus výbavy pozná v uložené hře. Závisí jen na jeho id, řádky v tabulkách se tedy smí přidávat kamkoli. */
  cislo(id) { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0; return [h >>> 16, 1000 + (h & 0xffff) % 64000]; },
  kus(i) { return i.source >= 1000 ? this.kusy.get(i.seed + ':' + i.source) : undefined; },
  /** Platí pro záznam z ItemDB (cat) i z ITEMS (group). */
  jeVybava: it => ['weapon', 'armor'].includes(it?.cat || it?.group),
  /** Za kolik kus výbavy vykoupí kdokoli v batohu, stejný vzorec má Rust v Item::price(). */
  vykup: it => Math.round((6 + it.level * 2.2) * (1 + it.rar) ** 1.5),
  init() {
    const v = Market.base, by = ItemDB.by;
    for (const it of ItemDB.list) {
      if (it.use) it.text = this.UCINKY[it.use](it.power); else if (it.cat === 'loot') it.text = 'Padá z nepřátel. Surovina do výroby.'; else if (it.cat === 'house' || it.cat === 'decor' || it.cat === 'mount' || it.cat === 'pet') it.text += ' Zatím jen do sbírky.';
      if (it.slot === 'cloak') it.text += ' Nosí se na místě nárameníků.';
      addItem(it.id, it.name, it.cat, it.text, { rare: it.rar, db: 1 }); v[it.id] = it.price;
      if (this.jeVybava(it)) this.kusy.set(this.cislo(it.id).join(':'), it); if (it.cat === 'loot') { const m = it.id.split('_')[1]; if (!this.mobi.includes(m)) this.mobi.push(m); }
    }
    // suroviny se dělají z toho, co ve hře už je: ruda, drť, ingot, slitina
    this.Z_CEHO.forEach((z, n) => { const d = `m_${n}_crush`, i = `m_${n}_ingot`; by[d].craft = { [z]: Math.max(1, Math.ceil(by[d].price / v[z])) }; by[i].craft = { [d]: 3 }; by[`m_${n}_alloy`].craft = { [i]: 3 }; v[d] = Math.max(v[d], v[z] * by[d].craft[z]); v[i] = Math.max(v[i], v[d] * 3); v[`m_${n}_alloy`] = Math.max(v[`m_${n}_alloy`], v[i] * 3); });
    for (const it of ItemDB.list) if (it.craft) {
      const cena = Object.entries(it.craft).reduce((s, [k, n]) => s + v[k] * n, 0); if (it.cat !== 'material') v[it.id] = Math.max(it.price, cena * 1.16, this.jeVybava(it) ? this.vykup(it) * 1.25 : 0);
      RECIPE['db_' + it.id] = { id: 'db_' + it.id, m: 'm_assembler', out: { [it.id]: 1 }, in: it.craft, time: it.cat === 'material' ? 2 : Math.min(30, 3 + Math.round(it.price ** .35)), hand: false };
    }
  },
  /** Kolik míst má výbava: 60 a co přidají nasazené vaky. */
  get mist() { return 60 + Home.data.vaky.reduce((s, k) => s + (ItemDB.by[k]?.power || 0), 0); },
  volno: () => Math.max(0, Veci.mist - (Hero.list().length - SLOTS)),
  /** Ikona zbroje z databáze: stejný model, jaký bude mít kus na postavě. */
  fotka(it) { const slot = this.SLOT[it.slot], k = it.cat === 'armor' && MISTO_KUS[slot]; if (!k || !Hero.isOn) return ''; const [seed, source] = this.cislo(it.id); return Ikony.kus(Podoba.set({ slot, seed, source, level: it.level, rarity: it.rar }), k); },
  /** Řekne Rustu, kolik je míst, a zbraně ze starých uložených her přesune ze surovin do výbavy. */
  usporadej() { Hero.core.rpg_room(this.mist); const v = Game.player.inv; for (const k of Object.keys(v)) if (ITEMS[k] && this.jeVybava(ITEMS[k])) while (v[k] > 0 && this.prijmi(k, 1)) put(v, k, -1); },
  /** Dá zbraň nebo zbroj rovnou do výbavy. Vrací false, když to není výbava nebo není místo. */
  prijmi(id, n = 1) { const it = ItemDB.by[id]; if (!it || !this.jeVybava(it) || !Hero.isOn) return false; if (this.volno() < n) { UI.message('Výbava je plná. Prodej něco ve městě, nebo si nasaď vak.', 'bad'); return false; } const [seed, source] = this.cislo(id); for (let i = 0; i < n; i++) Hero.core.rpg_add(this.SLOT[it.slot], it.rar, it.level, seed, source, 0); Podoba.sbirej(); return true; },
  nasadit(id) { const v = Home.data.vaky, p = Game.player, it = ItemDB.by[id]; if (it?.cat !== 'bag' || !(p.inv[id] > 0)) return; if (v.length >= 4) { const m = v.reduce((a, k, i) => ItemDB.by[k].power < ItemDB.by[v[a]].power ? i : a, 0); if (ItemDB.by[v[m]].power >= it.power) return UI.message('Máš nasazené čtyři vaky a tenhle není větší.', 'bad'); put(p.inv, v[m], 1); v.splice(m, 1); } v.push(id); put(p.inv, id, -1); UI.vec = null; this.usporadej(); Sound.play('equip'); UI.message(`${it.name}: výbava má teď ${this.mist} míst.`, 'good'); },
  sundat(i) { const v = Home.data.vaky, k = v[i]; if (!k) return; if (Hero.list().length - SLOTS > this.mist - ItemDB.by[k].power) return UI.message('Vak není prázdný. Nejdřív uvolni místo ve výbavě.', 'bad'); v.splice(i, 1); put(Game.player.inv, k, 1); Hero.core.rpg_room(this.mist); Sound.play('equip'); },
  vakyHtml() { const v = Home.data.vaky, ceka = Object.entries(Game.player.inv).reduce((s, [k, n]) => s + (ITEMS[k] && this.jeVybava(ITEMS[k]) ? n : 0), 0); return `<div class="vaky"><small>Vaky</small>${[0, 1, 2, 3].map(i => v[i] ? `<button class="slotbox" data-tip="${v[i]}" data-a="vaksundat:${i}" title="Kliknutím sundáš">${icon(v[i])}<b>+${ItemDB.by[v[i]].power}</b></button>` : '<div class="slotbox none"></div>').join('')}</div>${ceka ? `<p class="warn">${ceka} kusů čeká, až bude ve výbavě místo.</p>` : ''}`; },
  ma: id => Veci.jeVybava(ItemDB.by[id]) ? Hero.isOn ? Hero.list().filter(i => i && Veci.kus(i) === ItemDB.by[id]).length : 0 : Market.has(id), vDilne: () => Home.isHere && Home.hasPiece('workshop'), vMeste: () => !!Game.world.p.isTown && !!UI.uNpc,
  /** Výbava se nikdy nedá koupit levněji, než za kolik ji vykoupí batoh. */
  cena(id, n = 1) { const it = ItemDB.by[id]; return Math.max(Market.quote('buy', id, n), this.jeVybava(it) ? Math.ceil(this.vykup(it) * 1.4) * n : 0); },
  /** Co odnese hrdina z poraženého nepřítele. Silnější nepřítel nosí věci na vyšší stupně výbavy. */
  korist(level, rank) {
    if (!rank && !chance(.34 * (1 + (this.stesti[0] > Game.time ? this.stesti[1] * .2 : 0)))) return; const t = Math.floor((level - 1) / 8) + Math.floor(Math.random() * 9); let r = Math.random() * 100, cast = 'hide'; for (const [c, w] of this.CASTI) { if (r < w) { cast = c; break; } r -= w; }
    Game.give(`l_${this.mobi[t % this.mobi.length]}_${cast}`, 1 + rank);
  },
  koupit(id, n) { const it = ItemDB.by[id]; if (!it || !(n > 0) || !this.vMeste()) return; if (it.cat === 'loot') return UI.message('Kořist se nekupuje, tu musíš ulovit.', 'bad'); if (this.jeVybava(it) && this.volno() < n) return UI.message('Výbava je plná. Prodej něco, nebo si nasaď vak.', 'bad'); if (!Home.pay(this.cena(id, n), 0, 'money')) return; if (!this.prijmi(id, n)) put(Game.player.inv, id, n); Market.shift(id, Market.move(id, n)); Market.count('bought', n); Sound.play('coin'); },
  prodat(id, n) { if (ItemDB.by[id] && !this.jeVybava(ItemDB.by[id]) && this.vMeste()) Market.sell(id, n); },
  vyrobit(id, n) { if (!RECIPE['db_' + id]) return; if (!this.vDilne()) return UI.message('Vyrábí se v dílně na tvém ostrově.', 'bad'); Home.job('db_' + id, n); },
  /** Výkupčí koupí kus výbavy z batohu, nasazené věci ne. */
  vykoupit(n) { if (!this.vMeste()) return UI.message('Výbava se prodává jen ve městě u výkupčího nebo v aukci.', 'bad'); const i = Hero.list()[SLOTS + n]; if (!i) return; const jm = Hero.itemName(i); Game.earn(Hero.core.rpg_drop(n)); Market.count('sold'); this.usporadej(); Sound.play('coin'); UI.message(`Prodáno: ${jm} za ${money(i.price)} zl.`, 'good'); },
  vykoupitHorsi() { if (!this.vMeste()) return UI.message('Výbava se prodává jen ve městě u výkupčího nebo v aukci.', 'bad'); const l = Hero.list(), w = l.slice(0, SLOTS); let sum = 0, n = 0; for (let i = l.length - 1; i >= SLOTS; i--) { const q = l[i]; if (q.score < (w[q.slot]?.score || 0) && q.rarity < 4) { sum += Hero.core.rpg_drop(i - SLOTS); n++; } } if (!n) return UI.message('Nic horšího, než máš na sobě, tu není.'); Game.earn(sum); Market.count('sold', n); this.usporadej(); Sound.play('coin'); UI.message(`Prodáno ${n} kusů za ${money(sum)} zlata.`, 'good'); },
  drazit(n) { if (this.vMeste()) Market.offerGear(n); },
  pouzit(id) {
    const it = ItemDB.by[id], p = Game.player; if (!it?.use || !(p.inv[id] > 0) || !Hero.isOn || Hero.v.down) return false; const n = it.power, u = it.use, hned = u === 'health' || u === 'energy' || u === 'food';
    if (hned && !isFight(Game.world)) { UI.message('Tady je ti dobře. Nech si to na cesty.'); return false; } if (hned && Hero.drink > 0) { UI.message(`Ještě ${Math.ceil(Hero.drink)} vteřin nemůžeš nic dalšího vypít ani sníst.`, 'bad'); return false; }
    if (u === 'health') Hero.core.rpg_heal(.25 + n * .15); else if (u === 'energy') Hero.core.rpg_drink(3, n * 25, 0); else if (u === 'food') { Hero.core.rpg_heal(n * .1); Hero.core.rpg_drink(3, n * 10, 0); }
    else if (u === 'luck') this.stesti = [Game.time + 300, n]; else if (u === 'sight') this.zrak = [Game.time + 300, n]; else if (u === 'breath') this.dech = Game.time + n * 120; else Hero.core.rpg_drink(['might', 'haste', 'guard'].indexOf(u), n * .06, 180);
    if (hned) Hero.drink = 12; put(p.inv, id, -1); Hero.read(); Sound.play('quest'); UI.message(`${it.name}: ${it.text}`, 'good'); return true;
  },
  zapomen() { this.stesti = [0, 0]; this.zrak = [0, 0]; this.dech = 0; },
  /** Světlo z lektvaru vidění ve tmě. */
  svetlo(eye) { return this.zrak[0] > Game.time ? [eye[0], eye[1] + 1.5, eye[2], 8 + this.zrak[1] * 4, 3.4, 3.1, 2.5] : null; },
  /** Popis vybrané věci vpravo v batohu. */
  popis(id) { const it = ItemDB.by[id], n = Game.player.inv[id] || 0, r = rarity(id); return `<h4 style="color:${r[1]}">${it.name}</h4><small>${r[0]}${this.jeVybava(it) ? `, úroveň ${it.level}` : ''}, máš ${money(n)}</small><p>${it.text}</p><div class="row">${it.cat === 'bag' ? `<button class="main" data-a="vaknasad:${id}">Nasadit</button>` : it.use ? `<button class="main" data-a="vecuzij:${id}">Použít</button>` : ''}</div>`; },
  katalog() {
    const tab = sub.veci ||= 'weapon', dilna = this.vDilne(), mesto = this.vMeste(), l = ItemDB.list.filter(it => tab === 'mam' ? this.ma(it.id) : it.cat === tab);
    const kus = it => { const r = rarity(it.id), n = this.ma(it.id), ok = it.craft && Home.has(it.craft), b = (a, t, dis) => `<button data-a="${a}" ${dis ? 'disabled' : ''}>${t}</button>`; return `<div class="rowi trade">${this.fotka(it) || icon(it.id)}<b>${it.name}<small style="color:${r[1]}">${r[0]}${this.jeVybava(it) ? `, úroveň ${it.level}` : ''}</small><small>${it.text}${n ? ` Máš ${money(n)}.` : ''}</small></b>${it.craft ? needOf(it.craft) : ''}${dilna && it.craft ? `<span class="buy">${b(`vecdelej:${it.id}:1`, 'Vyrobit', !ok)}${b(`vecdelej:${it.id}:10`, '10', !ok)}</span>` : ''}${mesto ? `<span class="buy">${it.cat === 'loot' ? '' : b(`veckup:${it.id}:1`, `Koupit za ${money(this.cena(it.id))} zl.`)}${this.jeVybava(it) ? '' : b(`vecprodej:${it.id}:1`, `Prodat za ${money(Market.quote('sell', it.id, 1))} zl.`, !n)}</span>` : ''}</div>`; };
    return ['panel', `${head('Předměty')}<p class="q">${dilna ? 'Jsi u své dílny, takže tu můžeš vyrábět. Zbraně a zbroj půjdou rovnou do výbavy, ostatní do skladu ostrova.' : mesto ? 'Obchodník ti tu prodá i vykoupí zboží. Zbraně a zbroj prodáš ve Výkupu výbavy.' : 'Vyrábí se v dílně na ostrově, kupuje a prodává se u obchodníků v Obchodním městě.'}</p><div class="sorts">${this.DRUHY.map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-a="sub:veci:${k}">${n}</button>`).join('')}</div><section class="scroll"><div class="rows">${l.map(kus).join('') || '<p class="q">Nic tu není.</p>'}</div></section>`];
  },
};
Veci.init();
Pages.katalog = () => Veci.katalog();
Object.assign(Clicks, {
  vec: k => { UI.vec = k; UI.gear = null; }, vaknasad: k => Veci.nasadit(k), vaksundat: i => Veci.sundat(+i), vykup: n => Veci.vykoupit(+n), vykupvse: () => Veci.vykoupitHorsi(), drazvyb: n => Veci.drazit(+n), vecuzij: k => Veci.pouzit(k), veckup: (k, n) => Veci.koupit(k, +n), vecprodej: (k, n) => Veci.prodat(k, +n), vecdelej: (k, n) => Veci.vyrobit(k, +n),
});
// ze skladu ostrova jde zbraň a zbroj rovnou do výbavy
{ const out = Clicks.out; Clicks.out = k => { if (!ITEMS[k] || !Veci.jeVybava(ITEMS[k])) return out(k); while (Home.data.store[k] > 0 && Veci.prijmi(k)) Home.put(k, -1); }; }
/** Výkup výbavy ve městě: prodej na místě, nebo dražba. */
Shop.vykup = () => { const l = Hero.isOn ? Hero.list() : [], w = l.slice(0, SLOTS), b = l.slice(SLOTS); return `<h5>Výbava v batohu (${b.length} z ${Veci.mist})</h5>${b.length ? '<div class="row"><button data-a="vykupvse">Prodat všechno horší, než nosím</button></div>' : ''}<div class="rows">${b.map((i, n) => { const o = w[i.slot]; return `<div class="rowi vykup">${Ikony.predmet(i)}<b style="color:${GRADES5[i.rarity][1]}">${Hero.itemName(i)}<small>${GEAR_SLOTS[i.slot][0].toLowerCase()}, úroveň ${i.level}${!o ? ', na tom místě nic nenosíš' : i.score > o.score ? ', lepší, než nosíš' : ''}</small></b><span class="buy"><button data-a="vykup:${n}">Prodat za ${money(i.price)} zl.</button><button data-a="drazvyb:${n}">Dražit</button></span></div>`; }).join('') || '<p class="q">Nemáš nic na prodej. Co máš na sobě, musíš nejdřív sundat.</p>'}</div><p class="fine">Výkupčí zaplatí hned. V aukci můžeš dostat víc, ale i méně, a město si vezme poplatek.</p>`; };
