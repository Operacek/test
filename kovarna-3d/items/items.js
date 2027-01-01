'use strict';
/**
 * Databáze předmětů. Data jsou v souborech items/db/*.js jako tabulky: jeden řádek = jeden předmět, sloupce odděluje středník.
 * Pořadí sloupců je v COLS níže. Prázdné pole znamená výchozí hodnotu. Řádek začínající # je poznámka.
 * Receptura (sloupec craft): id:počet, oddělené čárkou. Nový předmět = nový řádek, nic dalšího se nemění.
 * Měna: Střípky. Hvězdný prach se získává jen hraním. Zářivky jsou jen pojmenování pro budoucí nákupy (platby nejsou zapojené).
 * ItemDB.free = true by dočasně vynulovalo ceny v ItemDB.cost() a price(). Do hry předměty zapojuje items/bridge.js, obchoduje se za zlato.
 */
const ItemDB = (() => {
  const COLS = ['id', 'name', 'slot', 'style', 'kind', 'tier', 'rar', 'level', 'price', 'attack', 'armor', 'use', 'power', 'craft'];
  const NUM = new Set(['tier', 'rar', 'level', 'price', 'attack', 'armor', 'power']);
  const CUR = {
    soft: { key: 'strip', name: 'Střípky', short: 'štp.' },
    dust: { key: 'dust', name: 'Hvězdný prach', short: 'prachu' },
    paid: { key: 'glow', name: 'Zářivky', short: 'zář.', wired: false },
  };
  const RAR = [['Obyčejné', '#c9c2b6'], ['Dobré', '#9fe0b4'], ['Vybrané', '#86cdf2'], ['Vzácné', '#c39bff'], ['Výjimečné', '#ffad42'], ['Pohádkové', '#ff7f9a']];
  const TIERS = ['Učňovský', 'Mechový', 'Měděný', 'Bronzový', 'Železný', 'Ocelový', 'Titanový', 'Křišťálový', 'Stínový', 'Hvězdný', 'Prázdnitový', 'Pohádkový'];
  const TEXT = {
    loot: i => `Padá z tvora: ${i.name.split(' ').slice(1).join(' ')}. Surovina do výroby.`,
    material: () => 'Zpracovaná surovina z těžby a výroby.',
    weapon: i => `Zbraň stupně ${i.tier + 1}.`,
    armor: i => (i.style ? 'Výstroj' : 'Doplněk') + ` stupně ${i.tier + 1}.`,
    potion: i => `Vypij a dostaneš účinek: ${i.name.split(' ').slice(2).join(' ')}.`,
    food: () => 'Krátce zvýší zdraví a energii.',
    house: i => i.kind === 'floorMaterial' ? 'Materiál podlahy.' : i.kind === 'wallColor' ? 'Přebarví stěny v domě.' : 'Přebarví podlahu v domě.',
    decor: () => 'Dekorace. Musí se vyrobit.',
    mount: i => `Povolá tvora, na kterém se dá jezdit: ${i.name.split(': ')[1]}.`,
    pet: () => 'Chodí s tebou a nic nepotřebuje.',
    bag: i => `Nasaď ho v batohu: o ${i.power} míst víc na zbraně a zbroj.`,
  };
  const list = [], by = {};

  /** Načte jednu tabulku (jedna kategorie) z textu. */
  const table = (cat, csv) => {
    for (const line of csv.split('\n')) {
      if (!line.trim() || line[0] === '#') continue;
      const f = line.split(';'), it = { cat, level: 1, rar: 0, price: 1 };
      COLS.forEach((k, n) => {
        const v = f[n];
        if (v === undefined || v === '') return;
        if (k === 'craft') it.craft = Object.fromEntries(v.split(',').map(p => { const [a, b] = p.split(':'); return [a, +b]; }));
        else it[k] = NUM.has(k) ? +v : v;
      });
      it.text = (TEXT[cat] || (() => ''))(it);
      list.push(it); by[it.id] = it;
    }
  };

  // Ikonky: jednoduché tvary, později se vymění.
  const G = {
    weapon: 'M4 20l3-3M5 15l4 4M8 16L19 5l1-1-1 5L10 18', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', helm: 'M5 20v-8a7 7 0 0114 0v8h-5v-6h-4v6zM12 5v5', chest: 'M7 4l5 2 5-2 4 4-3 3v9H6v-9L3 8z', legs: 'M7 3h10l1 18h-4l-2-11-2 11H6z', boots: 'M8 3h6v10l5 4v3H6v-5z',
    ring: 'M12 9a6 6 0 100 12 6 6 0 000-12zM9 4h6l2 2-5 4-5-4z', neck: 'M5 3c0 7 3 11 7 11s7-4 7-11M12 14l3 3.500-3 3.500-3-3.500z', cloak: 'M8 3h8l4 17H4z', potion: 'M10 3h4v5l5 9a3 3 0 01-3 4H8a3 3 0 01-3-4l5-9zM7 15h10',
    bag: 'M5 9h14l1 11H4zM8 9a4 4 0 018 0M9 13h6', food: 'M4 14h16a8 8 0 01-16 0zM8 10c0-2 2-2 2-4M14 10c0-2 2-2 2-4', loot: 'M12 3l7 6-3 11H8L5 9z', material: 'M4 16l8-12 8 12-8 4z', house: 'M3 12l9-8 9 8M6 10v10h12V10', decor: 'M5 20V9h14v11M3 9h18M9 9V5h6v4', mount: 'M4 17h16M6 17l1-6 5-3 5 3 1 6M8 20v-3M16 20v-3', pet: 'M12 20c-5-3-7-6-7-9a4 4 0 017-2 4 4 0 017 2c0 3-2 6-7 9z',
  };
  const icon = id => {
    const it = by[id]; if (!it) return '';
    const path = G[it.slot] || G[it.cat] || G.material, col = RAR[it.rar][1];
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="#141922"/><path d="${path}" fill="none" stroke="${col}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`);
  };

  return {
    CUR, RAR, TIERS, COLS, list, by, table, icon, free: false,
    cost(id) { return this.free ? {} : (by[id]?.craft || {}); },
    price(id) { return this.free ? 0 : (by[id]?.price || 0); },
    /** Vrací seznam chyb: duplicity, cizí odkazy v recepturách, chybné hodnoty. */
    validate() {
      const bad = [], names = new Set(), ids = new Set();
      for (const it of list) {
        if (ids.has(it.id)) bad.push('duplicitní id ' + it.id); ids.add(it.id);
        if (names.has(it.name)) bad.push('duplicitní jméno ' + it.name); names.add(it.name);
        if (!RAR[it.rar]) bad.push('rarita ' + it.id);
        if (!Number.isFinite(it.price) || it.price < 0) bad.push('cena ' + it.id);
        for (const k in it.craft || {}) if (!by[k]) bad.push(`receptura ${it.id} chce neznámé ${k}`); else if (!(it.craft[k] > 0)) bad.push('množství ' + it.id);
      }
      return bad;
    },
  };
})();
