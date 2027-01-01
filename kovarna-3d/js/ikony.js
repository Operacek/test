'use strict';
/**
 * Ikony zbroje: fotky skutečných 3D modelů z atlasů art/ikony. Jeden atlas = jedno zaměření, řádek = set, sloupec = místo.
 * Atlasy vyrábí tools/pec-ikony.js, po každé změně modelů setů je potřeba upéct znovu. Pozice popisuje art/ikony/ikony.json.
 * Dokud se popis nenačte, nebo když chybí, nakreslí se původní jednoduchý znak.
 */
const Ikony = {
  data: null,
  async nacti() { try { const r = await fetch('art/ikony/ikony.json'); if (!r.ok) throw new Error(r.status); this.data = await r.json(); UI.html = null; } catch (e) { console.warn('Ikony zbroje se nenačetly', e.message); } },
  /** Ikona jednoho kusu: kus('mag_14', 'helma'). Hruď a kalhoty mají pro ženu vlastní střih. */
  kus(set, misto, velka = false) {
    const d = this.data, [z, n] = (set || '').split('_'); if (!d?.sety[z] || !(+n < d.radky)) return ''; const s = (Hero.look?.sex === 'z' ? d.mista[misto + '_z'] : undefined) ?? d.mista[misto]; if (s === undefined) return '';
    return `<i class="ik${velka ? ' velka' : ''}" style="background-image:url(art/ikony/${z}${velka ? '' : '-96'}.webp);background-size:${d.sloupce * 100}% ${d.radky * 100}%;background-position:${+(s / (d.sloupce - 1) * 100).toFixed(3)}% ${+(+n / (d.radky - 1) * 100).toFixed(3)}%"></i>`;
  },
  /** Ikona předmětu z výbavy: zbroj ukáže svůj model, zbraně a šperky znak. */
  predmet(i, velka = false) { const k = MISTO_KUS[i.slot]; return k && this.kus(Podoba.set(i), k, velka) || (velka ? '' : glyph(GEAR_SLOTS[i.slot][1])); },
};
Ikony.nacti();
