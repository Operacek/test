'use strict';
/**
 * Napojení databáze předmětů do hry.
 * data.js se nevypíná: jsou v něm planety, stroje, recepty a tvorové. Bez něj se hra nespustí.
 * Nové předměty jsou v nabídce (Esc) pod tlačítkem Nové předměty. Vzít je zdarma a uloží je do Game.player.dbInv.
 */
(function () {
  if (typeof ItemDB === 'undefined' || typeof Pages === 'undefined' || typeof Clicks === 'undefined') return;
  const labels = { loot: 'Kořist', material: 'Suroviny', weapon: 'Zbraně', armor: 'Výstroj', potion: 'Lektvary', food: 'Jídlo', house: 'Bydlení', decor: 'Dekorace', mount: 'Mounty', pet: 'Mazlíčci' };
  Pages.katalog = function () {
    const cats = {};
    for (const it of ItemDB.list) (cats[it.cat] = cats[it.cat] || []).push(it);
    const tab = (typeof sub === 'object' && sub.db) || 'weapon';
    const rows = cats[tab] || [];
    const bag = (Game.player && Game.player.dbInv) || {};
    return ['panel', `<header><h2>Nové předměty</h2><button data-a="close">Zavřít</button></header><p class="q">Z databáze ItemDB, ${ItemDB.list.length} kusů. Zkoušení je zdarma. Staré věci ze hry pořád běží.</p><div class="sorts">${Object.keys(cats).map(k => `<button class="${tab === k ? 'on' : ''}" data-a="dbtab:${k}">${labels[k] || k} (${cats[k].length})</button>`).join('')}</div><div class="scroll">${rows.map(it => `<div class="rowi"><img src="${ItemDB.icon(it.id)}" width="28" height="28" alt=""><b>${esc(it.name)}</b><small>${ItemDB.RAR[it.rar][0]}${bag[it.id] ? ', máš ' + bag[it.id] : ''}</small><span class="buy"><button data-a="dbtake:${it.id}">Vzít</button></span></div>`).join('') || '<p class="q">Nic.</p>'}</div>`];
  };
  Clicks.dbtab = k => { if (typeof sub === 'object') sub.db = k; if (UI) UI.html = null; };
  Clicks.dbtake = id => {
    const it = ItemDB.by[id]; if (!it || !Game.player) return;
    const bag = Game.player.dbInv || (Game.player.dbInv = {});
    bag[id] = (bag[id] || 0) + 1;
    if (UI) { UI.html = null; UI.message(it.name + ' je v novém batohu.', 'good'); }
  };
  const old = Pages.menu;
  if (old) Pages.menu = function () {
    const r = old();
    if (typeof r[1] === 'string' && r[1].indexOf('data-a="top:katalog"') < 0) r[1] = r[1].replace('</h2>', '</h2><button data-a="top:katalog">Nové předměty</button>');
    return r;
  };
})();
