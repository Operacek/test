'use strict';
// Základ: kořist z tvorů, suroviny, lektvary, jídlo, mounty, mazlíčci. Sloupce jsou v ItemDB.COLS (items/items.js). Jeden řádek = jeden předmět.
ItemDB.table('loot', `
l_grazer_hide;Kůže mechovce;;;;;;;4;;;;;
l_grazer_fang;Kel mechovce;;;;;1;;6;;;;;
l_grazer_claw;Spár mechovce;;;;;1;;6;;;;;
l_grazer_gland;Žláza mechovce;;;;;2;;12;;;;;
l_grazer_heart;Srdce mechovce;;;;;3;;30;;;;;
l_grazer_essence;Esence mechovce;;;;;4;;60;;;;;
l_flyer_hide;Kůže skřelouta;;;;;;4;4;;;;;
l_flyer_fang;Kel skřelouta;;;;;1;4;6;;;;;
l_flyer_claw;Spár skřelouta;;;;;1;4;6;;;;;
l_flyer_gland;Žláza skřelouta;;;;;2;4;12;;;;;
l_flyer_heart;Srdce skřelouta;;;;;3;4;30;;;;;
l_flyer_essence;Esence skřelouta;;;;;4;4;60;;;;;
l_crawler_hide;Kůže pancéřníka;;;;;;7;4;;;;;
l_crawler_fang;Kel pancéřníka;;;;;1;7;6;;;;;
l_crawler_claw;Spár pancéřníka;;;;;1;7;6;;;;;
l_crawler_gland;Žláza pancéřníka;;;;;2;7;12;;;;;
l_crawler_heart;Srdce pancéřníka;;;;;3;7;30;;;;;
l_crawler_essence;Esence pancéřníka;;;;;4;7;60;;;;;
l_spitter_hide;Kůže plivnice;;;;;;10;4;;;;;
l_spitter_fang;Kel plivnice;;;;;1;10;6;;;;;
l_spitter_claw;Spár plivnice;;;;;1;10;6;;;;;
l_spitter_gland;Žláza plivnice;;;;;2;10;12;;;;;
l_spitter_heart;Srdce plivnice;;;;;3;10;30;;;;;
l_spitter_essence;Esence plivnice;;;;;4;10;60;;;;;
l_jelly_hide;Kůže vznášenky;;;;;;13;4;;;;;
l_jelly_fang;Kel vznášenky;;;;;1;13;6;;;;;
l_jelly_claw;Spár vznášenky;;;;;1;13;6;;;;;
l_jelly_gland;Žláza vznášenky;;;;;2;13;12;;;;;
l_jelly_heart;Srdce vznášenky;;;;;3;13;30;;;;;
l_jelly_essence;Esence vznášenky;;;;;4;13;60;;;;;
l_worm_hide;Kůže vrtavce;;;;;;16;4;;;;;
l_worm_fang;Kel vrtavce;;;;;1;16;6;;;;;
l_worm_claw;Spár vrtavce;;;;;1;16;6;;;;;
l_worm_gland;Žláza vrtavce;;;;;2;16;12;;;;;
l_worm_heart;Srdce vrtavce;;;;;3;16;30;;;;;
l_worm_essence;Esence vrtavce;;;;;4;16;60;;;;;
l_riftgrazer_hide;Kůže stínouna;;;;;;19;4;;;;;
l_riftgrazer_fang;Kel stínouna;;;;;1;19;6;;;;;
l_riftgrazer_claw;Spár stínouna;;;;;1;19;6;;;;;
l_riftgrazer_gland;Žláza stínouna;;;;;2;19;12;;;;;
l_riftgrazer_heart;Srdce stínouna;;;;;3;19;30;;;;;
l_riftgrazer_essence;Esence stínouna;;;;;4;19;60;;;;;
l_icegrazer_hide;Kůže jíňka;;;;;;22;4;;;;;
l_icegrazer_fang;Kel jíňka;;;;;1;22;6;;;;;
l_icegrazer_claw;Spár jíňka;;;;;1;22;6;;;;;
l_icegrazer_gland;Žláza jíňka;;;;;2;22;12;;;;;
l_icegrazer_heart;Srdce jíňka;;;;;3;22;30;;;;;
l_icegrazer_essence;Esence jíňka;;;;;4;22;60;;;;;
l_ashgrazer_hide;Kůže popeláře;;;;;;25;4;;;;;
l_ashgrazer_fang;Kel popeláře;;;;;1;25;6;;;;;
l_ashgrazer_claw;Spár popeláře;;;;;1;25;6;;;;;
l_ashgrazer_gland;Žláza popeláře;;;;;2;25;12;;;;;
l_ashgrazer_heart;Srdce popeláře;;;;;3;25;30;;;;;
l_ashgrazer_essence;Esence popeláře;;;;;4;25;60;;;;;
l_dustgrazer_hide;Kůže prachouna;;;;;;28;4;;;;;
l_dustgrazer_fang;Kel prachouna;;;;;1;28;6;;;;;
l_dustgrazer_claw;Spár prachouna;;;;;1;28;6;;;;;
l_dustgrazer_gland;Žláza prachouna;;;;;2;28;12;;;;;
l_dustgrazer_heart;Srdce prachouna;;;;;3;28;30;;;;;
l_dustgrazer_essence;Esence prachouna;;;;;4;28;60;;;;;
l_guard_hide;Kůže strážce;;;;;1;31;4;;;;;
l_guard_fang;Kel strážce;;;;;2;31;6;;;;;
l_guard_claw;Spár strážce;;;;;2;31;6;;;;;
l_guard_gland;Žláza strážce;;;;;3;31;12;;;;;
l_guard_heart;Srdce strážce;;;;;4;31;30;;;;;
l_guard_essence;Esence strážce;;;;;5;31;60;;;;;
l_mossling_hide;Kůže houbáče;;;;;;34;4;;;;;
l_mossling_fang;Kel houbáče;;;;;1;34;6;;;;;
l_mossling_claw;Spár houbáče;;;;;1;34;6;;;;;
l_mossling_gland;Žláza houbáče;;;;;2;34;12;;;;;
l_mossling_heart;Srdce houbáče;;;;;3;34;30;;;;;
l_mossling_essence;Esence houbáče;;;;;4;34;60;;;;;
l_glimmer_hide;Kůže svítilky;;;;;;37;4;;;;;
l_glimmer_fang;Kel svítilky;;;;;1;37;6;;;;;
l_glimmer_claw;Spár svítilky;;;;;1;37;6;;;;;
l_glimmer_gland;Žláza svítilky;;;;;2;37;12;;;;;
l_glimmer_heart;Srdce svítilky;;;;;3;37;30;;;;;
l_glimmer_essence;Esence svítilky;;;;;4;37;60;;;;;
l_stoneling_hide;Kůže kamence;;;;;;40;4;;;;;
l_stoneling_fang;Kel kamence;;;;;1;40;6;;;;;
l_stoneling_claw;Spár kamence;;;;;1;40;6;;;;;
l_stoneling_gland;Žláza kamence;;;;;2;40;12;;;;;
l_stoneling_heart;Srdce kamence;;;;;3;40;30;;;;;
l_stoneling_essence;Esence kamence;;;;;4;40;60;;;;;
`);
ItemDB.table('material', `
m_0_crush;Drť: Měď;;;;;;;2;;;;;
m_0_ingot;Ingot: Měď;;;;;1;;5;;;;;
m_0_alloy;Slitina: Měď;;;;;2;;12;;;;;
m_1_crush;Drť: Cín;;;;;;;4;;;;;
m_1_ingot;Ingot: Cín;;;;;1;;10;;;;;
m_1_alloy;Slitina: Cín;;;;;2;;24;;;;;
m_2_crush;Drť: Železo;;;;;;;6;;;;;
m_2_ingot;Ingot: Železo;;;;;1;;15;;;;;
m_2_alloy;Slitina: Železo;;;;;2;;36;;;;;
m_3_crush;Drť: Titan;;;;;1;;8;;;;;
m_3_ingot;Ingot: Titan;;;;;2;;20;;;;;
m_3_alloy;Slitina: Titan;;;;;3;;48;;;;;
m_4_crush;Drť: Wolfram;;;;;1;;10;;;;;
m_4_ingot;Ingot: Wolfram;;;;;2;;25;;;;;
m_4_alloy;Slitina: Wolfram;;;;;3;;60;;;;;
m_5_crush;Drť: Platina;;;;;1;;12;;;;;
m_5_ingot;Ingot: Platina;;;;;2;;30;;;;;
m_5_alloy;Slitina: Platina;;;;;3;;72;;;;;
m_6_crush;Drť: Lithium;;;;;2;;14;;;;;
m_6_ingot;Ingot: Lithium;;;;;3;;35;;;;;
m_6_alloy;Slitina: Lithium;;;;;4;;84;;;;;
m_7_crush;Drť: Křemen;;;;;2;;16;;;;;
m_7_ingot;Ingot: Křemen;;;;;3;;40;;;;;
m_7_alloy;Slitina: Křemen;;;;;4;;96;;;;;
m_8_crush;Drť: Síra;;;;;2;;18;;;;;
m_8_ingot;Ingot: Síra;;;;;3;;45;;;;;
m_8_alloy;Slitina: Síra;;;;;4;;108;;;;;
m_9_crush;Drť: Prázdnit;;;;;3;;20;;;;;
m_9_ingot;Ingot: Prázdnit;;;;;4;;50;;;;;
m_9_alloy;Slitina: Prázdnit;;;;;5;;120;;;;;
m_10_crush;Drť: Dřevo;;;;;3;;22;;;;;
m_10_ingot;Ingot: Dřevo;;;;;4;;55;;;;;
m_10_alloy;Slitina: Dřevo;;;;;5;;132;;;;;
m_11_crush;Drť: Len;;;;;3;;24;;;;;
m_11_ingot;Ingot: Len;;;;;4;;60;;;;;
m_11_alloy;Slitina: Len;;;;;5;;144;;;;;
m_12_crush;Drť: Jíl;;;;;4;;26;;;;;
m_12_ingot;Ingot: Jíl;;;;;5;;65;;;;;
m_12_alloy;Slitina: Jíl;;;;;5;;156;;;;;
m_13_crush;Drť: Uhlí;;;;;4;;28;;;;;
m_13_ingot;Ingot: Uhlí;;;;;5;;70;;;;;
m_13_alloy;Slitina: Uhlí;;;;;5;;168;;;;;
m_14_crush;Drť: Hvězdný kov;;;;;4;;30;;;;;
m_14_ingot;Ingot: Hvězdný kov;;;;;5;;75;;;;;
m_14_alloy;Slitina: Hvězdný kov;;;;;5;;180;;;;;
`);
ItemDB.table('potion', `
p_health_0;Malý lektvar zdraví;;;;;;;8;;;health;1;l_grazer_gland:1,m_10_crush:1
p_health_1;Střední lektvar zdraví;;;;;1;21;24;;;health;2;l_spitter_gland:2,m_10_crush:1
p_health_2;Velký lektvar zdraví;;;;;2;41;72;;;health;3;l_riftgrazer_gland:3,m_10_crush:1
p_health_3;Vynikající lektvar zdraví;;;;;4;61;216;;;health;4;l_dustgrazer_gland:4,m_10_crush:1
p_energy_0;Malý lektvar energie;;;;;;;8;;;energy;1;l_flyer_gland:1,m_10_crush:1
p_energy_1;Střední lektvar energie;;;;;1;21;24;;;energy;2;l_jelly_gland:2,m_10_crush:1
p_energy_2;Velký lektvar energie;;;;;2;41;72;;;energy;3;l_icegrazer_gland:3,m_10_crush:1
p_energy_3;Vynikající lektvar energie;;;;;4;61;216;;;energy;4;l_guard_gland:4,m_10_crush:1
p_might_0;Malý lektvar síly;;;;;;;8;;;might;1;l_crawler_gland:1,m_10_crush:1
p_might_1;Střední lektvar síly;;;;;1;21;24;;;might;2;l_worm_gland:2,m_10_crush:1
p_might_2;Velký lektvar síly;;;;;2;41;72;;;might;3;l_ashgrazer_gland:3,m_10_crush:1
p_might_3;Vynikající lektvar síly;;;;;4;61;216;;;might;4;l_mossling_gland:4,m_10_crush:1
p_haste_0;Malý lektvar rychlosti;;;;;;;8;;;haste;1;l_spitter_gland:1,m_10_crush:1
p_haste_1;Střední lektvar rychlosti;;;;;1;21;24;;;haste;2;l_riftgrazer_gland:2,m_10_crush:1
p_haste_2;Velký lektvar rychlosti;;;;;2;41;72;;;haste;3;l_dustgrazer_gland:3,m_10_crush:1
p_haste_3;Vynikající lektvar rychlosti;;;;;4;61;216;;;haste;4;l_glimmer_gland:4,m_10_crush:1
p_guard_0;Malý lektvar odolnosti;;;;;;;8;;;guard;1;l_jelly_gland:1,m_10_crush:1
p_guard_1;Střední lektvar odolnosti;;;;;1;21;24;;;guard;2;l_icegrazer_gland:2,m_10_crush:1
p_guard_2;Velký lektvar odolnosti;;;;;2;41;72;;;guard;3;l_guard_gland:3,m_10_crush:1
p_guard_3;Vynikající lektvar odolnosti;;;;;4;61;216;;;guard;4;l_stoneling_gland:4,m_10_crush:1
p_luck_0;Malý lektvar štěstí;;;;;;;8;;;luck;1;l_worm_gland:1,m_10_crush:1
p_luck_1;Střední lektvar štěstí;;;;;1;21;24;;;luck;2;l_ashgrazer_gland:2,m_10_crush:1
p_luck_2;Velký lektvar štěstí;;;;;2;41;72;;;luck;3;l_mossling_gland:3,m_10_crush:1
p_luck_3;Vynikající lektvar štěstí;;;;;4;61;216;;;luck;4;l_grazer_gland:4,m_10_crush:1
p_sight_0;Malý lektvar vidění ve tmě;;;;;;;8;;;sight;1;l_riftgrazer_gland:1,m_10_crush:1
p_sight_1;Střední lektvar vidění ve tmě;;;;;1;21;24;;;sight;2;l_dustgrazer_gland:2,m_10_crush:1
p_sight_2;Velký lektvar vidění ve tmě;;;;;2;41;72;;;sight;3;l_glimmer_gland:3,m_10_crush:1
p_sight_3;Vynikající lektvar vidění ve tmě;;;;;4;61;216;;;sight;4;l_flyer_gland:4,m_10_crush:1
p_breath_0;Malý lektvar dechu;;;;;;;8;;;breath;1;l_icegrazer_gland:1,m_10_crush:1
p_breath_1;Střední lektvar dechu;;;;;1;21;24;;;breath;2;l_guard_gland:2,m_10_crush:1
p_breath_2;Velký lektvar dechu;;;;;2;41;72;;;breath;3;l_stoneling_gland:3,m_10_crush:1
p_breath_3;Vynikající lektvar dechu;;;;;4;61;216;;;breath;4;l_crawler_gland:4,m_10_crush:1
`);
ItemDB.table('food', `
f_0;Pečený houbáč;;;;;;;4;;;food;1;l_grazer_hide:1,m_11_crush:1
f_1;Medová placka;;;;;;;7;;;food;1;l_crawler_hide:1,m_11_crush:1
f_2;Kaše s bobulemi;;;;;;;10;;;food;1;l_jelly_hide:1,m_11_crush:1
f_3;Uzený skřelout;;;;;;;13;;;food;1;l_riftgrazer_hide:1,m_11_crush:1
f_4;Hvězdný koláč;;;;;1;;16;;;food;1;l_ashgrazer_hide:1,m_11_crush:1
f_5;Mechová polévka;;;;;1;;19;;;food;1;l_guard_hide:1,m_11_crush:1
f_6;Křupavý ledovec;;;;;1;;22;;;food;1;l_glimmer_hide:1,m_11_crush:1
f_7;Karamelové jablko;;;;;1;;25;;;food;1;l_grazer_hide:1,m_11_crush:1
f_8;Dušená zelenina;;;;;2;;28;;;food;2;l_crawler_hide:1,m_11_crush:1
f_9;Sýrový bochánek;;;;;2;;31;;;food;2;l_jelly_hide:1,m_11_crush:1
f_10;Hřejivý čaj;;;;;2;;34;;;food;2;l_riftgrazer_hide:1,m_11_crush:1
f_11;Bylinkový nápoj;;;;;2;;37;;;food;2;l_ashgrazer_hide:1,m_11_crush:1
f_12;Pohádkový perník;;;;;3;;40;;;food;2;l_guard_hide:1,m_11_crush:1
f_13;Pražené ořechy;;;;;3;;43;;;food;2;l_glimmer_hide:1,m_11_crush:1
f_14;Rybí guláš;;;;;3;;46;;;food;2;l_grazer_hide:1,m_11_crush:1
f_15;Slunečná limonáda;;;;;3;;49;;;food;2;l_crawler_hide:1,m_11_crush:1
f_16;Lesní marmeláda;;;;;4;;52;;;food;3;l_jelly_hide:1,m_11_crush:1
f_17;Žárová omáčka;;;;;4;;55;;;food;3;l_riftgrazer_hide:1,m_11_crush:1
f_18;Krystalový cukr;;;;;4;;58;;;food;3;l_ashgrazer_hide:1,m_11_crush:1
f_19;Noční čokoláda;;;;;4;;61;;;food;3;l_guard_hide:1,m_11_crush:1
f_20;Smažený kamenec;;;;;5;;64;;;food;3;l_glimmer_hide:1,m_11_crush:1
f_21;Vznášející se knedlík;;;;;5;;67;;;food;3;l_grazer_hide:1,m_11_crush:1
f_22;Palačinka se světlem;;;;;5;;70;;;food;3;l_crawler_hide:1,m_11_crush:1
f_23;Hvězdný med;;;;;5;;73;;;food;3;l_jelly_hide:1,m_11_crush:1
`);
ItemDB.table('mount', `
mount_0;Sedlo: Prase;;;;;1;;200;;;;;l_grazer_heart:1,m_11_alloy:2
mount_1;Sedlo: Mechovec;;;;;2;11;600;;;;;l_crawler_heart:1,m_11_alloy:2
mount_2;Sedlo: Skřelout;;;;;3;21;1800;;;;;l_jelly_heart:1,m_11_alloy:2
mount_3;Sedlo: Pancéřník;;;;;4;31;5400;;;;;l_riftgrazer_heart:1,m_11_alloy:2
mount_4;Sedlo: Jíněk;;;;;5;41;16200;;;;;l_ashgrazer_heart:1,m_11_alloy:2
mount_5;Sedlo: Stínoun;;;;;5;51;48600;;;;;l_guard_heart:1,m_11_alloy:2
`);
ItemDB.table('pet', `
pet_0;Mazlíček: Světluška;;;;;;;80;;;;;l_crawler_essence:1
pet_1;Mazlíček: Mechový kulíšek;;;;;1;;160;;;;;l_spitter_essence:1
pet_2;Mazlíček: Křišťálový králík;;;;;2;;320;;;;;l_jelly_essence:1
pet_3;Mazlíček: Kamenný šneček;;;;;3;;640;;;;;l_worm_essence:1
pet_4;Mazlíček: Hvězdná sova;;;;;4;;1280;;;;;l_riftgrazer_essence:1
pet_5;Mazlíček: Popelavá liška;;;;;5;;2560;;;;;l_icegrazer_essence:1
`);
