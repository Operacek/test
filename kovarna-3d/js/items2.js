'use strict';
/**
 * Nový systém předmětů (Perplexity Edit, část 2). Zatím stojí vedle starého `ITEMS` z data.js a nic nepřepisuje.
 * Vše se skládá ze seznamů níže, takže jména, ceny i receptury jsou vždy stejné. Žádná náhoda.
 * Měna: Střípky (volná), hvězdný prach se dál získává jen hraním, Zářivky jsou základ pro budoucí nákupy (platby nejsou zapojené).
 */
const Items2 = (() => {
  const CUR = {
    soft: { key: 'strip', name: 'Střípky', short: 'štp.' },
    dust: { key: 'dust', name: 'Hvězdný prach', short: 'prachu' },
    paid: { key: 'glow', name: 'Zářivky', short: 'zář.', wired: false },
  };
  const RAR = [['Obyčejné', '#c9c2b6'], ['Dobré', '#9fe0b4'], ['Vybrané', '#86cdf2'], ['Vzácné', '#c39bff'], ['Výjimečné', '#ffad42'], ['Pohádkové', '#ff7f9a']];
  const TIERS = ['Učňovský', 'Mechový', 'Měděný', 'Bronzový', 'Železný', 'Ocelový', 'Titanový', 'Křišťálový', 'Stínový', 'Hvězdný', 'Prázdnitový', 'Pohádkový'];
  const agree = (adj, g) => adj.slice(0, -1) + ['ý', 'á', 'é'][g];
  const low = s => s[0].toLowerCase() + s.slice(1);

  const list = [], by = {};
  const add = o => { const it = { level: 1, rar: 0, price: 1, text: '', ...o }; list.push(it); by[it.id] = it; return it; };
  const rarOf = t => Math.min(5, Math.floor(t / 2));
  const levelOf = t => Math.min(99, t * 8 + 1);

  // --- Kořist z tvorů: 14 druhů × 6 částí ---
  const MOBS = [['grazer', 'mechovce'], ['flyer', 'skřelouta'], ['crawler', 'pancéřníka'], ['spitter', 'plivnice'], ['jelly', 'vznášenky'], ['worm', 'vrtavce'], ['riftgrazer', 'stínouna'], ['icegrazer', 'jínka'], ['ashgrazer', 'popeláře'], ['dustgrazer', 'prachouna'], ['guard', 'strážce'], ['mossling', 'houbáče'], ['glimmer', 'svítilky'], ['stoneling', 'kamence']];
  const PARTS = [['hide', 'Kůže', 0, 4], ['fang', 'Kel', 1, 6], ['claw', 'Spár', 1, 6], ['gland', 'Žláza', 2, 12], ['heart', 'Srdce', 3, 30], ['essence', 'Esence', 4, 60]];
  MOBS.forEach(([mk, gen], mi) => PARTS.forEach(([pk, nom, r, price], pi) => add({
    id: `l_${mk}_${pk}`, name: `${nom} ${gen}`, cat: 'loot', rar: Math.min(5, r + (mk === 'guard' ? 1 : 0)), price, level: 1 + mi * 3,
    from: mk, text: `Padá z tvora: ${gen}. Surovina do výroby.`,
  })));

  // --- Suroviny a polotovary: 15 × 3 ---
  const METALS = ['Měď', 'Cín', 'Železo', 'Titan', 'Wolfram', 'Platina', 'Lithium', 'Křemen', 'Síra', 'Prázdnit', 'Dřevo', 'Len', 'Jíl', 'Uhlí', 'Hvězdný kov'];
  const FORMS = [['crush', 'Drť', 2], ['ingot', 'Ingot', 5], ['alloy', 'Slitina', 12]];
  METALS.forEach((m, mi) => FORMS.forEach(([fk, fn, p], fi) => add({
    id: `m_${mi}_${fk}`, name: `${fn}: ${m}`, cat: 'material', rar: Math.min(5, Math.floor(mi / 3) + fi > 5 ? 5 : Math.floor(mi / 3) + fi), price: p * (1 + mi),
    text: 'Zpracovaná surovina z těžby a výroby.',
  })));
  const mat = (mi, fk) => `m_${mi}_${fk}`;
  const MAIN = [10, 11, 0, 0, 2, 2, 3, 7, 9, 14, 9, 14];
  const loot = (t, k, part) => `l_${MOBS[(t + k) % MOBS.length][0]}_${part}`;

  // --- Zbraně: 6 druhů × 12 stupňů (bez dýk) ---
  const WEAP = [['sword', 'meč', 0, 1], ['long', 'dlouhý meč', 0, 1.1], ['great', 'obouruční meč', 0, 1.5], ['hammer', 'kladivo', 2, 1.4], ['bow', 'luk', 0, 1.05], ['staff', 'kouzelnická hůl', 1, 1.2]];
  WEAP.forEach(([k, n, g, mul], wi) => TIERS.forEach((adj, t) => add({
    id: `w_${k}_${t}`, name: `${agree(adj, g)} ${n}`, cat: 'weapon', slot: 'weapon', tier: t, rar: rarOf(t), level: levelOf(t), attack: Math.round(10 * 1.35 ** t * mul),
    price: Math.round(40 * 1.6 ** t * mul), text: `Zbraň stupně ${t + 1}.`,
    craft: { [mat(MAIN[t], 'ingot')]: 2 + t, [loot(t, wi, 'fang')]: 1 + (t >> 2) },
  })));

  // --- Výstroj: přilba, krunýř, zástěra, obuv × 3 povolání × 12 stupňů + štít, plášť, prsten, přívěsek ---
  const ARM = [['helm', 'přilba', 1, .8], ['chest', 'krunýř', 0, 1.3], ['legs', 'zástěra', 1, 1], ['boots', 'obuv', 1, .7]];
  const STYLE = [['heavy', 'bojovníka', 1.3], ['medium', 'stopaře', 1], ['light', 'léčitele', .8]];
  ARM.forEach(([k, n, g, mul], ai) => STYLE.forEach(([sk, gen, sm], si) => TIERS.forEach((adj, t) => add({
    id: `a_${k}_${sk}_${t}`, name: `${agree(adj, g)} ${n} ${gen}`, cat: 'armor', slot: k, style: sk, tier: t, rar: rarOf(t), level: levelOf(t), armor: Math.round(6 * 1.33 ** t * mul * sm),
    price: Math.round(30 * 1.6 ** t * mul), text: `Výstroj stupně ${t + 1}.`,
    craft: { [mat(MAIN[t], 'ingot')]: 2 + t, [loot(t, ai + si, 'hide')]: 2 + (t >> 2) },
  }))));
  [['shield', 'štít', 0], ['cloak', 'plášť', 0], ['ring', 'prsten', 0], ['neck', 'přívěsek', 0]].forEach(([k, n, g], ki) => TIERS.forEach((adj, t) => add({
    id: `a_${k}_${t}`, name: `${agree(adj, g)} ${n}`, cat: 'armor', slot: k, tier: t, rar: rarOf(t), level: levelOf(t), armor: Math.round(4 * 1.3 ** t),
    price: Math.round(50 * 1.6 ** t), text: `Doplněk stupně ${t + 1}.`,
    craft: { [mat(MAIN[t], 'alloy')]: 1 + (t >> 1), [loot(t, ki + 5, 'gland')]: 1 },
  })));

  // --- Spotřební věci ---
  const POT = [['health', 'zdraví'], ['energy', 'energie'], ['might', 'síly'], ['haste', 'rychlosti'], ['guard', 'odolnosti'], ['luck', 'štěstí'], ['sight', 'vidění ve tmě'], ['breath', 'dechu']];
  POT.forEach(([k, n], pi) => ['Malý', 'Střední', 'Velký', 'Vynikající'].forEach((sz, si) => add({
    id: `p_${k}_${si}`, name: `${sz} lektvar ${n}`, cat: 'potion', rar: si + (si === 3 ? 1 : 0), level: 1 + si * 20, price: 8 * 3 ** si, use: k, power: 1 + si,
    text: `Vypij a dostaneš účinek: ${n}.`, craft: { [loot(si * 3, pi, 'gland')]: 1 + si, [mat(10, 'crush')]: 1 },
  })));
  const FOOD = ['Pečený houbáč', 'Medová placka', 'Kaše s bobulemi', 'Uzený skřelout', 'Hvězdný koláč', 'Mechová polévka', 'Křupavý ledovec', 'Karamelové jablko', 'Dušená zelenina', 'Sýrová bochánka', 'Hřejivý čaj', 'Bylinkový nápoj', 'Pohádkový perník', 'Pražené ořechy', 'Rybí guláš', 'Slunečná limonáda', 'Lesní marmeláda', 'Žárová omáčka', 'Krystalový cukr', 'Noční čokoláda', 'Smažený kamenec', 'Vznášející knedlík', 'Palačinka se světlem', 'Hvězdný med'];
  FOOD.forEach((n, i) => add({ id: `f_${i}`, name: n, cat: 'food', rar: Math.min(5, i >> 2), price: 4 + i * 3, use: 'food', power: 1 + (i >> 3), text: 'Krátce zvýší zdraví a energii.', craft: { [loot(i, i, 'hide')]: 1, [mat(11, 'crush')]: 1 } }));

  // --- Bydlení: barvy, podlahy, stěny, nábytek ---
  const COL = ['Bílá', 'Krémová', 'Písková', 'Béžová', 'Žlutá', 'Medová', 'Oranžová', 'Cihlová', 'Červená', 'Růžová', 'Fialová', 'Levandulová', 'Modrá', 'Nebeská', 'Tyrkysová', 'Mátová', 'Zelená', 'Olivová', 'Mechová', 'Hnědá', 'Čokoládová', 'Šedá', 'Břidlicová', 'Černá'];
  COL.forEach((c, i) => { add({ id: `h_floor_${i}`, name: `Barva podlahy: ${c}`, cat: 'house', kind: 'floorColor', rar: i % 3, price: 6 + i, text: 'Přebarví podlahu v domě.', craft: { [mat(12, 'crush')]: 2 } }); add({ id: `h_wall_${i}`, name: `Barva stěn: ${c}`, cat: 'house', kind: 'wallColor', rar: i % 3, price: 6 + i, text: 'Přebarví stěny v domě.', craft: { [mat(12, 'crush')]: 2 } }); });
  const FMAT = ['Prkna', 'Parkety', 'Dlažba', 'Mramor', 'Kámen', 'Cihla', 'Břidlice', 'Sklo', 'Mech', 'Koberec'], TONE = ['světlá', 'tmavá', 'teplá', 'studená', 'vybledlá', 'sytá'];
  FMAT.forEach((m, mi) => TONE.forEach((tn, ti) => add({ id: `h_fm_${mi}_${ti}`, name: `${m} (${tn})`, cat: 'house', kind: 'floorMaterial', rar: Math.min(5, (mi >> 1) + (ti >> 2)), price: 10 + mi * 4 + ti * 2, text: 'Materiál podlahy.', craft: { [mat(mi % 2 ? 7 : 10, 'crush')]: 2, [loot(mi, ti, 'hide')]: 1 } })));
  const FURN = ['Stůl', 'Židle', 'Postel', 'Knihovna', 'Pohovka', 'Koberec', 'Skříň', 'Komoda', 'Lustr', 'Zrcadlo', 'Krb', 'Vana', 'Pracovní stůl', 'Truhla', 'Kredenc', 'Lavice', 'Hodiny', 'Obraz', 'Váza', 'Svícen', 'Závěs', 'Okenice', 'Dveře', 'Schodiště'], FSTY = ['lesní', 'městský', 'hvězdný', 'pohádkový', 'kovářský', 'křišťálový'];
  FURN.forEach((n, fi) => FSTY.forEach((s, si) => add({ id: `h_f_${fi}_${si}`, name: `${n} (${s} styl)`, cat: 'decor', kind: 'decor', rar: Math.min(5, si), price: 20 + fi * 3 + si * 15, text: 'Dekorace. Musí se vyrobit.', craft: { [mat(10, 'ingot')]: 2 + si, [loot(fi, si, 'claw')]: 1 + (si >> 1) } })));

  // --- Mounty a mazlíčci ---
  ['Prase', 'Mechovec', 'Skřelout', 'Pancéřník', 'Jínek', 'Stínoun'].forEach((n, i) => add({ id: `mount_${i}`, name: `Sedlo: ${n}`, cat: 'mount', rar: Math.min(5, i + 1), level: 1 + i * 10, price: 200 * 3 ** i, text: `Povolá tvora, na kterém se dá jezdit: ${n}.`, craft: { [loot(i, i, 'heart')]: 1, [mat(11, 'alloy')]: 2 } }));
  ['Světluška', 'Mechový kulíšek', 'Křišťálový králík', 'Kamenný šneček', 'Hvězdná sova', 'Popelavá liška'].forEach((n, i) => add({ id: `pet_${i}`, name: `Mazlíček: ${n}`, cat: 'pet', rar: Math.min(5, i), price: 80 * 2 ** i, text: 'Chodí s tebou a nic nepotřebuje.', craft: { [loot(i, 2, 'essence')]: 1 } }));

  // --- Ikonky: jednoduché tvary, později se vymění ---
  const G = {
    weapon: 'M4 20l3-3M5 15l4 4M8 16L19 5l1-1-1 5L10 18', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', helm: 'M5 20v-8a7 7 0 0114 0v8h-5v-6h-4v6zM12 5v5', chest: 'M7 4l5 2 5-2 4 4-3 3v9H6v-9L3 8z', legs: 'M7 3h10l1 18h-4l-2-11-2 11H6z', boots: 'M8 3h6v10l5 4v3H6v-5z',
    ring: 'M12 9a6 6 0 100 12 6 6 0 000-12zM9 4h6l2 2-5 4-5-4z', neck: 'M5 3c0 7 3 11 7 11s7-4 7-11M12 14l3 3.500-3 3.500-3-3.500z', cloak: 'M8 3h8l4 17H4z', potion: 'M10 3h4v5l5 9a3 3 0 01-3 4H8a3 3 0 01-3-4l5-9zM7 15h10',
    food: 'M4 14h16a8 8 0 01-16 0zM8 10c0-2 2-2 2-4M14 10c0-2 2-2 2-4', loot: 'M12 3l7 6-3 11H8L5 9z', material: 'M4 16l8-12 8 12-8 4z', house: 'M3 12l9-8 9 8M6 10v10h12V10', decor: 'M5 20V9h14v11M3 9h18M9 9V5h6v4', mount: 'M4 17h16M6 17l1-6 5-3 5 3 1 6M8 20v-3M16 20v-3', pet: 'M12 20c-5-3-7-6-7-9a4 4 0 017-2 4 4 0 017 2c0 3-2 6-7 9z',
  };
  const icon = id => { const it = by[id]; if (!it) return ''; const path = G[it.slot] || G[it.cat] || G.material, col = RAR[it.rar][1];
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#141922"/><path d="${path}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`); };

  /** Pro zkoušení jsou všechny předměty zdarma. Až se to vypne, platí `craft`. */
  const API = {
    CUR, RAR, TIERS, list, by, icon, free: true,
    cost(id) { return this.free ? {} : (by[id]?.craft || {}); },
    price(id) { return this.free ? 0 : (by[id]?.price || 0); },
    /** Vrací seznam chyb: duplicity, cizí odkazy v recepturách, chybné hodnoty. */
    validate() { const bad = [], names = new Set(), ids = new Set(); for (const it of list) { if (ids.has(it.id)) bad.push('duplicitní id ' + it.id); ids.add(it.id); if (names.has(it.name)) bad.push('duplicitní jméno ' + it.name); names.add(it.name); if (!RAR[it.rar]) bad.push('rarita ' + it.id); if (!Number.isFinite(it.price) || it.price < 0) bad.push('cena ' + it.id); for (const k in it.craft || {}) if (!by[k]) bad.push(`receptura ${it.id} chce neznámé ${k}`); else if (!(it.craft[k] > 0)) bad.push('množství ' + it.id); } return bad; },
  };
  return API;
})();
