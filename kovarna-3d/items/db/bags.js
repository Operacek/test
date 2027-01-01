'use strict';
// Vaky zvětšují místo na zbraně a zbroj. Sloupec power = kolik míst přidají. Sloupce jsou v ItemDB.COLS (items/items.js).
ItemDB.table('bag', `
vak_0;Plátěný vak;bag;;;0;;;150;;;;8;l_grazer_hide:2,m_11_crush:4
vak_1;Kožená brašna;bag;;;1;1;;500;;;;12;l_crawler_hide:4,m_11_ingot:2
vak_2;Lovecký tlumok;bag;;;2;2;;1500;;;;16;l_worm_hide:6,m_11_ingot:4
vak_3;Vyztužený ranec;bag;;;3;3;;5000;;;;20;l_icegrazer_hide:8,m_11_alloy:3
vak_4;Runová torba;bag;;;4;4;;16000;;;;26;l_dustgrazer_hide:10,m_11_alloy:5
vak_5;Hvězdný vak;bag;;;5;5;;50000;;;;32;l_mossling_hide:12,m_14_alloy:2
`);
