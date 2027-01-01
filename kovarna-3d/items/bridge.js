'use strict';
/**
 * Zapojení databáze předmětů (ItemDB) do hry. Všechno leží ve stejném batohu (Game.player.inv) jako ostatní suroviny.
 * Kořist padá z nepřátel, suroviny a hotové věci se vyrábějí v dílně na ostrově, obchoduje se ve městě.
 * Zbraň nebo zbroj se z batohu přidá do výbavy. Její sílu počítá Rust z úrovně a vzácnosti, sloupce attack a armor jsou jen orientační.
 */
const Veci = {
  /** Kam kus patří ve výbavě. Plášť se nosí přes ramena. */
  SLOT: { weapon: 0, shield: 1, helm: 2, chest: 3, legs: 4, boots: 5, ring: 6, neck: 7, cloak: 8 },
  DRUHY: [['weapon', 'Zbraně'], ['armor', 'Výstroj'], ['potion', 'Lektvary'], ['food', 'Jídlo'], ['house', 'Podlahy a stěny'], ['decor', 'Dekorace'], ['mount', 'Sedla'], ['pet', 'Mazlíčci'], ['material', 'Suroviny'], ['loot', 'Kořist'], ['mam', 'Co mám']],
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
  jeVybava: it => it.cat === 'weapon' || it.cat === 'armor',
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
  ma: id => Market.has(id), vDilne: () => Home.isHere && Home.hasPiece('workshop'), vMeste: () => !!Game.world.p.isTown,
  /** Výbava se nikdy nedá koupit levněji, než za kolik ji vykoupí batoh. */
  cena(id, n = 1) { const it = ItemDB.by[id]; return Math.max(Market.quote('buy', id, n), this.jeVybava(it) ? this.vykup(it) * n : 0); },
  /** Co odnese hrdina z poraženého nepřítele. Silnější nepřítel nosí věci na vyšší stupně výbavy. */
  korist(level, rank) {
    if (!rank && !chance(.34 * (1 + (this.stesti[0] > Game.time ? this.stesti[1] * .2 : 0)))) return; const t = Math.floor((level - 1) / 8) + Math.floor(Math.random() * 9); let r = Math.random() * 100, cast = 'hide'; for (const [c, w] of this.CASTI) { if (r < w) { cast = c; break; } r -= w; }
    Game.give(`l_${this.mobi[t % this.mobi.length]}_${cast}`, 1 + rank);
  },
  koupit(id, n) { const it = ItemDB.by[id]; if (!it || !(n > 0) || !this.vMeste()) return; if (it.cat === 'loot') return UI.message('Kořist se nekupuje, tu musíš ulovit.', 'bad'); if (!Home.pay(this.cena(id, n), 0, 'money')) return; put(Game.player.inv, id, n); Market.shift(id, Market.move(id, n)); Market.count('bought', n); Sound.play('coin'); },
  prodat(id, n) { if (ItemDB.by[id] && this.vMeste()) Market.sell(id, n); },
  vyrobit(id, n) { if (!RECIPE['db_' + id]) return; if (!this.vDilne()) return UI.message('Vyrábí se v dílně na tvém ostrově.', 'bad'); Home.job('db_' + id, n); },
  /** Přesune zbraň nebo zbroj z batohu surovin do výbavy hrdiny, kde jde obléknout a kovat. */
  doVybavy(id) { const it = ItemDB.by[id], p = Game.player; if (!it || !this.jeVybava(it) || !(p.inv[id] > 0) || !Hero.isOn) return false; const [seed, source] = this.cislo(id); if (!Hero.core.rpg_add(this.SLOT[it.slot], it.rar, it.level, seed, source)) { UI.message('Ve výbavě už není místo. Nejdřív něco prodej.', 'bad'); return false; } put(p.inv, id, -1); Hero.read(); UI.gear = 'b' + (Hero.list().length - SLOTS - 1); UI.vec = null; Podoba.sbirej(); Sound.play('equip'); return true; },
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
  popis(id) { const it = ItemDB.by[id], n = Game.player.inv[id] || 0, r = rarity(id); return `<h4 style="color:${r[1]}">${it.name}</h4><small>${r[0]}${this.jeVybava(it) ? `, úroveň ${it.level}` : ''}, máš ${money(n)}</small><p>${it.text}</p><div class="row">${this.jeVybava(it) ? `<button class="main" data-a="vecvyb:${id}">Přidat do výbavy</button>` : it.use ? `<button class="main" data-a="vecuzij:${id}">Použít</button>` : ''}</div>${this.jeVybava(it) ? '<p class="q">Ve výbavě uvidíš přesné vlastnosti a můžeš kus obléknout.</p>' : ''}`; },
  katalog() {
    const tab = sub.veci ||= 'weapon', dilna = this.vDilne(), mesto = this.vMeste(), l = ItemDB.list.filter(it => tab === 'mam' ? this.ma(it.id) : it.cat === tab);
    const kus = it => { const r = rarity(it.id), n = this.ma(it.id), ok = it.craft && Home.has(it.craft), b = (a, t, dis) => `<button data-a="${a}" ${dis ? 'disabled' : ''}>${t}</button>`; return `<div class="rowi trade">${icon(it.id)}<b>${it.name}<small style="color:${r[1]}">${r[0]}${this.jeVybava(it) ? `, úroveň ${it.level}` : ''}</small><small>${it.text}${n ? ` Máš ${money(n)}.` : ''}</small></b>${it.craft ? needOf(it.craft) : ''}${dilna && it.craft ? `<span class="buy">${b(`vecdelej:${it.id}:1`, 'Vyrobit', !ok)}${b(`vecdelej:${it.id}:10`, '10', !ok)}</span>` : ''}${mesto ? `<span class="buy">${it.cat === 'loot' ? '' : b(`veckup:${it.id}:1`, `Koupit za ${money(this.cena(it.id))} zl.`)}${b(`vecprodej:${it.id}:1`, `Prodat za ${money(Market.quote('sell', it.id, 1))} zl.`, !n)}</span>` : ''}</div>`; };
    return ['panel', `${head('Předměty')}<p class="q">${dilna ? 'Jsi u své dílny, takže tu můžeš vyrábět. Hotové věci najdeš ve skladu ostrova.' : mesto ? 'Jsi ve městě, takže tu můžeš kupovat a prodávat.' : 'Vyrábí se v dílně na ostrově, kupuje a prodává se v Obchodním městě.'}</p><div class="sorts">${this.DRUHY.map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-a="sub:veci:${k}">${n}</button>`).join('')}</div><section class="scroll"><div class="rows">${l.map(kus).join('') || '<p class="q">Nic tu není.</p>'}</div></section>`];
  },
};
Veci.init();
Pages.katalog = () => Veci.katalog();
Object.assign(Clicks, {
  vec: k => { UI.vec = k; UI.gear = null; }, vecvyb: k => Veci.doVybavy(k), vecuzij: k => Veci.pouzit(k), veckup: (k, n) => Veci.koupit(k, +n), vecprodej: (k, n) => Veci.prodat(k, +n), vecdelej: (k, n) => Veci.vyrobit(k, +n),
});
// zkušební režim (F2): vzít si cokoli zdarma jde jen tady
Ladeni.zalozky.push(['veci', 'Předměty', () => { const tab = Lad.druh ||= 'weapon'; return `<p class="q">Klikni a předmět máš v batohu (I). Tohle je skutečné a uloží se do hry.</p><div class="row">${Veci.DRUHY.filter(([k]) => k !== 'mam').map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-a="lad:veci:${k}">${n}</button>`).join('')}</div><div class="podoby">${ItemDB.list.filter(it => it.cat === tab).map(it => `<button data-a="lad:vzit:${it.id}">${icon(it.id)}<span>${it.name}<small>máš ${money(Veci.ma(it.id))}</small></span></button>`).join('')}</div>`; }]);
Object.assign(Lad, { veci: k => { Lad.druh = k; }, vzit: k => { if (ItemDB.by[k]) put(Game.player.inv, k, 1); } });
