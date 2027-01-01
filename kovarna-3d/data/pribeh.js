'use strict';
/** Zápisy Stavitelů a úkoly. */
// ---------- Vyprávění ----------
const LOGS = [
  'Zápis Stavitelů 1: Slunce slábne rychleji, než jsme spočítali. Máme čtyři generace, ne čtyřicet.',
  'Zápis 2: Šest světů, šest dílen. Každý dá to, co druhým chybí. Žádný z nich nestačí sám.',
  'Zápis 3: Mechovci se naučili hvízdat naši hymnu. Děti jim nosí mech. Je to pěkné ráno.',
  'Zápis 4: Selen jsme pojmenovali podle ticha. V dílnách tam slyšíš jen vlastní dech.',
  'Zápis 5: Strážci mají hlídat brány, než se vrátíme. Zapomněli jsme jim říct, jak nás poznají.',
  'Zápis 6: Na Pyře taje i odvaha. Tři směny za sebou tavili wolfram a nikdo neodešel.',
  'Zápis 7: Kovárna funguje jen na papíře. Potřebuje kostru, čočku a jádro. A někoho, kdo ji spustí.',
  'Zápis 8: Thalassa zalila poslední archiv. Platinové desky vydrží. My asi ne.',
  'Zápis 9: Slunce zhaslo za svítání. Kdo přijde po nás: slitina musí být ze všech světů.',
  'Zápis 10: Nechali jsme brány otevřené. Nebojíme se cizích. Bojíme se, že nikdo nepřijde.',
  'Zápis 11: Trhlina není hrob. Je to ohniště. Stačí do něj znovu přiložit.',
  'Zápis 12: Pokud tohle čteš, jsi dílenský mistr. Vítej v práci.',
];

// ---------- Úkoly ----------
/** done(stav) vrací postup [kolik, z kolika]. */
const have = (key, n) => s => [Math.min(n, s.inv[key] || 0), n], made = (key, n) => s => [Math.min(n, s.made[key] || 0), n], built = (key, n = 1) => s => [Math.min(n, s.built[key] || 0), n], known = key => s => [s.techs[key] ? 1 : 0, 1];
/** Nejbližší ložisko některé z rud, jako cíl úkolu. */
const nodeAim = (...ores) => (w, p) => { let best = null, d = 1e9; for (const n of w.nodes) if (ores.includes(n.ore)) { const g = gap(n.x, n.y, p.x, p.y); if (g < d) { d = g; best = n; } } return best && [best.x, best.y - 1.2, nameOf(nodeItem(best.ore))]; };
const QUESTS = [
  ['Rozhlédni se', 'Pohyb A a D, mezerník skáče, podržením letíš na trysky. Vydej se kousek od vraku.', s => [Math.min(20, Math.floor(s.walked)), 20]],
  ['Paprskový vrták', 'Vrták máš v ruce (klávesa 1). Provrtej se levým tlačítkem půdou až na skálu a natěž 20 kusů kamení.', made('rubble', 20)],
  ['První pec', 'Otevři stavbu klávesou B a postav kamennou pec.', built('m_furnace')],
  ['Ruda a uhlí', 'Najdi pod povrchem měď, cín a uhlí. Rudy se v terénu lesknou.', s => [['ore_cu', 'ore_sn', 'coal'].filter(k => s.made[k] >= 6).length, 3], (w, p) => nodeAim(...['cu', 'sn', 'coal'].filter(k => !(Game.made[nodeItem(k)] >= 6)))(w, p)],
  ['Bronz', 'Vlož do pece rudu a uhlí. Ze tří mědí a jednoho cínu utav bronz.', made('in_bz', 8)],
  ['Pára', 'Vyrob plechy a kola (klávesa C) a postav parní generátor. Přilož do něj uhlí.', built('m_steam')],
  ['Těžba bez rukou', 'Najdi rudné ložisko, výchoz na povrchu nebo v jeskyni. Nikdy nedojde. Postav na něj těžní vrt a do 7 polí sloup vedení.', built('m_drill'), nodeAim('cu', 'fe', 'coal')],
  ['Dopravník', 'Veď rudu z vrtu dopravníkem do pece nebo do skladu.', built('m_belt', 10)],
  ['Věda', 'Sklo utavíš z písku, ten je v půdě. Postav laboratoř, vyrob vzorky mechaniky a vlož je dovnitř. Výzkum zvolíš klávesou T.', s => [Math.min(1, Object.keys(s.techs).length), 1]],
  ['Katalog', 'Skener (klávesa 3) zapíše tvory, rostliny a památky. Za každý objev je volný výzkum.', s => [Math.min(5, Object.keys(s.catalog).length), 5]],
  ['Linka', 'Vyzkoumej montážní linky a nech jednu pracovat za sebe.', built('m_assembler')],
  ['Elektronika', 'Pryskyřici uvaříš z biomasy, tu dávají rostliny. Vyrob 5 vzorků elektroniky.', made('sci2', 5)],
  ['Ocel', 'Vysoká pec potřebuje keramiku z jílu a 80 kW. Utav ocel ze železa a uhlí.', made('in_st', 20)],
  ['Vzhůru', 'Vyzkoumej raketový program a postav rampu. Palivo dělá chemický reaktor z uhlí a vody.', built('m_pad')],
  ['Selen', 'Klikni na rampu, vyber měsíc Selen a odleť. Vezmi si kyslík a materiál na modul.', s => [s.visited.selen ? 1 : 0, 1], w => { const b = [...w.builds.values()].find(q => q.k === 'm_pad'); return b && [b.x + 3.5, b.y - 5, 'Rampa']; }],
  ['Vzorky kosmu', 'Titan ze Selenu a křemíkové desky otevřou cestu dál.', made('sci3', 10)],
  ['Led a oheň', 'Skafandr III chrání před mrazem i žárem. Navštiv Kryos a Pyru.', s => [(s.visited.kryos ? 1 : 0) + (s.visited.pyra ? 1 : 0), 2]],
  ['Mezihvězdná doprava', 'Katapult a přijímač propojí továrny na různých planetách.', built('m_cata')],
  ['Strážce', 'Na mapě hledej bránu Stavitelů. Poraz jejího strážce a vezmi jádro.', made('guardcore', 1), w => !w.gateOpen && [w.gate[0], w.gate[1], 'Brána Stavitelů']],
  ['Hlubina', 'Skafandr IV vydrží tlak Thalassy. Najdi platinu.', made('ore_pt', 20), nodeAim('pt')],
  ['Trhlina', 'Dosáhni místa, kde zhasla hvězda, a najdi prázdnit.', made('exo', 20), nodeAim('exo')],
  ['Kovárna hvězd', 'Postav Kovárnu, přiveď 2 500 kW a vlož hvězdné jádro.', s => [s.won ? 1 : 0, 1]],
].map(([name, text, done, aim]) => ({ name, text, done, aim }));
