'use strict';
// Výstroj. Sloupce jsou v ItemDB.COLS (items/items.js). Jeden řádek = jeden předmět.
ItemDB.table('armor', `
a_helm_heavy_0;Učňovská přilba bojovníka;helm;heavy;;0;;;24;;6;;;m_10_ingot:2,l_grazer_hide:2
a_helm_heavy_1;Mechová přilba bojovníka;helm;heavy;;1;;9;38;;8;;;m_11_ingot:3,l_flyer_hide:2
a_helm_heavy_2;Měděná přilba bojovníka;helm;heavy;;2;1;17;61;;11;;;m_0_ingot:4,l_crawler_hide:2
a_helm_heavy_3;Bronzová přilba bojovníka;helm;heavy;;3;1;25;98;;15;;;m_0_ingot:5,l_spitter_hide:2
a_helm_heavy_4;Železná přilba bojovníka;helm;heavy;;4;2;33;157;;20;;;m_2_ingot:6,l_jelly_hide:3
a_helm_heavy_5;Ocelová přilba bojovníka;helm;heavy;;5;2;41;252;;26;;;m_2_ingot:7,l_worm_hide:3
a_helm_heavy_6;Titanová přilba bojovníka;helm;heavy;;6;3;49;403;;35;;;m_3_ingot:8,l_riftgrazer_hide:3
a_helm_heavy_7;Křišťálová přilba bojovníka;helm;heavy;;7;3;57;644;;46;;;m_7_ingot:9,l_icegrazer_hide:3
a_helm_heavy_8;Stínová přilba bojovníka;helm;heavy;;8;4;65;1031;;61;;;m_9_ingot:10,l_ashgrazer_hide:4
a_helm_heavy_9;Hvězdná přilba bojovníka;helm;heavy;;9;4;73;1649;;81;;;m_14_ingot:11,l_dustgrazer_hide:4
a_helm_heavy_10;Prázdnitová přilba bojovníka;helm;heavy;;10;5;81;2639;;108;;;m_9_ingot:12,l_guard_hide:4
a_helm_heavy_11;Pohádková přilba bojovníka;helm;heavy;;11;5;89;4222;;144;;;m_14_ingot:13,l_mossling_hide:4
a_helm_medium_0;Učňovská přilba stopaře;helm;medium;;0;;;24;;5;;;m_10_ingot:2,l_flyer_hide:2
a_helm_medium_1;Mechová přilba stopaře;helm;medium;;1;;9;38;;6;;;m_11_ingot:3,l_crawler_hide:2
a_helm_medium_2;Měděná přilba stopaře;helm;medium;;2;1;17;61;;8;;;m_0_ingot:4,l_spitter_hide:2
a_helm_medium_3;Bronzová přilba stopaře;helm;medium;;3;1;25;98;;11;;;m_0_ingot:5,l_jelly_hide:2
a_helm_medium_4;Železná přilba stopaře;helm;medium;;4;2;33;157;;15;;;m_2_ingot:6,l_worm_hide:3
a_helm_medium_5;Ocelová přilba stopaře;helm;medium;;5;2;41;252;;20;;;m_2_ingot:7,l_riftgrazer_hide:3
a_helm_medium_6;Titanová přilba stopaře;helm;medium;;6;3;49;403;;27;;;m_3_ingot:8,l_icegrazer_hide:3
a_helm_medium_7;Křišťálová přilba stopaře;helm;medium;;7;3;57;644;;35;;;m_7_ingot:9,l_ashgrazer_hide:3
a_helm_medium_8;Stínová přilba stopaře;helm;medium;;8;4;65;1031;;47;;;m_9_ingot:10,l_dustgrazer_hide:4
a_helm_medium_9;Hvězdná přilba stopaře;helm;medium;;9;4;73;1649;;63;;;m_14_ingot:11,l_guard_hide:4
a_helm_medium_10;Prázdnitová přilba stopaře;helm;medium;;10;5;81;2639;;83;;;m_9_ingot:12,l_mossling_hide:4
a_helm_medium_11;Pohádková přilba stopaře;helm;medium;;11;5;89;4222;;111;;;m_14_ingot:13,l_glimmer_hide:4
a_helm_light_0;Učňovská přilba léčitele;helm;light;;0;;;24;;4;;;m_10_ingot:2,l_crawler_hide:2
a_helm_light_1;Mechová přilba léčitele;helm;light;;1;;9;38;;5;;;m_11_ingot:3,l_spitter_hide:2
a_helm_light_2;Měděná přilba léčitele;helm;light;;2;1;17;61;;7;;;m_0_ingot:4,l_jelly_hide:2
a_helm_light_3;Bronzová přilba léčitele;helm;light;;3;1;25;98;;9;;;m_0_ingot:5,l_worm_hide:2
a_helm_light_4;Železná přilba léčitele;helm;light;;4;2;33;157;;12;;;m_2_ingot:6,l_riftgrazer_hide:3
a_helm_light_5;Ocelová přilba léčitele;helm;light;;5;2;41;252;;16;;;m_2_ingot:7,l_icegrazer_hide:3
a_helm_light_6;Titanová přilba léčitele;helm;light;;6;3;49;403;;21;;;m_3_ingot:8,l_ashgrazer_hide:3
a_helm_light_7;Křišťálová přilba léčitele;helm;light;;7;3;57;644;;28;;;m_7_ingot:9,l_dustgrazer_hide:3
a_helm_light_8;Stínová přilba léčitele;helm;light;;8;4;65;1031;;38;;;m_9_ingot:10,l_guard_hide:4
a_helm_light_9;Hvězdná přilba léčitele;helm;light;;9;4;73;1649;;50;;;m_14_ingot:11,l_mossling_hide:4
a_helm_light_10;Prázdnitová přilba léčitele;helm;light;;10;5;81;2639;;67;;;m_9_ingot:12,l_glimmer_hide:4
a_helm_light_11;Pohádková přilba léčitele;helm;light;;11;5;89;4222;;88;;;m_14_ingot:13,l_stoneling_hide:4
a_chest_heavy_0;Učňovský krunýř bojovníka;chest;heavy;;0;;;39;;10;;;m_10_ingot:2,l_flyer_hide:2
a_chest_heavy_1;Mechový krunýř bojovníka;chest;heavy;;1;;9;62;;13;;;m_11_ingot:3,l_crawler_hide:2
a_chest_heavy_2;Měděný krunýř bojovníka;chest;heavy;;2;1;17;100;;18;;;m_0_ingot:4,l_spitter_hide:2
a_chest_heavy_3;Bronzový krunýř bojovníka;chest;heavy;;3;1;25;160;;24;;;m_0_ingot:5,l_jelly_hide:2
a_chest_heavy_4;Železný krunýř bojovníka;chest;heavy;;4;2;33;256;;32;;;m_2_ingot:6,l_worm_hide:3
a_chest_heavy_5;Ocelový krunýř bojovníka;chest;heavy;;5;2;41;409;;42;;;m_2_ingot:7,l_riftgrazer_hide:3
a_chest_heavy_6;Titanový krunýř bojovníka;chest;heavy;;6;3;49;654;;56;;;m_3_ingot:8,l_icegrazer_hide:3
a_chest_heavy_7;Křišťálový krunýř bojovníka;chest;heavy;;7;3;57;1047;;75;;;m_7_ingot:9,l_ashgrazer_hide:3
a_chest_heavy_8;Stínový krunýř bojovníka;chest;heavy;;8;4;65;1675;;99;;;m_9_ingot:10,l_dustgrazer_hide:4
a_chest_heavy_9;Hvězdný krunýř bojovníka;chest;heavy;;9;4;73;2680;;132;;;m_14_ingot:11,l_guard_hide:4
a_chest_heavy_10;Prázdnitový krunýř bojovníka;chest;heavy;;10;5;81;4288;;176;;;m_9_ingot:12,l_mossling_hide:4
a_chest_heavy_11;Pohádkový krunýř bojovníka;chest;heavy;;11;5;89;6861;;234;;;m_14_ingot:13,l_glimmer_hide:4
a_chest_medium_0;Učňovský krunýř stopaře;chest;medium;;0;;;39;;8;;;m_10_ingot:2,l_crawler_hide:2
a_chest_medium_1;Mechový krunýř stopaře;chest;medium;;1;;9;62;;10;;;m_11_ingot:3,l_spitter_hide:2
a_chest_medium_2;Měděný krunýř stopaře;chest;medium;;2;1;17;100;;14;;;m_0_ingot:4,l_jelly_hide:2
a_chest_medium_3;Bronzový krunýř stopaře;chest;medium;;3;1;25;160;;18;;;m_0_ingot:5,l_worm_hide:2
a_chest_medium_4;Železný krunýř stopaře;chest;medium;;4;2;33;256;;24;;;m_2_ingot:6,l_riftgrazer_hide:3
a_chest_medium_5;Ocelový krunýř stopaře;chest;medium;;5;2;41;409;;32;;;m_2_ingot:7,l_icegrazer_hide:3
a_chest_medium_6;Titanový krunýř stopaře;chest;medium;;6;3;49;654;;43;;;m_3_ingot:8,l_ashgrazer_hide:3
a_chest_medium_7;Křišťálový krunýř stopaře;chest;medium;;7;3;57;1047;;57;;;m_7_ingot:9,l_dustgrazer_hide:3
a_chest_medium_8;Stínový krunýř stopaře;chest;medium;;8;4;65;1675;;76;;;m_9_ingot:10,l_guard_hide:4
a_chest_medium_9;Hvězdný krunýř stopaře;chest;medium;;9;4;73;2680;;102;;;m_14_ingot:11,l_mossling_hide:4
a_chest_medium_10;Prázdnitový krunýř stopaře;chest;medium;;10;5;81;4288;;135;;;m_9_ingot:12,l_glimmer_hide:4
a_chest_medium_11;Pohádkový krunýř stopaře;chest;medium;;11;5;89;6861;;180;;;m_14_ingot:13,l_stoneling_hide:4
a_chest_light_0;Učňovský krunýř léčitele;chest;light;;0;;;39;;6;;;m_10_ingot:2,l_spitter_hide:2
a_chest_light_1;Mechový krunýř léčitele;chest;light;;1;;9;62;;8;;;m_11_ingot:3,l_jelly_hide:2
a_chest_light_2;Měděný krunýř léčitele;chest;light;;2;1;17;100;;11;;;m_0_ingot:4,l_worm_hide:2
a_chest_light_3;Bronzový krunýř léčitele;chest;light;;3;1;25;160;;15;;;m_0_ingot:5,l_riftgrazer_hide:2
a_chest_light_4;Železný krunýř léčitele;chest;light;;4;2;33;256;;20;;;m_2_ingot:6,l_icegrazer_hide:3
a_chest_light_5;Ocelový krunýř léčitele;chest;light;;5;2;41;409;;26;;;m_2_ingot:7,l_ashgrazer_hide:3
a_chest_light_6;Titanový krunýř léčitele;chest;light;;6;3;49;654;;35;;;m_3_ingot:8,l_dustgrazer_hide:3
a_chest_light_7;Křišťálový krunýř léčitele;chest;light;;7;3;57;1047;;46;;;m_7_ingot:9,l_guard_hide:3
a_chest_light_8;Stínový krunýř léčitele;chest;light;;8;4;65;1675;;61;;;m_9_ingot:10,l_mossling_hide:4
a_chest_light_9;Hvězdný krunýř léčitele;chest;light;;9;4;73;2680;;81;;;m_14_ingot:11,l_glimmer_hide:4
a_chest_light_10;Prázdnitový krunýř léčitele;chest;light;;10;5;81;4288;;108;;;m_9_ingot:12,l_stoneling_hide:4
a_chest_light_11;Pohádkový krunýř léčitele;chest;light;;11;5;89;6861;;144;;;m_14_ingot:13,l_grazer_hide:4
a_legs_heavy_0;Učňovská zástěra bojovníka;legs;heavy;;0;;;30;;8;;;m_10_ingot:2,l_crawler_hide:2
a_legs_heavy_1;Mechová zástěra bojovníka;legs;heavy;;1;;9;48;;10;;;m_11_ingot:3,l_spitter_hide:2
a_legs_heavy_2;Měděná zástěra bojovníka;legs;heavy;;2;1;17;77;;14;;;m_0_ingot:4,l_jelly_hide:2
a_legs_heavy_3;Bronzová zástěra bojovníka;legs;heavy;;3;1;25;123;;18;;;m_0_ingot:5,l_worm_hide:2
a_legs_heavy_4;Železná zástěra bojovníka;legs;heavy;;4;2;33;197;;24;;;m_2_ingot:6,l_riftgrazer_hide:3
a_legs_heavy_5;Ocelová zástěra bojovníka;legs;heavy;;5;2;41;315;;32;;;m_2_ingot:7,l_icegrazer_hide:3
a_legs_heavy_6;Titanová zástěra bojovníka;legs;heavy;;6;3;49;503;;43;;;m_3_ingot:8,l_ashgrazer_hide:3
a_legs_heavy_7;Křišťálová zástěra bojovníka;legs;heavy;;7;3;57;805;;57;;;m_7_ingot:9,l_dustgrazer_hide:3
a_legs_heavy_8;Stínová zástěra bojovníka;legs;heavy;;8;4;65;1288;;76;;;m_9_ingot:10,l_guard_hide:4
a_legs_heavy_9;Hvězdná zástěra bojovníka;legs;heavy;;9;4;73;2062;;102;;;m_14_ingot:11,l_mossling_hide:4
a_legs_heavy_10;Prázdnitová zástěra bojovníka;legs;heavy;;10;5;81;3299;;135;;;m_9_ingot:12,l_glimmer_hide:4
a_legs_heavy_11;Pohádková zástěra bojovníka;legs;heavy;;11;5;89;5278;;180;;;m_14_ingot:13,l_stoneling_hide:4
a_legs_medium_0;Učňovská zástěra stopaře;legs;medium;;0;;;30;;6;;;m_10_ingot:2,l_spitter_hide:2
a_legs_medium_1;Mechová zástěra stopaře;legs;medium;;1;;9;48;;8;;;m_11_ingot:3,l_jelly_hide:2
a_legs_medium_2;Měděná zástěra stopaře;legs;medium;;2;1;17;77;;11;;;m_0_ingot:4,l_worm_hide:2
a_legs_medium_3;Bronzová zástěra stopaře;legs;medium;;3;1;25;123;;14;;;m_0_ingot:5,l_riftgrazer_hide:2
a_legs_medium_4;Železná zástěra stopaře;legs;medium;;4;2;33;197;;19;;;m_2_ingot:6,l_icegrazer_hide:3
a_legs_medium_5;Ocelová zástěra stopaře;legs;medium;;5;2;41;315;;25;;;m_2_ingot:7,l_ashgrazer_hide:3
a_legs_medium_6;Titanová zástěra stopaře;legs;medium;;6;3;49;503;;33;;;m_3_ingot:8,l_dustgrazer_hide:3
a_legs_medium_7;Křišťálová zástěra stopaře;legs;medium;;7;3;57;805;;44;;;m_7_ingot:9,l_guard_hide:3
a_legs_medium_8;Stínová zástěra stopaře;legs;medium;;8;4;65;1288;;59;;;m_9_ingot:10,l_mossling_hide:4
a_legs_medium_9;Hvězdná zástěra stopaře;legs;medium;;9;4;73;2062;;78;;;m_14_ingot:11,l_glimmer_hide:4
a_legs_medium_10;Prázdnitová zástěra stopaře;legs;medium;;10;5;81;3299;;104;;;m_9_ingot:12,l_stoneling_hide:4
a_legs_medium_11;Pohádková zástěra stopaře;legs;medium;;11;5;89;5278;;138;;;m_14_ingot:13,l_grazer_hide:4
a_legs_light_0;Učňovská zástěra léčitele;legs;light;;0;;;30;;5;;;m_10_ingot:2,l_jelly_hide:2
a_legs_light_1;Mechová zástěra léčitele;legs;light;;1;;9;48;;6;;;m_11_ingot:3,l_worm_hide:2
a_legs_light_2;Měděná zástěra léčitele;legs;light;;2;1;17;77;;8;;;m_0_ingot:4,l_riftgrazer_hide:2
a_legs_light_3;Bronzová zástěra léčitele;legs;light;;3;1;25;123;;11;;;m_0_ingot:5,l_icegrazer_hide:2
a_legs_light_4;Železná zástěra léčitele;legs;light;;4;2;33;197;;15;;;m_2_ingot:6,l_ashgrazer_hide:3
a_legs_light_5;Ocelová zástěra léčitele;legs;light;;5;2;41;315;;20;;;m_2_ingot:7,l_dustgrazer_hide:3
a_legs_light_6;Titanová zástěra léčitele;legs;light;;6;3;49;503;;27;;;m_3_ingot:8,l_guard_hide:3
a_legs_light_7;Křišťálová zástěra léčitele;legs;light;;7;3;57;805;;35;;;m_7_ingot:9,l_mossling_hide:3
a_legs_light_8;Stínová zástěra léčitele;legs;light;;8;4;65;1288;;47;;;m_9_ingot:10,l_glimmer_hide:4
a_legs_light_9;Hvězdná zástěra léčitele;legs;light;;9;4;73;2062;;63;;;m_14_ingot:11,l_stoneling_hide:4
a_legs_light_10;Prázdnitová zástěra léčitele;legs;light;;10;5;81;3299;;83;;;m_9_ingot:12,l_grazer_hide:4
a_legs_light_11;Pohádková zástěra léčitele;legs;light;;11;5;89;5278;;111;;;m_14_ingot:13,l_flyer_hide:4
a_boots_heavy_0;Učňovská obuv bojovníka;boots;heavy;;0;;;21;;5;;;m_10_ingot:2,l_spitter_hide:2
a_boots_heavy_1;Mechová obuv bojovníka;boots;heavy;;1;;9;34;;7;;;m_11_ingot:3,l_jelly_hide:2
a_boots_heavy_2;Měděná obuv bojovníka;boots;heavy;;2;1;17;54;;10;;;m_0_ingot:4,l_worm_hide:2
a_boots_heavy_3;Bronzová obuv bojovníka;boots;heavy;;3;1;25;86;;13;;;m_0_ingot:5,l_riftgrazer_hide:2
a_boots_heavy_4;Železná obuv bojovníka;boots;heavy;;4;2;33;138;;17;;;m_2_ingot:6,l_icegrazer_hide:3
a_boots_heavy_5;Ocelová obuv bojovníka;boots;heavy;;5;2;41;220;;23;;;m_2_ingot:7,l_ashgrazer_hide:3
a_boots_heavy_6;Titanová obuv bojovníka;boots;heavy;;6;3;49;352;;30;;;m_3_ingot:8,l_dustgrazer_hide:3
a_boots_heavy_7;Křišťálová obuv bojovníka;boots;heavy;;7;3;57;564;;40;;;m_7_ingot:9,l_guard_hide:3
a_boots_heavy_8;Stínová obuv bojovníka;boots;heavy;;8;4;65;902;;53;;;m_9_ingot:10,l_mossling_hide:4
a_boots_heavy_9;Hvězdná obuv bojovníka;boots;heavy;;9;4;73;1443;;71;;;m_14_ingot:11,l_glimmer_hide:4
a_boots_heavy_10;Prázdnitová obuv bojovníka;boots;heavy;;10;5;81;2309;;95;;;m_9_ingot:12,l_stoneling_hide:4
a_boots_heavy_11;Pohádková obuv bojovníka;boots;heavy;;11;5;89;3694;;126;;;m_14_ingot:13,l_grazer_hide:4
a_boots_medium_0;Učňovská obuv stopaře;boots;medium;;0;;;21;;4;;;m_10_ingot:2,l_jelly_hide:2
a_boots_medium_1;Mechová obuv stopaře;boots;medium;;1;;9;34;;6;;;m_11_ingot:3,l_worm_hide:2
a_boots_medium_2;Měděná obuv stopaře;boots;medium;;2;1;17;54;;7;;;m_0_ingot:4,l_riftgrazer_hide:2
a_boots_medium_3;Bronzová obuv stopaře;boots;medium;;3;1;25;86;;10;;;m_0_ingot:5,l_icegrazer_hide:2
a_boots_medium_4;Železná obuv stopaře;boots;medium;;4;2;33;138;;13;;;m_2_ingot:6,l_ashgrazer_hide:3
a_boots_medium_5;Ocelová obuv stopaře;boots;medium;;5;2;41;220;;17;;;m_2_ingot:7,l_dustgrazer_hide:3
a_boots_medium_6;Titanová obuv stopaře;boots;medium;;6;3;49;352;;23;;;m_3_ingot:8,l_guard_hide:3
a_boots_medium_7;Křišťálová obuv stopaře;boots;medium;;7;3;57;564;;31;;;m_7_ingot:9,l_mossling_hide:3
a_boots_medium_8;Stínová obuv stopaře;boots;medium;;8;4;65;902;;41;;;m_9_ingot:10,l_glimmer_hide:4
a_boots_medium_9;Hvězdná obuv stopaře;boots;medium;;9;4;73;1443;;55;;;m_14_ingot:11,l_stoneling_hide:4
a_boots_medium_10;Prázdnitová obuv stopaře;boots;medium;;10;5;81;2309;;73;;;m_9_ingot:12,l_grazer_hide:4
a_boots_medium_11;Pohádková obuv stopaře;boots;medium;;11;5;89;3694;;97;;;m_14_ingot:13,l_flyer_hide:4
a_boots_light_0;Učňovská obuv léčitele;boots;light;;0;;;21;;3;;;m_10_ingot:2,l_worm_hide:2
a_boots_light_1;Mechová obuv léčitele;boots;light;;1;;9;34;;4;;;m_11_ingot:3,l_riftgrazer_hide:2
a_boots_light_2;Měděná obuv léčitele;boots;light;;2;1;17;54;;6;;;m_0_ingot:4,l_icegrazer_hide:2
a_boots_light_3;Bronzová obuv léčitele;boots;light;;3;1;25;86;;8;;;m_0_ingot:5,l_ashgrazer_hide:2
a_boots_light_4;Železná obuv léčitele;boots;light;;4;2;33;138;;11;;;m_2_ingot:6,l_dustgrazer_hide:3
a_boots_light_5;Ocelová obuv léčitele;boots;light;;5;2;41;220;;14;;;m_2_ingot:7,l_guard_hide:3
a_boots_light_6;Titanová obuv léčitele;boots;light;;6;3;49;352;;19;;;m_3_ingot:8,l_mossling_hide:3
a_boots_light_7;Křišťálová obuv léčitele;boots;light;;7;3;57;564;;25;;;m_7_ingot:9,l_glimmer_hide:3
a_boots_light_8;Stínová obuv léčitele;boots;light;;8;4;65;902;;33;;;m_9_ingot:10,l_stoneling_hide:4
a_boots_light_9;Hvězdná obuv léčitele;boots;light;;9;4;73;1443;;44;;;m_14_ingot:11,l_grazer_hide:4
a_boots_light_10;Prázdnitová obuv léčitele;boots;light;;10;5;81;2309;;58;;;m_9_ingot:12,l_flyer_hide:4
a_boots_light_11;Pohádková obuv léčitele;boots;light;;11;5;89;3694;;77;;;m_14_ingot:13,l_crawler_hide:4
a_shield_0;Učňovský štít;shield;;;0;;;50;;4;;;m_10_alloy:1,l_worm_gland:1
a_shield_1;Mechový štít;shield;;;1;;9;80;;5;;;m_11_alloy:1,l_riftgrazer_gland:1
a_shield_2;Měděný štít;shield;;;2;1;17;128;;7;;;m_0_alloy:2,l_icegrazer_gland:1
a_shield_3;Bronzový štít;shield;;;3;1;25;205;;9;;;m_0_alloy:2,l_ashgrazer_gland:1
a_shield_4;Železný štít;shield;;;4;2;33;328;;11;;;m_2_alloy:3,l_dustgrazer_gland:1
a_shield_5;Ocelový štít;shield;;;5;2;41;524;;15;;;m_2_alloy:3,l_guard_gland:1
a_shield_6;Titanový štít;shield;;;6;3;49;839;;19;;;m_3_alloy:4,l_mossling_gland:1
a_shield_7;Křišťálový štít;shield;;;7;3;57;1342;;25;;;m_7_alloy:4,l_glimmer_gland:1
a_shield_8;Stínový štít;shield;;;8;4;65;2147;;33;;;m_9_alloy:5,l_stoneling_gland:1
a_shield_9;Hvězdný štít;shield;;;9;4;73;3436;;42;;;m_14_alloy:5,l_grazer_gland:1
a_shield_10;Prázdnitový štít;shield;;;10;5;81;5498;;55;;;m_9_alloy:6,l_flyer_gland:1
a_shield_11;Pohádkový štít;shield;;;11;5;89;8796;;72;;;m_14_alloy:6,l_crawler_gland:1
a_cloak_0;Učňovský plášť;cloak;;;0;;;50;;4;;;m_10_alloy:1,l_riftgrazer_gland:1
a_cloak_1;Mechový plášť;cloak;;;1;;9;80;;5;;;m_11_alloy:1,l_icegrazer_gland:1
a_cloak_2;Měděný plášť;cloak;;;2;1;17;128;;7;;;m_0_alloy:2,l_ashgrazer_gland:1
a_cloak_3;Bronzový plášť;cloak;;;3;1;25;205;;9;;;m_0_alloy:2,l_dustgrazer_gland:1
a_cloak_4;Železný plášť;cloak;;;4;2;33;328;;11;;;m_2_alloy:3,l_guard_gland:1
a_cloak_5;Ocelový plášť;cloak;;;5;2;41;524;;15;;;m_2_alloy:3,l_mossling_gland:1
a_cloak_6;Titanový plášť;cloak;;;6;3;49;839;;19;;;m_3_alloy:4,l_glimmer_gland:1
a_cloak_7;Křišťálový plášť;cloak;;;7;3;57;1342;;25;;;m_7_alloy:4,l_stoneling_gland:1
a_cloak_8;Stínový plášť;cloak;;;8;4;65;2147;;33;;;m_9_alloy:5,l_grazer_gland:1
a_cloak_9;Hvězdný plášť;cloak;;;9;4;73;3436;;42;;;m_14_alloy:5,l_flyer_gland:1
a_cloak_10;Prázdnitový plášť;cloak;;;10;5;81;5498;;55;;;m_9_alloy:6,l_crawler_gland:1
a_cloak_11;Pohádkový plášť;cloak;;;11;5;89;8796;;72;;;m_14_alloy:6,l_spitter_gland:1
a_ring_0;Učňovský prsten;ring;;;0;;;50;;4;;;m_10_alloy:1,l_icegrazer_gland:1
a_ring_1;Mechový prsten;ring;;;1;;9;80;;5;;;m_11_alloy:1,l_ashgrazer_gland:1
a_ring_2;Měděný prsten;ring;;;2;1;17;128;;7;;;m_0_alloy:2,l_dustgrazer_gland:1
a_ring_3;Bronzový prsten;ring;;;3;1;25;205;;9;;;m_0_alloy:2,l_guard_gland:1
a_ring_4;Železný prsten;ring;;;4;2;33;328;;11;;;m_2_alloy:3,l_mossling_gland:1
a_ring_5;Ocelový prsten;ring;;;5;2;41;524;;15;;;m_2_alloy:3,l_glimmer_gland:1
a_ring_6;Titanový prsten;ring;;;6;3;49;839;;19;;;m_3_alloy:4,l_stoneling_gland:1
a_ring_7;Křišťálový prsten;ring;;;7;3;57;1342;;25;;;m_7_alloy:4,l_grazer_gland:1
a_ring_8;Stínový prsten;ring;;;8;4;65;2147;;33;;;m_9_alloy:5,l_flyer_gland:1
a_ring_9;Hvězdný prsten;ring;;;9;4;73;3436;;42;;;m_14_alloy:5,l_crawler_gland:1
a_ring_10;Prázdnitový prsten;ring;;;10;5;81;5498;;55;;;m_9_alloy:6,l_spitter_gland:1
a_ring_11;Pohádkový prsten;ring;;;11;5;89;8796;;72;;;m_14_alloy:6,l_jelly_gland:1
a_neck_0;Učňovský přívěsek;neck;;;0;;;50;;4;;;m_10_alloy:1,l_ashgrazer_gland:1
a_neck_1;Mechový přívěsek;neck;;;1;;9;80;;5;;;m_11_alloy:1,l_dustgrazer_gland:1
a_neck_2;Měděný přívěsek;neck;;;2;1;17;128;;7;;;m_0_alloy:2,l_guard_gland:1
a_neck_3;Bronzový přívěsek;neck;;;3;1;25;205;;9;;;m_0_alloy:2,l_mossling_gland:1
a_neck_4;Železný přívěsek;neck;;;4;2;33;328;;11;;;m_2_alloy:3,l_glimmer_gland:1
a_neck_5;Ocelový přívěsek;neck;;;5;2;41;524;;15;;;m_2_alloy:3,l_stoneling_gland:1
a_neck_6;Titanový přívěsek;neck;;;6;3;49;839;;19;;;m_3_alloy:4,l_grazer_gland:1
a_neck_7;Křišťálový přívěsek;neck;;;7;3;57;1342;;25;;;m_7_alloy:4,l_flyer_gland:1
a_neck_8;Stínový přívěsek;neck;;;8;4;65;2147;;33;;;m_9_alloy:5,l_crawler_gland:1
a_neck_9;Hvězdný přívěsek;neck;;;9;4;73;3436;;42;;;m_14_alloy:5,l_spitter_gland:1
a_neck_10;Prázdnitový přívěsek;neck;;;10;5;81;5498;;55;;;m_9_alloy:6,l_jelly_gland:1
a_neck_11;Pohádkový přívěsek;neck;;;11;5;89;8796;;72;;;m_14_alloy:6,l_worm_gland:1
`);
