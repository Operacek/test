'use strict';
/** Výzkum a postupy, které zamyká. */
// ---------- Výzkum ----------
const TECHS = [
  ['crush', 'Drcení rud', { sci1: 6 }, [], ['m_crusher'], 'Z každé rudy dvakrát víc kovu.'],
  ['auto', 'Montážní linky', { sci1: 10 }, [], ['m_assembler', 'm_sorter'], 'Stroje začnou vyrábět díly samy.'],
  ['chem', 'Základy chemie', { sci1: 10 }, [], ['m_chem'], 'Pryskyřice bez vaření v ruce, později plasty a palivo.'],
  ['guard', 'Obrana základny', { sci1: 8 }, [], ['m_turret'], 'Hluk továrny láká místní zvířenu.'],
  ['radar', 'Dálkový průzkum', { sci1: 8 }, [], ['m_radar'], 'Odkryje mapu a najde trosky.'],
  ['bore', 'Hlubinné vrty', { sci1: 18, sci2: 12 }, ['crush'], [], 'Všechny těžní vrty těží dvakrát rychleji.'],
  ['fluid', 'Čerpání kapalin', { sci1: 12, sci2: 4 }, ['chem'], ['m_pump', 'm_green'], 'Voda a skleníky.'],
  ['steel', 'Ocelářství', { sci1: 14, sci2: 6 }, ['crush'], ['m_blast'], 'Vysoká pec na ocel a křemík.'],
  ['wash', 'Praní rud', { sci1: 14, sci2: 10 }, ['steel', 'fluid'], ['m_washer'], 'Z jedné rudy tři ingoty.'],
  ['tools', 'Lepší výstroj', { sci1: 12, sci2: 8 }, ['steel'], [], 'Vrták II, batoh II a skafandr II.', ['drill2', 'jet2', 'suit2']],
  ['home', 'Obytné moduly', { sci1: 12, sci2: 8 }, ['steel'], ['m_hab'], 'Bezpečí na cizích světech.'],
  ['sun', 'Sluneční energie', { sci1: 16, sci2: 12 }, ['steel'], ['m_solar', 'm_battery'], 'Elektřina bez kouře.'],
  ['rocket', 'Raketový program', { sci1: 24, sci2: 20 }, ['tools', 'fluid'], ['m_pad'], 'Cesta na měsíc Selen.', [], ['selen']],
  ['space', 'Meziplanetární lety', { sci2: 24, sci3: 12 }, ['rocket'], [], 'Otevře Kryos a Pyru, skafandr III.', ['suit3'], ['kryos', 'pyra']],
  ['centri', 'Odstředivky', { sci2: 16, sci3: 10 }, ['rocket'], ['m_centri'], 'Helium-3 z měsíčního prachu.'],
  ['cargo', 'Orbitální nákladní doprava', { sci2: 24, sci3: 16 }, ['rocket'], ['m_cata', 'm_receiver'], 'Automatické zásilky mezi planetami.'],
  ['gas', 'Plynové turbíny', { sci2: 20, sci3: 16 }, ['space'], ['m_gas'], '300 kW z metanu.'],
  ['laser', 'Zářiče', { sci2: 24, sci3: 20 }, ['space'], [], 'Vrták III a iontová zbraň.', ['drill3', 'gun2']],
  ['deep', 'Hlubinné světy', { sci3: 24, sci4: 16 }, ['laser'], [], 'Otevře oceánskou Thalassu, skafandr IV a batoh III.', ['suit4', 'jet3'], ['thalassa']],
  ['fusion', 'Jaderná fúze', { sci3: 30, sci4: 24 }, ['deep', 'centri'], ['m_fusion'], 'Tři megawatty z hrsti plazmy.'],
  ['rift', 'Trhlina', { sci3: 40, sci4: 30 }, ['deep'], [], 'Kurz k místu, kde zhasla hvězda.', [], ['void']],
  ['forge', 'Kovárna hvězd', { sci4: 40, sci5: 30 }, ['rift', 'fusion'], ['m_forge'], 'Poslední dílo Stavitelů. Teď je na tobě.', ['starframe', 'starlens', 'starcore']],
].map(([key, name, cost, req, machines, text, recipes = [], planets = []]) => ({ key, name, cost, req, machines, text, recipes, planets }));
const TECH = Object.fromEntries(TECHS.map(t => [t.key, t]));
/** Postupy zamčené výzkumem. Ostatní jsou dostupné, jakmile je na ně stroj nebo suroviny. */
const LOCKED_RECIPES = Object.fromEntries(TECHS.flatMap(t => t.recipes.map(r => [r, t.key])));
