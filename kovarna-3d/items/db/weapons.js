'use strict';
// Zbraně. Sloupce jsou v ItemDB.COLS (items/items.js). Jeden řádek = jeden předmět.
ItemDB.table('weapon', `
w_sword_0;Učňovský meč;weapon;;;0;;;40;10;;;;m_10_ingot:2,l_grazer_fang:1
w_sword_1;Mechový meč;weapon;;;1;;9;64;14;;;;m_11_ingot:3,l_flyer_fang:1
w_sword_2;Měděný meč;weapon;;;2;1;17;102;18;;;;m_0_ingot:4,l_crawler_fang:1
w_sword_3;Bronzový meč;weapon;;;3;1;25;164;25;;;;m_0_ingot:5,l_spitter_fang:1
w_sword_4;Železný meč;weapon;;;4;2;33;262;33;;;;m_2_ingot:6,l_jelly_fang:2
w_sword_5;Ocelový meč;weapon;;;5;2;41;419;45;;;;m_2_ingot:7,l_worm_fang:2
w_sword_6;Titanový meč;weapon;;;6;3;49;671;61;;;;m_3_ingot:8,l_riftgrazer_fang:2
w_sword_7;Křišťálový meč;weapon;;;7;3;57;1074;82;;;;m_7_ingot:9,l_icegrazer_fang:2
w_sword_8;Stínový meč;weapon;;;8;4;65;1718;110;;;;m_9_ingot:10,l_ashgrazer_fang:3
w_sword_9;Hvězdný meč;weapon;;;9;4;73;2749;149;;;;m_14_ingot:11,l_dustgrazer_fang:3
w_sword_10;Prázdnitový meč;weapon;;;10;5;81;4398;201;;;;m_9_ingot:12,l_guard_fang:3
w_sword_11;Pohádkový meč;weapon;;;11;5;89;7037;271;;;;m_14_ingot:13,l_mossling_fang:3
w_long_0;Učňovský dlouhý meč;weapon;;;0;;;44;11;;;;m_10_ingot:2,l_flyer_fang:1
w_long_1;Mechový dlouhý meč;weapon;;;1;;9;70;15;;;;m_11_ingot:3,l_crawler_fang:1
w_long_2;Měděný dlouhý meč;weapon;;;2;1;17;113;20;;;;m_0_ingot:4,l_spitter_fang:1
w_long_3;Bronzový dlouhý meč;weapon;;;3;1;25;180;27;;;;m_0_ingot:5,l_jelly_fang:1
w_long_4;Železný dlouhý meč;weapon;;;4;2;33;288;37;;;;m_2_ingot:6,l_worm_fang:2
w_long_5;Ocelový dlouhý meč;weapon;;;5;2;41;461;49;;;;m_2_ingot:7,l_riftgrazer_fang:2
w_long_6;Titanový dlouhý meč;weapon;;;6;3;49;738;67;;;;m_3_ingot:8,l_icegrazer_fang:2
w_long_7;Křišťálový dlouhý meč;weapon;;;7;3;57;1181;90;;;;m_7_ingot:9,l_ashgrazer_fang:2
w_long_8;Stínový dlouhý meč;weapon;;;8;4;65;1890;121;;;;m_9_ingot:10,l_dustgrazer_fang:3
w_long_9;Hvězdný dlouhý meč;weapon;;;9;4;73;3024;164;;;;m_14_ingot:11,l_guard_fang:3
w_long_10;Prázdnitový dlouhý meč;weapon;;;10;5;81;4838;221;;;;m_9_ingot:12,l_mossling_fang:3
w_long_11;Pohádkový dlouhý meč;weapon;;;11;5;89;7741;299;;;;m_14_ingot:13,l_glimmer_fang:3
w_great_0;Učňovský obouruční meč;weapon;;;0;;;60;15;;;;m_10_ingot:2,l_crawler_fang:1
w_great_1;Mechový obouruční meč;weapon;;;1;;9;96;20;;;;m_11_ingot:3,l_spitter_fang:1
w_great_2;Měděný obouruční meč;weapon;;;2;1;17;154;27;;;;m_0_ingot:4,l_jelly_fang:1
w_great_3;Bronzový obouruční meč;weapon;;;3;1;25;246;37;;;;m_0_ingot:5,l_worm_fang:1
w_great_4;Železný obouruční meč;weapon;;;4;2;33;393;50;;;;m_2_ingot:6,l_riftgrazer_fang:2
w_great_5;Ocelový obouruční meč;weapon;;;5;2;41;629;67;;;;m_2_ingot:7,l_icegrazer_fang:2
w_great_6;Titanový obouruční meč;weapon;;;6;3;49;1007;91;;;;m_3_ingot:8,l_ashgrazer_fang:2
w_great_7;Křišťálový obouruční meč;weapon;;;7;3;57;1611;123;;;;m_7_ingot:9,l_dustgrazer_fang:2
w_great_8;Stínový obouruční meč;weapon;;;8;4;65;2577;165;;;;m_9_ingot:10,l_guard_fang:3
w_great_9;Hvězdný obouruční meč;weapon;;;9;4;73;4123;223;;;;m_14_ingot:11,l_mossling_fang:3
w_great_10;Prázdnitový obouruční meč;weapon;;;10;5;81;6597;302;;;;m_9_ingot:12,l_glimmer_fang:3
w_great_11;Pohádkový obouruční meč;weapon;;;11;5;89;10555;407;;;;m_14_ingot:13,l_stoneling_fang:3
w_hammer_0;Učňovské kladivo;weapon;;;0;;;56;14;;;;m_10_ingot:2,l_spitter_fang:1
w_hammer_1;Mechové kladivo;weapon;;;1;;9;90;19;;;;m_11_ingot:3,l_jelly_fang:1
w_hammer_2;Měděné kladivo;weapon;;;2;1;17;143;26;;;;m_0_ingot:4,l_worm_fang:1
w_hammer_3;Bronzové kladivo;weapon;;;3;1;25;229;34;;;;m_0_ingot:5,l_riftgrazer_fang:1
w_hammer_4;Železné kladivo;weapon;;;4;2;33;367;47;;;;m_2_ingot:6,l_icegrazer_fang:2
w_hammer_5;Ocelové kladivo;weapon;;;5;2;41;587;63;;;;m_2_ingot:7,l_ashgrazer_fang:2
w_hammer_6;Titanové kladivo;weapon;;;6;3;49;940;85;;;;m_3_ingot:8,l_dustgrazer_fang:2
w_hammer_7;Křišťálové kladivo;weapon;;;7;3;57;1503;114;;;;m_7_ingot:9,l_guard_fang:2
w_hammer_8;Stínové kladivo;weapon;;;8;4;65;2405;154;;;;m_9_ingot:10,l_mossling_fang:3
w_hammer_9;Hvězdné kladivo;weapon;;;9;4;73;3848;209;;;;m_14_ingot:11,l_glimmer_fang:3
w_hammer_10;Prázdnitové kladivo;weapon;;;10;5;81;6157;281;;;;m_9_ingot:12,l_stoneling_fang:3
w_hammer_11;Pohádkové kladivo;weapon;;;11;5;89;9852;380;;;;m_14_ingot:13,l_grazer_fang:3
w_bow_0;Učňovský luk;weapon;;;0;;;42;11;;;;m_10_ingot:2,l_jelly_fang:1
w_bow_1;Mechový luk;weapon;;;1;;9;67;14;;;;m_11_ingot:3,l_worm_fang:1
w_bow_2;Měděný luk;weapon;;;2;1;17;108;19;;;;m_0_ingot:4,l_riftgrazer_fang:1
w_bow_3;Bronzový luk;weapon;;;3;1;25;172;26;;;;m_0_ingot:5,l_icegrazer_fang:1
w_bow_4;Železný luk;weapon;;;4;2;33;275;35;;;;m_2_ingot:6,l_ashgrazer_fang:2
w_bow_5;Ocelový luk;weapon;;;5;2;41;440;47;;;;m_2_ingot:7,l_dustgrazer_fang:2
w_bow_6;Titanový luk;weapon;;;6;3;49;705;64;;;;m_3_ingot:8,l_guard_fang:2
w_bow_7;Křišťálový luk;weapon;;;7;3;57;1127;86;;;;m_7_ingot:9,l_mossling_fang:2
w_bow_8;Stínový luk;weapon;;;8;4;65;1804;116;;;;m_9_ingot:10,l_glimmer_fang:3
w_bow_9;Hvězdný luk;weapon;;;9;4;73;2886;156;;;;m_14_ingot:11,l_stoneling_fang:3
w_bow_10;Prázdnitový luk;weapon;;;10;5;81;4618;211;;;;m_9_ingot:12,l_grazer_fang:3
w_bow_11;Pohádkový luk;weapon;;;11;5;89;7389;285;;;;m_14_ingot:13,l_flyer_fang:3
w_staff_0;Učňovská kouzelnická hůl;weapon;;;0;;;48;12;;;;m_10_ingot:2,l_worm_fang:1
w_staff_1;Mechová kouzelnická hůl;weapon;;;1;;9;77;16;;;;m_11_ingot:3,l_riftgrazer_fang:1
w_staff_2;Měděná kouzelnická hůl;weapon;;;2;1;17;123;22;;;;m_0_ingot:4,l_icegrazer_fang:1
w_staff_3;Bronzová kouzelnická hůl;weapon;;;3;1;25;197;30;;;;m_0_ingot:5,l_ashgrazer_fang:1
w_staff_4;Železná kouzelnická hůl;weapon;;;4;2;33;315;40;;;;m_2_ingot:6,l_dustgrazer_fang:2
w_staff_5;Ocelová kouzelnická hůl;weapon;;;5;2;41;503;54;;;;m_2_ingot:7,l_guard_fang:2
w_staff_6;Titanová kouzelnická hůl;weapon;;;6;3;49;805;73;;;;m_3_ingot:8,l_mossling_fang:2
w_staff_7;Křišťálová kouzelnická hůl;weapon;;;7;3;57;1288;98;;;;m_7_ingot:9,l_glimmer_fang:2
w_staff_8;Stínová kouzelnická hůl;weapon;;;8;4;65;2062;132;;;;m_9_ingot:10,l_stoneling_fang:3
w_staff_9;Hvězdná kouzelnická hůl;weapon;;;9;4;73;3299;179;;;;m_14_ingot:11,l_grazer_fang:3
w_staff_10;Prázdnitová kouzelnická hůl;weapon;;;10;5;81;5278;241;;;;m_9_ingot:12,l_flyer_fang:3
w_staff_11;Pohádková kouzelnická hůl;weapon;;;11;5;89;8444;326;;;;m_14_ingot:13,l_crawler_fang:3
`);
