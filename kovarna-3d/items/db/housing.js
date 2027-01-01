'use strict';
// Bydlení: barvy, podlahy, dekorace. Sloupce jsou v ItemDB.COLS (items/items.js). Jeden řádek = jeden předmět.
ItemDB.table('house', `
h_floor_0;Barva podlahy: Bílá;;;floorColor;;;;6;;;;;m_12_crush:2
h_wall_0;Barva stěn: Bílá;;;wallColor;;;;6;;;;;m_12_crush:2
h_floor_1;Barva podlahy: Krémová;;;floorColor;;1;;7;;;;;m_12_crush:2
h_wall_1;Barva stěn: Krémová;;;wallColor;;1;;7;;;;;m_12_crush:2
h_floor_2;Barva podlahy: Písková;;;floorColor;;2;;8;;;;;m_12_crush:2
h_wall_2;Barva stěn: Písková;;;wallColor;;2;;8;;;;;m_12_crush:2
h_floor_3;Barva podlahy: Béžová;;;floorColor;;;;9;;;;;m_12_crush:2
h_wall_3;Barva stěn: Béžová;;;wallColor;;;;9;;;;;m_12_crush:2
h_floor_4;Barva podlahy: Žlutá;;;floorColor;;1;;10;;;;;m_12_crush:2
h_wall_4;Barva stěn: Žlutá;;;wallColor;;1;;10;;;;;m_12_crush:2
h_floor_5;Barva podlahy: Medová;;;floorColor;;2;;11;;;;;m_12_crush:2
h_wall_5;Barva stěn: Medová;;;wallColor;;2;;11;;;;;m_12_crush:2
h_floor_6;Barva podlahy: Oranžová;;;floorColor;;;;12;;;;;m_12_crush:2
h_wall_6;Barva stěn: Oranžová;;;wallColor;;;;12;;;;;m_12_crush:2
h_floor_7;Barva podlahy: Cihlová;;;floorColor;;1;;13;;;;;m_12_crush:2
h_wall_7;Barva stěn: Cihlová;;;wallColor;;1;;13;;;;;m_12_crush:2
h_floor_8;Barva podlahy: Červená;;;floorColor;;2;;14;;;;;m_12_crush:2
h_wall_8;Barva stěn: Červená;;;wallColor;;2;;14;;;;;m_12_crush:2
h_floor_9;Barva podlahy: Růžová;;;floorColor;;;;15;;;;;m_12_crush:2
h_wall_9;Barva stěn: Růžová;;;wallColor;;;;15;;;;;m_12_crush:2
h_floor_10;Barva podlahy: Fialová;;;floorColor;;1;;16;;;;;m_12_crush:2
h_wall_10;Barva stěn: Fialová;;;wallColor;;1;;16;;;;;m_12_crush:2
h_floor_11;Barva podlahy: Levandulová;;;floorColor;;2;;17;;;;;m_12_crush:2
h_wall_11;Barva stěn: Levandulová;;;wallColor;;2;;17;;;;;m_12_crush:2
h_floor_12;Barva podlahy: Modrá;;;floorColor;;;;18;;;;;m_12_crush:2
h_wall_12;Barva stěn: Modrá;;;wallColor;;;;18;;;;;m_12_crush:2
h_floor_13;Barva podlahy: Nebeská;;;floorColor;;1;;19;;;;;m_12_crush:2
h_wall_13;Barva stěn: Nebeská;;;wallColor;;1;;19;;;;;m_12_crush:2
h_floor_14;Barva podlahy: Tyrkysová;;;floorColor;;2;;20;;;;;m_12_crush:2
h_wall_14;Barva stěn: Tyrkysová;;;wallColor;;2;;20;;;;;m_12_crush:2
h_floor_15;Barva podlahy: Mátová;;;floorColor;;;;21;;;;;m_12_crush:2
h_wall_15;Barva stěn: Mátová;;;wallColor;;;;21;;;;;m_12_crush:2
h_floor_16;Barva podlahy: Zelená;;;floorColor;;1;;22;;;;;m_12_crush:2
h_wall_16;Barva stěn: Zelená;;;wallColor;;1;;22;;;;;m_12_crush:2
h_floor_17;Barva podlahy: Olivová;;;floorColor;;2;;23;;;;;m_12_crush:2
h_wall_17;Barva stěn: Olivová;;;wallColor;;2;;23;;;;;m_12_crush:2
h_floor_18;Barva podlahy: Mechová;;;floorColor;;;;24;;;;;m_12_crush:2
h_wall_18;Barva stěn: Mechová;;;wallColor;;;;24;;;;;m_12_crush:2
h_floor_19;Barva podlahy: Hnědá;;;floorColor;;1;;25;;;;;m_12_crush:2
h_wall_19;Barva stěn: Hnědá;;;wallColor;;1;;25;;;;;m_12_crush:2
h_floor_20;Barva podlahy: Čokoládová;;;floorColor;;2;;26;;;;;m_12_crush:2
h_wall_20;Barva stěn: Čokoládová;;;wallColor;;2;;26;;;;;m_12_crush:2
h_floor_21;Barva podlahy: Šedá;;;floorColor;;;;27;;;;;m_12_crush:2
h_wall_21;Barva stěn: Šedá;;;wallColor;;;;27;;;;;m_12_crush:2
h_floor_22;Barva podlahy: Břidlicová;;;floorColor;;1;;28;;;;;m_12_crush:2
h_wall_22;Barva stěn: Břidlicová;;;wallColor;;1;;28;;;;;m_12_crush:2
h_floor_23;Barva podlahy: Černá;;;floorColor;;2;;29;;;;;m_12_crush:2
h_wall_23;Barva stěn: Černá;;;wallColor;;2;;29;;;;;m_12_crush:2
h_fm_0_0;Prkna (světlá);;;floorMaterial;;;;10;;;;;m_10_crush:2,l_grazer_hide:1
h_fm_0_1;Prkna (tmavá);;;floorMaterial;;;;12;;;;;m_10_crush:2,l_flyer_hide:1
h_fm_0_2;Prkna (teplá);;;floorMaterial;;;;14;;;;;m_10_crush:2,l_crawler_hide:1
h_fm_0_3;Prkna (studená);;;floorMaterial;;;;16;;;;;m_10_crush:2,l_spitter_hide:1
h_fm_0_4;Prkna (vybledlá);;;floorMaterial;;1;;18;;;;;m_10_crush:2,l_jelly_hide:1
h_fm_0_5;Prkna (sytá);;;floorMaterial;;1;;20;;;;;m_10_crush:2,l_worm_hide:1
h_fm_1_0;Parkety (světlá);;;floorMaterial;;;;14;;;;;m_7_crush:2,l_flyer_hide:1
h_fm_1_1;Parkety (tmavá);;;floorMaterial;;;;16;;;;;m_7_crush:2,l_crawler_hide:1
h_fm_1_2;Parkety (teplá);;;floorMaterial;;;;18;;;;;m_7_crush:2,l_spitter_hide:1
h_fm_1_3;Parkety (studená);;;floorMaterial;;;;20;;;;;m_7_crush:2,l_jelly_hide:1
h_fm_1_4;Parkety (vybledlá);;;floorMaterial;;1;;22;;;;;m_7_crush:2,l_worm_hide:1
h_fm_1_5;Parkety (sytá);;;floorMaterial;;1;;24;;;;;m_7_crush:2,l_riftgrazer_hide:1
h_fm_2_0;Dlažba (světlá);;;floorMaterial;;1;;18;;;;;m_10_crush:2,l_crawler_hide:1
h_fm_2_1;Dlažba (tmavá);;;floorMaterial;;1;;20;;;;;m_10_crush:2,l_spitter_hide:1
h_fm_2_2;Dlažba (teplá);;;floorMaterial;;1;;22;;;;;m_10_crush:2,l_jelly_hide:1
h_fm_2_3;Dlažba (studená);;;floorMaterial;;1;;24;;;;;m_10_crush:2,l_worm_hide:1
h_fm_2_4;Dlažba (vybledlá);;;floorMaterial;;2;;26;;;;;m_10_crush:2,l_riftgrazer_hide:1
h_fm_2_5;Dlažba (sytá);;;floorMaterial;;2;;28;;;;;m_10_crush:2,l_icegrazer_hide:1
h_fm_3_0;Mramor (světlá);;;floorMaterial;;1;;22;;;;;m_7_crush:2,l_spitter_hide:1
h_fm_3_1;Mramor (tmavá);;;floorMaterial;;1;;24;;;;;m_7_crush:2,l_jelly_hide:1
h_fm_3_2;Mramor (teplá);;;floorMaterial;;1;;26;;;;;m_7_crush:2,l_worm_hide:1
h_fm_3_3;Mramor (studená);;;floorMaterial;;1;;28;;;;;m_7_crush:2,l_riftgrazer_hide:1
h_fm_3_4;Mramor (vybledlá);;;floorMaterial;;2;;30;;;;;m_7_crush:2,l_icegrazer_hide:1
h_fm_3_5;Mramor (sytá);;;floorMaterial;;2;;32;;;;;m_7_crush:2,l_ashgrazer_hide:1
h_fm_4_0;Kámen (světlá);;;floorMaterial;;2;;26;;;;;m_10_crush:2,l_jelly_hide:1
h_fm_4_1;Kámen (tmavá);;;floorMaterial;;2;;28;;;;;m_10_crush:2,l_worm_hide:1
h_fm_4_2;Kámen (teplá);;;floorMaterial;;2;;30;;;;;m_10_crush:2,l_riftgrazer_hide:1
h_fm_4_3;Kámen (studená);;;floorMaterial;;2;;32;;;;;m_10_crush:2,l_icegrazer_hide:1
h_fm_4_4;Kámen (vybledlá);;;floorMaterial;;3;;34;;;;;m_10_crush:2,l_ashgrazer_hide:1
h_fm_4_5;Kámen (sytá);;;floorMaterial;;3;;36;;;;;m_10_crush:2,l_dustgrazer_hide:1
h_fm_5_0;Cihla (světlá);;;floorMaterial;;2;;30;;;;;m_7_crush:2,l_worm_hide:1
h_fm_5_1;Cihla (tmavá);;;floorMaterial;;2;;32;;;;;m_7_crush:2,l_riftgrazer_hide:1
h_fm_5_2;Cihla (teplá);;;floorMaterial;;2;;34;;;;;m_7_crush:2,l_icegrazer_hide:1
h_fm_5_3;Cihla (studená);;;floorMaterial;;2;;36;;;;;m_7_crush:2,l_ashgrazer_hide:1
h_fm_5_4;Cihla (vybledlá);;;floorMaterial;;3;;38;;;;;m_7_crush:2,l_dustgrazer_hide:1
h_fm_5_5;Cihla (sytá);;;floorMaterial;;3;;40;;;;;m_7_crush:2,l_guard_hide:1
h_fm_6_0;Břidlice (světlá);;;floorMaterial;;3;;34;;;;;m_10_crush:2,l_riftgrazer_hide:1
h_fm_6_1;Břidlice (tmavá);;;floorMaterial;;3;;36;;;;;m_10_crush:2,l_icegrazer_hide:1
h_fm_6_2;Břidlice (teplá);;;floorMaterial;;3;;38;;;;;m_10_crush:2,l_ashgrazer_hide:1
h_fm_6_3;Břidlice (studená);;;floorMaterial;;3;;40;;;;;m_10_crush:2,l_dustgrazer_hide:1
h_fm_6_4;Břidlice (vybledlá);;;floorMaterial;;4;;42;;;;;m_10_crush:2,l_guard_hide:1
h_fm_6_5;Břidlice (sytá);;;floorMaterial;;4;;44;;;;;m_10_crush:2,l_mossling_hide:1
h_fm_7_0;Sklo (světlá);;;floorMaterial;;3;;38;;;;;m_7_crush:2,l_icegrazer_hide:1
h_fm_7_1;Sklo (tmavá);;;floorMaterial;;3;;40;;;;;m_7_crush:2,l_ashgrazer_hide:1
h_fm_7_2;Sklo (teplá);;;floorMaterial;;3;;42;;;;;m_7_crush:2,l_dustgrazer_hide:1
h_fm_7_3;Sklo (studená);;;floorMaterial;;3;;44;;;;;m_7_crush:2,l_guard_hide:1
h_fm_7_4;Sklo (vybledlá);;;floorMaterial;;4;;46;;;;;m_7_crush:2,l_mossling_hide:1
h_fm_7_5;Sklo (sytá);;;floorMaterial;;4;;48;;;;;m_7_crush:2,l_glimmer_hide:1
h_fm_8_0;Mech (světlá);;;floorMaterial;;4;;42;;;;;m_10_crush:2,l_ashgrazer_hide:1
h_fm_8_1;Mech (tmavá);;;floorMaterial;;4;;44;;;;;m_10_crush:2,l_dustgrazer_hide:1
h_fm_8_2;Mech (teplá);;;floorMaterial;;4;;46;;;;;m_10_crush:2,l_guard_hide:1
h_fm_8_3;Mech (studená);;;floorMaterial;;4;;48;;;;;m_10_crush:2,l_mossling_hide:1
h_fm_8_4;Mech (vybledlá);;;floorMaterial;;5;;50;;;;;m_10_crush:2,l_glimmer_hide:1
h_fm_8_5;Mech (sytá);;;floorMaterial;;5;;52;;;;;m_10_crush:2,l_stoneling_hide:1
h_fm_9_0;Koberec (světlá);;;floorMaterial;;4;;46;;;;;m_7_crush:2,l_dustgrazer_hide:1
h_fm_9_1;Koberec (tmavá);;;floorMaterial;;4;;48;;;;;m_7_crush:2,l_guard_hide:1
h_fm_9_2;Koberec (teplá);;;floorMaterial;;4;;50;;;;;m_7_crush:2,l_mossling_hide:1
h_fm_9_3;Koberec (studená);;;floorMaterial;;4;;52;;;;;m_7_crush:2,l_glimmer_hide:1
h_fm_9_4;Koberec (vybledlá);;;floorMaterial;;5;;54;;;;;m_7_crush:2,l_stoneling_hide:1
h_fm_9_5;Koberec (sytá);;;floorMaterial;;5;;56;;;;;m_7_crush:2,l_grazer_hide:1
`);
ItemDB.table('decor', `
h_f_0_0;Stůl (lesní styl);;;decor;;;;20;;;;;m_10_ingot:2,l_grazer_claw:1
h_f_0_1;Stůl (městský styl);;;decor;;1;;35;;;;;m_10_ingot:3,l_flyer_claw:1
h_f_0_2;Stůl (hvězdný styl);;;decor;;2;;50;;;;;m_10_ingot:4,l_crawler_claw:2
h_f_0_3;Stůl (pohádkový styl);;;decor;;3;;65;;;;;m_10_ingot:5,l_spitter_claw:2
h_f_0_4;Stůl (kovářský styl);;;decor;;4;;80;;;;;m_10_ingot:6,l_jelly_claw:3
h_f_0_5;Stůl (křišťálový styl);;;decor;;5;;95;;;;;m_10_ingot:7,l_worm_claw:3
h_f_1_0;Židle (lesní styl);;;decor;;;;23;;;;;m_10_ingot:2,l_flyer_claw:1
h_f_1_1;Židle (městský styl);;;decor;;1;;38;;;;;m_10_ingot:3,l_crawler_claw:1
h_f_1_2;Židle (hvězdný styl);;;decor;;2;;53;;;;;m_10_ingot:4,l_spitter_claw:2
h_f_1_3;Židle (pohádkový styl);;;decor;;3;;68;;;;;m_10_ingot:5,l_jelly_claw:2
h_f_1_4;Židle (kovářský styl);;;decor;;4;;83;;;;;m_10_ingot:6,l_worm_claw:3
h_f_1_5;Židle (křišťálový styl);;;decor;;5;;98;;;;;m_10_ingot:7,l_riftgrazer_claw:3
h_f_2_0;Postel (lesní styl);;;decor;;;;26;;;;;m_10_ingot:2,l_crawler_claw:1
h_f_2_1;Postel (městský styl);;;decor;;1;;41;;;;;m_10_ingot:3,l_spitter_claw:1
h_f_2_2;Postel (hvězdný styl);;;decor;;2;;56;;;;;m_10_ingot:4,l_jelly_claw:2
h_f_2_3;Postel (pohádkový styl);;;decor;;3;;71;;;;;m_10_ingot:5,l_worm_claw:2
h_f_2_4;Postel (kovářský styl);;;decor;;4;;86;;;;;m_10_ingot:6,l_riftgrazer_claw:3
h_f_2_5;Postel (křišťálový styl);;;decor;;5;;101;;;;;m_10_ingot:7,l_icegrazer_claw:3
h_f_3_0;Knihovna (lesní styl);;;decor;;;;29;;;;;m_10_ingot:2,l_spitter_claw:1
h_f_3_1;Knihovna (městský styl);;;decor;;1;;44;;;;;m_10_ingot:3,l_jelly_claw:1
h_f_3_2;Knihovna (hvězdný styl);;;decor;;2;;59;;;;;m_10_ingot:4,l_worm_claw:2
h_f_3_3;Knihovna (pohádkový styl);;;decor;;3;;74;;;;;m_10_ingot:5,l_riftgrazer_claw:2
h_f_3_4;Knihovna (kovářský styl);;;decor;;4;;89;;;;;m_10_ingot:6,l_icegrazer_claw:3
h_f_3_5;Knihovna (křišťálový styl);;;decor;;5;;104;;;;;m_10_ingot:7,l_ashgrazer_claw:3
h_f_4_0;Pohovka (lesní styl);;;decor;;;;32;;;;;m_10_ingot:2,l_jelly_claw:1
h_f_4_1;Pohovka (městský styl);;;decor;;1;;47;;;;;m_10_ingot:3,l_worm_claw:1
h_f_4_2;Pohovka (hvězdný styl);;;decor;;2;;62;;;;;m_10_ingot:4,l_riftgrazer_claw:2
h_f_4_3;Pohovka (pohádkový styl);;;decor;;3;;77;;;;;m_10_ingot:5,l_icegrazer_claw:2
h_f_4_4;Pohovka (kovářský styl);;;decor;;4;;92;;;;;m_10_ingot:6,l_ashgrazer_claw:3
h_f_4_5;Pohovka (křišťálový styl);;;decor;;5;;107;;;;;m_10_ingot:7,l_dustgrazer_claw:3
h_f_5_0;Koberec (lesní styl);;;decor;;;;35;;;;;m_10_ingot:2,l_worm_claw:1
h_f_5_1;Koberec (městský styl);;;decor;;1;;50;;;;;m_10_ingot:3,l_riftgrazer_claw:1
h_f_5_2;Koberec (hvězdný styl);;;decor;;2;;65;;;;;m_10_ingot:4,l_icegrazer_claw:2
h_f_5_3;Koberec (pohádkový styl);;;decor;;3;;80;;;;;m_10_ingot:5,l_ashgrazer_claw:2
h_f_5_4;Koberec (kovářský styl);;;decor;;4;;95;;;;;m_10_ingot:6,l_dustgrazer_claw:3
h_f_5_5;Koberec (křišťálový styl);;;decor;;5;;110;;;;;m_10_ingot:7,l_guard_claw:3
h_f_6_0;Skříň (lesní styl);;;decor;;;;38;;;;;m_10_ingot:2,l_riftgrazer_claw:1
h_f_6_1;Skříň (městský styl);;;decor;;1;;53;;;;;m_10_ingot:3,l_icegrazer_claw:1
h_f_6_2;Skříň (hvězdný styl);;;decor;;2;;68;;;;;m_10_ingot:4,l_ashgrazer_claw:2
h_f_6_3;Skříň (pohádkový styl);;;decor;;3;;83;;;;;m_10_ingot:5,l_dustgrazer_claw:2
h_f_6_4;Skříň (kovářský styl);;;decor;;4;;98;;;;;m_10_ingot:6,l_guard_claw:3
h_f_6_5;Skříň (křišťálový styl);;;decor;;5;;113;;;;;m_10_ingot:7,l_mossling_claw:3
h_f_7_0;Komoda (lesní styl);;;decor;;;;41;;;;;m_10_ingot:2,l_icegrazer_claw:1
h_f_7_1;Komoda (městský styl);;;decor;;1;;56;;;;;m_10_ingot:3,l_ashgrazer_claw:1
h_f_7_2;Komoda (hvězdný styl);;;decor;;2;;71;;;;;m_10_ingot:4,l_dustgrazer_claw:2
h_f_7_3;Komoda (pohádkový styl);;;decor;;3;;86;;;;;m_10_ingot:5,l_guard_claw:2
h_f_7_4;Komoda (kovářský styl);;;decor;;4;;101;;;;;m_10_ingot:6,l_mossling_claw:3
h_f_7_5;Komoda (křišťálový styl);;;decor;;5;;116;;;;;m_10_ingot:7,l_glimmer_claw:3
h_f_8_0;Lustr (lesní styl);;;decor;;;;44;;;;;m_10_ingot:2,l_ashgrazer_claw:1
h_f_8_1;Lustr (městský styl);;;decor;;1;;59;;;;;m_10_ingot:3,l_dustgrazer_claw:1
h_f_8_2;Lustr (hvězdný styl);;;decor;;2;;74;;;;;m_10_ingot:4,l_guard_claw:2
h_f_8_3;Lustr (pohádkový styl);;;decor;;3;;89;;;;;m_10_ingot:5,l_mossling_claw:2
h_f_8_4;Lustr (kovářský styl);;;decor;;4;;104;;;;;m_10_ingot:6,l_glimmer_claw:3
h_f_8_5;Lustr (křišťálový styl);;;decor;;5;;119;;;;;m_10_ingot:7,l_stoneling_claw:3
h_f_9_0;Zrcadlo (lesní styl);;;decor;;;;47;;;;;m_10_ingot:2,l_dustgrazer_claw:1
h_f_9_1;Zrcadlo (městský styl);;;decor;;1;;62;;;;;m_10_ingot:3,l_guard_claw:1
h_f_9_2;Zrcadlo (hvězdný styl);;;decor;;2;;77;;;;;m_10_ingot:4,l_mossling_claw:2
h_f_9_3;Zrcadlo (pohádkový styl);;;decor;;3;;92;;;;;m_10_ingot:5,l_glimmer_claw:2
h_f_9_4;Zrcadlo (kovářský styl);;;decor;;4;;107;;;;;m_10_ingot:6,l_stoneling_claw:3
h_f_9_5;Zrcadlo (křišťálový styl);;;decor;;5;;122;;;;;m_10_ingot:7,l_grazer_claw:3
h_f_10_0;Krb (lesní styl);;;decor;;;;50;;;;;m_10_ingot:2,l_guard_claw:1
h_f_10_1;Krb (městský styl);;;decor;;1;;65;;;;;m_10_ingot:3,l_mossling_claw:1
h_f_10_2;Krb (hvězdný styl);;;decor;;2;;80;;;;;m_10_ingot:4,l_glimmer_claw:2
h_f_10_3;Krb (pohádkový styl);;;decor;;3;;95;;;;;m_10_ingot:5,l_stoneling_claw:2
h_f_10_4;Krb (kovářský styl);;;decor;;4;;110;;;;;m_10_ingot:6,l_grazer_claw:3
h_f_10_5;Krb (křišťálový styl);;;decor;;5;;125;;;;;m_10_ingot:7,l_flyer_claw:3
h_f_11_0;Vana (lesní styl);;;decor;;;;53;;;;;m_10_ingot:2,l_mossling_claw:1
h_f_11_1;Vana (městský styl);;;decor;;1;;68;;;;;m_10_ingot:3,l_glimmer_claw:1
h_f_11_2;Vana (hvězdný styl);;;decor;;2;;83;;;;;m_10_ingot:4,l_stoneling_claw:2
h_f_11_3;Vana (pohádkový styl);;;decor;;3;;98;;;;;m_10_ingot:5,l_grazer_claw:2
h_f_11_4;Vana (kovářský styl);;;decor;;4;;113;;;;;m_10_ingot:6,l_flyer_claw:3
h_f_11_5;Vana (křišťálový styl);;;decor;;5;;128;;;;;m_10_ingot:7,l_crawler_claw:3
h_f_12_0;Pracovní stůl (lesní styl);;;decor;;;;56;;;;;m_10_ingot:2,l_glimmer_claw:1
h_f_12_1;Pracovní stůl (městský styl);;;decor;;1;;71;;;;;m_10_ingot:3,l_stoneling_claw:1
h_f_12_2;Pracovní stůl (hvězdný styl);;;decor;;2;;86;;;;;m_10_ingot:4,l_grazer_claw:2
h_f_12_3;Pracovní stůl (pohádkový styl);;;decor;;3;;101;;;;;m_10_ingot:5,l_flyer_claw:2
h_f_12_4;Pracovní stůl (kovářský styl);;;decor;;4;;116;;;;;m_10_ingot:6,l_crawler_claw:3
h_f_12_5;Pracovní stůl (křišťálový styl);;;decor;;5;;131;;;;;m_10_ingot:7,l_spitter_claw:3
h_f_13_0;Truhla (lesní styl);;;decor;;;;59;;;;;m_10_ingot:2,l_stoneling_claw:1
h_f_13_1;Truhla (městský styl);;;decor;;1;;74;;;;;m_10_ingot:3,l_grazer_claw:1
h_f_13_2;Truhla (hvězdný styl);;;decor;;2;;89;;;;;m_10_ingot:4,l_flyer_claw:2
h_f_13_3;Truhla (pohádkový styl);;;decor;;3;;104;;;;;m_10_ingot:5,l_crawler_claw:2
h_f_13_4;Truhla (kovářský styl);;;decor;;4;;119;;;;;m_10_ingot:6,l_spitter_claw:3
h_f_13_5;Truhla (křišťálový styl);;;decor;;5;;134;;;;;m_10_ingot:7,l_jelly_claw:3
h_f_14_0;Kredenc (lesní styl);;;decor;;;;62;;;;;m_10_ingot:2,l_grazer_claw:1
h_f_14_1;Kredenc (městský styl);;;decor;;1;;77;;;;;m_10_ingot:3,l_flyer_claw:1
h_f_14_2;Kredenc (hvězdný styl);;;decor;;2;;92;;;;;m_10_ingot:4,l_crawler_claw:2
h_f_14_3;Kredenc (pohádkový styl);;;decor;;3;;107;;;;;m_10_ingot:5,l_spitter_claw:2
h_f_14_4;Kredenc (kovářský styl);;;decor;;4;;122;;;;;m_10_ingot:6,l_jelly_claw:3
h_f_14_5;Kredenc (křišťálový styl);;;decor;;5;;137;;;;;m_10_ingot:7,l_worm_claw:3
h_f_15_0;Lavice (lesní styl);;;decor;;;;65;;;;;m_10_ingot:2,l_flyer_claw:1
h_f_15_1;Lavice (městský styl);;;decor;;1;;80;;;;;m_10_ingot:3,l_crawler_claw:1
h_f_15_2;Lavice (hvězdný styl);;;decor;;2;;95;;;;;m_10_ingot:4,l_spitter_claw:2
h_f_15_3;Lavice (pohádkový styl);;;decor;;3;;110;;;;;m_10_ingot:5,l_jelly_claw:2
h_f_15_4;Lavice (kovářský styl);;;decor;;4;;125;;;;;m_10_ingot:6,l_worm_claw:3
h_f_15_5;Lavice (křišťálový styl);;;decor;;5;;140;;;;;m_10_ingot:7,l_riftgrazer_claw:3
h_f_16_0;Hodiny (lesní styl);;;decor;;;;68;;;;;m_10_ingot:2,l_crawler_claw:1
h_f_16_1;Hodiny (městský styl);;;decor;;1;;83;;;;;m_10_ingot:3,l_spitter_claw:1
h_f_16_2;Hodiny (hvězdný styl);;;decor;;2;;98;;;;;m_10_ingot:4,l_jelly_claw:2
h_f_16_3;Hodiny (pohádkový styl);;;decor;;3;;113;;;;;m_10_ingot:5,l_worm_claw:2
h_f_16_4;Hodiny (kovářský styl);;;decor;;4;;128;;;;;m_10_ingot:6,l_riftgrazer_claw:3
h_f_16_5;Hodiny (křišťálový styl);;;decor;;5;;143;;;;;m_10_ingot:7,l_icegrazer_claw:3
h_f_17_0;Obraz (lesní styl);;;decor;;;;71;;;;;m_10_ingot:2,l_spitter_claw:1
h_f_17_1;Obraz (městský styl);;;decor;;1;;86;;;;;m_10_ingot:3,l_jelly_claw:1
h_f_17_2;Obraz (hvězdný styl);;;decor;;2;;101;;;;;m_10_ingot:4,l_worm_claw:2
h_f_17_3;Obraz (pohádkový styl);;;decor;;3;;116;;;;;m_10_ingot:5,l_riftgrazer_claw:2
h_f_17_4;Obraz (kovářský styl);;;decor;;4;;131;;;;;m_10_ingot:6,l_icegrazer_claw:3
h_f_17_5;Obraz (křišťálový styl);;;decor;;5;;146;;;;;m_10_ingot:7,l_ashgrazer_claw:3
h_f_18_0;Váza (lesní styl);;;decor;;;;74;;;;;m_10_ingot:2,l_jelly_claw:1
h_f_18_1;Váza (městský styl);;;decor;;1;;89;;;;;m_10_ingot:3,l_worm_claw:1
h_f_18_2;Váza (hvězdný styl);;;decor;;2;;104;;;;;m_10_ingot:4,l_riftgrazer_claw:2
h_f_18_3;Váza (pohádkový styl);;;decor;;3;;119;;;;;m_10_ingot:5,l_icegrazer_claw:2
h_f_18_4;Váza (kovářský styl);;;decor;;4;;134;;;;;m_10_ingot:6,l_ashgrazer_claw:3
h_f_18_5;Váza (křišťálový styl);;;decor;;5;;149;;;;;m_10_ingot:7,l_dustgrazer_claw:3
h_f_19_0;Svícen (lesní styl);;;decor;;;;77;;;;;m_10_ingot:2,l_worm_claw:1
h_f_19_1;Svícen (městský styl);;;decor;;1;;92;;;;;m_10_ingot:3,l_riftgrazer_claw:1
h_f_19_2;Svícen (hvězdný styl);;;decor;;2;;107;;;;;m_10_ingot:4,l_icegrazer_claw:2
h_f_19_3;Svícen (pohádkový styl);;;decor;;3;;122;;;;;m_10_ingot:5,l_ashgrazer_claw:2
h_f_19_4;Svícen (kovářský styl);;;decor;;4;;137;;;;;m_10_ingot:6,l_dustgrazer_claw:3
h_f_19_5;Svícen (křišťálový styl);;;decor;;5;;152;;;;;m_10_ingot:7,l_guard_claw:3
h_f_20_0;Závěs (lesní styl);;;decor;;;;80;;;;;m_10_ingot:2,l_riftgrazer_claw:1
h_f_20_1;Závěs (městský styl);;;decor;;1;;95;;;;;m_10_ingot:3,l_icegrazer_claw:1
h_f_20_2;Závěs (hvězdný styl);;;decor;;2;;110;;;;;m_10_ingot:4,l_ashgrazer_claw:2
h_f_20_3;Závěs (pohádkový styl);;;decor;;3;;125;;;;;m_10_ingot:5,l_dustgrazer_claw:2
h_f_20_4;Závěs (kovářský styl);;;decor;;4;;140;;;;;m_10_ingot:6,l_guard_claw:3
h_f_20_5;Závěs (křišťálový styl);;;decor;;5;;155;;;;;m_10_ingot:7,l_mossling_claw:3
h_f_21_0;Okenice (lesní styl);;;decor;;;;83;;;;;m_10_ingot:2,l_icegrazer_claw:1
h_f_21_1;Okenice (městský styl);;;decor;;1;;98;;;;;m_10_ingot:3,l_ashgrazer_claw:1
h_f_21_2;Okenice (hvězdný styl);;;decor;;2;;113;;;;;m_10_ingot:4,l_dustgrazer_claw:2
h_f_21_3;Okenice (pohádkový styl);;;decor;;3;;128;;;;;m_10_ingot:5,l_guard_claw:2
h_f_21_4;Okenice (kovářský styl);;;decor;;4;;143;;;;;m_10_ingot:6,l_mossling_claw:3
h_f_21_5;Okenice (křišťálový styl);;;decor;;5;;158;;;;;m_10_ingot:7,l_glimmer_claw:3
h_f_22_0;Dveře (lesní styl);;;decor;;;;86;;;;;m_10_ingot:2,l_ashgrazer_claw:1
h_f_22_1;Dveře (městský styl);;;decor;;1;;101;;;;;m_10_ingot:3,l_dustgrazer_claw:1
h_f_22_2;Dveře (hvězdný styl);;;decor;;2;;116;;;;;m_10_ingot:4,l_guard_claw:2
h_f_22_3;Dveře (pohádkový styl);;;decor;;3;;131;;;;;m_10_ingot:5,l_mossling_claw:2
h_f_22_4;Dveře (kovářský styl);;;decor;;4;;146;;;;;m_10_ingot:6,l_glimmer_claw:3
h_f_22_5;Dveře (křišťálový styl);;;decor;;5;;161;;;;;m_10_ingot:7,l_stoneling_claw:3
h_f_23_0;Schodiště (lesní styl);;;decor;;;;89;;;;;m_10_ingot:2,l_dustgrazer_claw:1
h_f_23_1;Schodiště (městský styl);;;decor;;1;;104;;;;;m_10_ingot:3,l_guard_claw:1
h_f_23_2;Schodiště (hvězdný styl);;;decor;;2;;119;;;;;m_10_ingot:4,l_mossling_claw:2
h_f_23_3;Schodiště (pohádkový styl);;;decor;;3;;134;;;;;m_10_ingot:5,l_glimmer_claw:2
h_f_23_4;Schodiště (kovářský styl);;;decor;;4;;149;;;;;m_10_ingot:6,l_stoneling_claw:3
h_f_23_5;Schodiště (křišťálový styl);;;decor;;5;;164;;;;;m_10_ingot:7,l_grazer_claw:3
`);
