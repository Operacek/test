'use strict';
/**
 * Vzhled zbroje: co je na hrdinovi vidět, sbírka podob, Zrcadlník ve městě a zkušební režim.
 * Pořadí rozhodování pro každé místo: zkušební režim → podoba ze zrcadla → skutečně nasazený předmět → nic.
 * Pravidla zrcadla: podobu odemkne získaný předmět, platí jen pro dané zaměření, vlastnosti výbavy se nemění, místo jde i schovat.
 */
const KUSY = [['helma', 'Helma', 2, 'helm'], ['ramena', 'Nárameníky', 8, 'shoulder'], ['hrud', 'Hruď', 3, 'chest'], ['naramky', 'Náramky', 11, 'bracer'], ['rukavice', 'Rukavice', 9, 'glove'], ['opasek', 'Opasek', 10, 'belt'], ['kalhoty', 'Kalhoty', 4, 'legs'], ['boty', 'Boty', 5, 'boots']];
const KUS_MISTO = Object.fromEntries(KUSY.map(k => [k[0], k])), MISTO_KUS = Object.fromEntries(KUSY.map(k => [k[2], k[0]])), setId = (k, i) => `${k}_${String(i).padStart(2, '0')}`, setLevel = i => 1 + i * 5;
const NA_POSTAVU = ['vzhled', 'zrcadlo', 'debug'];
const Podoba = {
  /** Který z 20 setů daného zaměření předmět ukazuje: podle úrovně, trochu podle náhody a vzácnosti. */
  kusu: i => clamp(Math.floor((i.level - 1) / 5) + (i.level > 1 ? i.seed % 3 - 1 : 0) + (i.rarity >= 4 ? 1 : 0), 0, 19),
  /** Každý kus zbroje patří k jednomu setu napořád. Zapíše se, když ho hrdina získá, a pozná se podle čísel předmětu. */
  klic: i => [i.slot, i.seed, i.source, i.level].join('.'),
  set(i) { return Home.data.sady[this.klic(i)] || setId(Hero.spec.k, this.kusu(i)); },
  jmenoSetu(set) { const [z, n] = set.split('_'); return SETY[z]?.[+n]?.[0] || ''; },
  jmeno(slot, i) { const k = MISTO_KUS[slot]; return k ? `${KUS_MISTO[k][1]} – ${this.jmenoSetu(this.set(i))}` : null; },
  /** Přidá do výbavy konkrétní kus: pridej('mag_14', 'helma'). Vrací false, když není místo. */
  pridej(set, kus, rar = 2, level = setLevel(+set.split('_')[1]), plus = 0) { const slot = KUS_MISTO[kus]?.[2]; if (!slot || !this.jmenoSetu(set)) return false; const seed = Math.floor(Math.random() * 65535), i = { slot, seed, source: 0, level: Math.min(level, 99) }; if (!Hero.core.rpg_add(slot, rar, i.level, seed, 0, plus)) return false; Home.data.sady[this.klic(i)] = set; this.sbirej(); return true; },
  /** Při změně zaměření se nasazená zbroj přešije na nové. Kusy v batohu zůstanou, jaké byly. */
  presit() { if (!Hero.isOn) return; for (const i of Hero.list().slice(0, SLOTS)) if (i) delete Home.data.sady[this.klic(i)]; this.worn = null; },
  get zrc() { return Hero.look?.zrc?.[Hero.spec.k] || {}; },
  /** Co je teď na hrdinovi vidět: { helma: 'mag_14', … } */
  ted() {
    const o = {}, sp = Hero.spec.k, D = Hero.look?.debug, worn = this.worn ||= Hero.list().slice(0, SLOTS), zk = UI.page === 'zrcadlo' ? { ...this.zrc, ...Zrcadlo.navrh } : this.zrc; if (D?.on) return D.kusy || {}; if (Hero.look?.zbroj === false && UI.page !== 'zrcadlo') return o;
    for (const [k, , slot] of KUSY) { if (k === 'helma' && Hero.look?.helma === false && UI.page !== 'zrcadlo') continue; const i = worn[slot], z = zk[k]; if (!i || z === 'skryt') continue; o[k] = z === undefined ? this.set(i) : setId(sp, z); } return o;
  },
  /** Zbraň a štít jsou vidět, jen když jsou opravdu nasazené. Ve zkušebním oblečení se dají schovat zvlášť. */
  zbrane() { const D = Hero.look?.debug; if (D?.on) return { zbran: !D.bezZbrane, stit: !D.bezStitu }; const w = this.worn ||= Hero.list().slice(0, SLOTS); return { zbran: !!w[0], stit: !!w[1] }; },
  /** Zapíše do sbírky podoby všeho, co hrdina má nebo nosí. */
  sbirej() {
    this.worn = null; if (!Hero.isOn || !Hero.look) return; const sb = Hero.look.sbirka ||= {}, sady = {}; let n = 0;
    for (const i of Hero.list()) { const k = i && MISTO_KUS[i.slot]; if (!k) continue; const j = sady[this.klic(i)] = this.set(i), [z, m] = j.split('_'), s = sb[z] ||= {}, b = 1 << +m; if (!((s[k] || 0) & b)) { s[k] = (s[k] || 0) | b; n++; } } Home.data.sady = sady; return n;
  },
  ma: (k, i, sp = Hero.spec.k) => !!((Hero.look?.sbirka?.[sp]?.[k] || 0) >> i & 1),
  kolik: (sp = Hero.spec.k) => KUSY.reduce((s, [k]) => { let b = Hero.look?.sbirka?.[sp]?.[k] || 0; while (b) { s += b & 1; b >>>= 1; } return s; }, 0),
};
const Zrcadlo = {
  navrh: {}, kus: 'helma',
  /** Cena jedné proměny roste s úrovní hrdiny. Schovat kus nebo vrátit původní podobu je zdarma. */
  cena() { const z = Podoba.zrc, one = 40 + Hero.v.level * 14; return Object.entries(this.navrh).reduce((s, [k, v]) => s + (typeof v === 'number' && v !== z[k] ? one : 0), 0); },
  zmen() { const z = Podoba.zrc; return Object.entries(this.navrh).filter(([k, v]) => v !== z[k]).length; },
};
const vzorek = ([, a, b, c]) => `<i class="vz" style="background:linear-gradient(135deg,${a} 0 38%,${b} 38% 72%,${c} 72%)"></i>`, otoc = () => `<div class="line"><span>Otočení</span><input type="range" min="-3.1" max="3.1" step=".05" value="${Postavy.turn ?? .35}" data-look="turn"></div>`, postoj = () => `<button class="${Postavy.boj ? 'on' : ''}" data-a="bojpostoj">Bojový postoj</button><button data-a="lookzoom">${Postavy.close ? 'Celá postava' : 'Zblízka'}</button>`;

// ---------- Zrcadlník ve městě ----------
Pages.zrcadlo = () => {
  if (!Hero.isOn) return ['dock', '<p class="q">Nejdřív si vyber povolání.</p>']; const sp = Hero.spec.k, z = { ...Podoba.zrc, ...Zrcadlo.navrh }, k = Zrcadlo.kus, [, nm, slot] = KUS_MISTO[k], i = Hero.list()[slot], cena = Zrcadlo.cena(), zmen = Zrcadlo.zmen(), vzh = Hero.look?.obleky?.[sp] || [], ted = z[k];
  return ['dock look zrc', `<header><h2>Zrcadlo podob</h2><button data-a="close">Zavřít</button></header><div class="scroll"><p class="q">Změní jen vzhled, vlastnosti výbavy zůstanou. Podobu odemkneš tím, že předmět jednou získáš. Máš ${Podoba.kolik()} ze 160.</p>
    <div class="misto">${KUSY.map(([q, n, , g]) => `<button class="${q === k ? 'on' : ''} ${z[q] !== undefined ? 'zm' : ''}" data-a="zrckus:${q}" title="${n}">${glyph(g)}<small>${n}</small></button>`).join('')}</div>
    <h5>${nm}</h5><p class="q">${i ? `Nosíš: ${esc(Hero.itemName(i))}` : 'Na tomhle místě nic nenosíš, proměna se ukáže, až si něco oblékneš.'}</p><div class="row"><button class="${ted === undefined ? 'on' : ''}" data-a="zrcset:puvodni">Původní podoba</button><button class="${ted === 'skryt' ? 'on' : ''}" data-a="zrcset:skryt">Schovat kus</button></div>
    <div class="podoby">${SETY[sp].map((s, n) => { const ma = Podoba.ma(k, n); return `<button class="${ted === n ? 'on' : ''} ${ma ? '' : 'zamk'}" data-a="zrcset:${n}" ${ma ? '' : 'disabled'} title="${ma ? '' : `Padá z nepřátel kolem úrovně ${setLevel(n)}`}">${Ikony.kus(setId(sp, n), k) || vzorek(s)}<span>${s[0]}<small>${ma ? `od úrovně ${setLevel(n)}` : `zamčeno, úroveň ${setLevel(n)}`}</small></span></button>`; }).join('')}</div>
    <h5>Uložené obleky</h5><div class="row">${[0, 1, 2, 3, 4].map(n => `<button data-a="zrcoblek:${n}" ${vzh[n] ? '' : 'disabled'}>Oblek ${n + 1}</button>`).join('')}</div><div class="row">${[0, 1, 2, 3, 4].map(n => `<button class="mini" data-a="zrculoz:${n}">Uložit ${n + 1}</button>`).join('')}</div>${otoc()}<div class="row">${postoj()}</div></div>
    <div class="row pata"><button class="main" data-a="zrcplat" ${zmen && Game.player.credits >= cena ? '' : 'disabled'}>${zmen ? `Proměnit za ${money(cena)} zl.` : 'Nic se nemění'}</button><button data-a="zrczpet" ${zmen ? '' : 'disabled'}>Zahodit změny</button></div>`];
};
// ---------- Zkušební režim: každá záložka je jeden řádek, další přibudou sem ----------
const Ladeni = {
  zal: 'obleceni', zam: null, kus: 'set',
  zbran() { const D = Hero.look?.debug; return D?.on && Hrdina.ZBRANE[D.zbran] ? D.zbran : null; },
  get d() { const l = Hero.look ||= { ...LOOK0 }; return l.debug ||= { on: false, kusy: {} }; },
  zalozky: [
    ['obleceni', 'Oblečení', () => {
      const D = Ladeni.d, zam = Ladeni.zam ||= Hero.spec.k, k = Ladeni.kus, ted = k === 'set' ? null : D.kusy[k], cely = n => KUSY.every(([q]) => D.kusy[q] === setId(zam, n));
      return `<div class="row"><button class="${D.on ? 'on' : ''}" data-a="lad:on">${D.on ? 'Zkušební oblečení je zapnuté' : 'Zapnout zkušební oblečení'}</button></div><p class="q">Oblékneš cokoli bez ohledu na batoh, úroveň i zaměření. Skutečná výbava se nemění.</p><h5>Zaměření setů</h5><div class="row">${SPECS.map(s => `<button class="${zam === s.k ? 'on' : ''}" data-a="lad:zam:${s.k}">${s.name}</button>`).join('')}</div>
      <h5>Co měnit</h5><div class="row"><button class="${k === 'set' ? 'on' : ''}" data-a="lad:kus:set">Celý set</button>${KUSY.map(([q, n]) => `<button class="${k === q ? 'on' : ''}" data-a="lad:kus:${q}">${n}</button>`).join('')}</div><div class="podoby">${SETY[zam].map((s, n) => `<button class="${k === 'set' ? cely(n) ? 'on' : '' : ted === setId(zam, n) ? 'on' : ''}" data-a="lad:dej:${n}">${Ikony.kus(setId(zam, n), k === 'set' ? 'hrud' : k) || vzorek(s)}<span>${s[0]}<small>${n + 1}. set, úroveň ${setLevel(n)}</small></span></button>`).join('')}</div>
      <h5>Na sobě</h5><div class="nasobe">${KUSY.map(([q, n]) => { const j = D.kusy[q], [a, b] = j ? j.split('_') : []; return `<div><span>${n}</span><b>${j ? `${SETY[a][+b][0]} <small>(${specOf(a).name})</small>` : 'nic'}</b>${j ? `<button class="mini" data-a="lad:dolu:${q}">Sundat</button>` : ''}</div>`; }).join('')}</div><div class="row"><button data-a="lad:nahoda">Náhodná směs</button><button data-a="lad:vse">Sundat všechno</button></div>`;
    }],
    ['hrdina', 'Hrdina', () => `<p class="q">Tyhle změny jsou skutečné a uloží se do hry.</p><div class="row"><button data-a="lad:zlato">+ 10 000 zlata</button><button data-a="lad:uroven">+ 10 úrovní</button><button data-a="lad:odemkni">Odemknout všechny podoby v zrcadle</button></div><h5>Vyzkoušet jinou postavu</h5><div class="row"><button data-a="look:sex:m">Muž</button><button data-a="look:sex:z">Žena</button></div><div class="row"><button data-a="lad:zrcadlo">Otevřít Zrcadlo podob</button></div>`],
  ],
};
Pages.debug = () => { if (!Hero.isOn) return ['dock', '<p class="q">Nejdřív si vyber povolání.</p>']; return ['dock look zrc', `<header><h2>Zkušební režim</h2><button data-a="close">Zavřít (F2)</button></header><div class="row zal">${Ladeni.zalozky.map(([k, n]) => `<button class="${Ladeni.zal === k ? 'on' : ''}" data-a="lad:zal:${k}">${n}</button>`).join('')}</div><div class="scroll">${Ladeni.zalozky.find(z => z[0] === Ladeni.zal)[2]()}${otoc()}<div class="row">${postoj()}</div></div>`]; };
const Lad = {
  on: () => { const D = Ladeni.d; D.on = !D.on; if (D.on && !Object.keys(D.kusy).length) { D.on = false; D.kusy = { ...Podoba.ted() }; D.on = true; } }, zal: k => { Ladeni.zal = k; }, zam: k => { Ladeni.zam = k; }, kus: k => { Ladeni.kus = k; },
  dej: n => { const D = Ladeni.d; if (!D.on) Lad.on(); const j = setId(Ladeni.zam, +n); if (Ladeni.kus === 'set') for (const [q] of KUSY) D.kusy[q] = j; else D.kusy[Ladeni.kus] = j; }, dolu: k => { delete Ladeni.d.kusy[k]; }, vse: () => { Ladeni.d.on = true; Ladeni.d.kusy = {}; },
  nahoda: () => { const D = Ladeni.d; D.on = true; const k = Object.keys(SETY); D.kusy = Object.fromEntries(KUSY.map(([q]) => [q, setId(pick(k), Math.floor(Math.random() * 20))])); },
  zlato: () => Game.earn(10000), uroven: () => { const to = Math.min(99, Hero.v.level + 10); for (let i = 0; i < 400 && Hero.v.level < to; i++) { Hero.core.rpg_learn(Hero.v.need - Hero.v.xp + 1); Hero.read(); } }, odemkni: () => { const s = (Hero.look.sbirka ||= {})[Hero.spec.k] ||= {}; for (const [q] of KUSY) s[q] = 0xFFFFF; UI.message('Všechny podoby jsou odemčené.', 'good'); }, zrcadlo: () => { Zrcadlo.navrh = {}; UI.page = null; UI.open('zrcadlo'); },
};
Object.assign(Clicks, {
  lad: (f, a) => Lad[f]?.(a), debug: () => { UI.page = null; UI.open('debug'); }, zrckus: k => { Zrcadlo.kus = k; }, zrcset: v => { Zrcadlo.navrh[Zrcadlo.kus] = v === 'puvodni' ? undefined : v === 'skryt' ? v : +v; if (v !== 'puvodni' && v !== 'skryt' && !Podoba.ma(Zrcadlo.kus, +v)) delete Zrcadlo.navrh[Zrcadlo.kus]; }, zrczpet: () => { Zrcadlo.navrh = {}; },
  zrcplat: () => { const c = Zrcadlo.cena(), p = Game.player; if (p.credits < c) return UI.message('Nemáš dost zlata.', 'bad'); p.credits -= c; const a = (Hero.look.zrc ||= {})[Hero.spec.k] ||= {}; for (const [k, v] of Object.entries(Zrcadlo.navrh)) if (v === undefined) delete a[k]; else a[k] = v; Zrcadlo.navrh = {}; Game.made.zrcadlo = (Game.made.zrcadlo || 0) + 1; Sound.play('quest'); UI.message('Zrcadlo se zavlnilo. Nová podoba je tvoje.', 'good'); Save.now(); },
  zrculoz: n => { const o = (Hero.look.obleky ||= {})[Hero.spec.k] ||= []; o[n] = Object.fromEntries(Object.entries({ ...Podoba.zrc, ...Zrcadlo.navrh }).filter(([, v]) => v !== undefined)); UI.message(`Oblek ${+n + 1} je uložený.`, 'good'); }, zrcoblek: n => { const o = Hero.look.obleky?.[Hero.spec.k]?.[n]; if (o) Zrcadlo.navrh = Object.fromEntries(KUSY.map(([k]) => [k, o[k]])); },
});
addEventListener('keydown', e => { if (e.code !== 'F2' || !Game.isRunning || !Hero.isOn || e.repeat) return; e.preventDefault(); if (UI.page === 'debug') UI.close(); else if (!UI.page || NA_POSTAVU.includes(UI.page)) { UI.page = null; UI.open('debug'); } });
