# Návod pro další AI

Tenhle soubor vysvětluje, co projekt je, jak vznikl, proč je udělaný zrovna takhle a jak na něm pokračovat. Přečti ho celý dřív, než cokoli změníš. Podrobnosti ke kódu hry jsou v [AGENTS.md](AGENTS.md), pravidla vzhledu ve [STYL.md](STYL.md), zdroje modelů a licence v [ASSETS.md](ASSETS.md).

## Co to je

Kovárna hvězd je česká RPG hra v prohlížeči: 56 map, 12 dungeonů, povolání tank, útočník a léčitel, úrovně 1 až 99, vlastní ostrov se stavbou a obchodní město. Kreslí se ve WebGL2 bez herního enginu. Pravidla RPG, krajina a nárazy běží v Rustu přeloženém do WebAssembly.

| Složka | Obsah |
|---|---|
| `kovarna-3d` | Hra. Obyčejné skripty bez sestavování, pořadí načtení určuje `index.html` |
| `kovarna-rust` | Jádro v Rustu. `web.ps1` ho vloží do `kovarna-3d/js/core-wasm.js` |
| `modely` | Modelárna: hrdinové, jejich příprava, prohlížeč a přenos do hry |
| `kovarna-hvezd` | Stará 2D verze, už se na ní nepracuje |

## Spuštění

```powershell
powershell -ExecutionPolicy Bypass -File kovarna-3d\tools\serve.ps1
```

Pak otevři http://localhost:8130. Dvojklik na `index.html` nestačí. Vzhled hrdiny je ve hře pod klávesou **L**.

## Jak s autorem pracovat

- Mluv česky, krátce a bez technických slov. Často diktuje hlasem, takže některá slova přijdou zkomolená.
- **Každý nový model nebo animaci pošli nejdřív k prohlédnutí** jako otočný náhled. Do hry až po schválení.
- Nedívej se mu na obrazovku. Co vidí, poznáš jen z fotek, které sám pošle.
- Jeho notebook padal do modré obrazovky. Autor dovolil používat RTX 5060 (`page.ps1 -Gpu -Flags '--force_high_performance_gpu'`), ale jen krátce, po jednom běhu, a **nikdy, když zrovna hraje**. Jinak kresli procesorem, tedy bez `-Gpu`.
- Aplikaci pro Windows nesestavuj, dokud si o ni neřekne. Hru pro více hráčů teď nechce řešit.
- Dýky ve hře nebudou. Postavy jsou vždy oblečené, nesexualizují se a nenapodobují skutečné osoby.

## Jak vznikli hrdinové

Co se zkusilo a proč se to změnilo:

1. **Postava vymodelovaná matematicky v Rustu** (`kovarna-rust/src/modely`). Zbroj vypadala dobře, obličej jako panenka.
2. **Hlava ze skenu přilepená na tělo** (`modely/hlava.js`, `modely/prohlizec.html`). Autor ji odmítl, nevypadala lidsky. Oba pokusy jsou v repu jen jako historie.
3. **Současné řešení:** jedno souvislé tělo z MakeHuman (CC0), kůže z fotek, pohyby ze záznamů skutečných lidí a vlastní výpočet kostí, vlasů i boje.

### Cesta dat

```
modely/predlohy        MakeHuman síť, ovladače tvaru, kostra, pleti, záznamy pohybu CMU
  └ modely/lide.js     složí muže a ženu, posuvníky, váhy kostí a vyhladí pohyby → lide.json, kuze/*.jpg
     └ nastroje/stiny.js        spočítá zastínění záhybů → doplní lide.json
     └ nastroje/vyvoz.js        vyveze síť pro Blender → blender/m.json, z.json
        └ blender/kuze.py       póry, vrásky a svaly na síti s 856 tisíci body → kuze/n*.jpg, c*.jpg
modely/js/*.js         kód postavy, stejný pro prohlížeč i hru
  ├ sestav.ps1         → hrdinove.html, náhled v jednom souboru ke schválení
  └ do-hry.ps1         → kovarna-3d/js/hrdinove.js a kovarna-3d/art/hrdinove
```

Celé to spustí `modely\priprav.ps1`. Přidej `-Blender`, když se změnil tvar těla a mají se přepočítat textury kůže. Po změně samotného kódu stačí `sestav.ps1` a `do-hry.ps1`. **`kovarna-3d/js/hrdinove.js` neupravuj ručně**, přepíše se.

### Kdo co dělá v `modely/js`

| Soubor | Obsah |
|---|---|
| `bvh.js` | Čtení záznamů pohybu a počítání s natočením (kvaterniony `Q`) |
| `postava.js` | Vyhlazená síť, tvar z ovladačů, kosti, prsty, čtení záznamů, kosti navíc pro zkrucování paží |
| `pohyby.js` | Ručně animovaný stoj, boj, šipka a pád. Paže, nohy a vyhýbání zbraní tělu |
| `vlasy.js` | Vlasy, vousy a obočí vlas po vlasu |
| `fyzika.js` | Fyzika vlasů a pláště |
| `zbrane.js` | Modely zbraní, luk podle natažení, místa pro výstroj |
| `kresli.js` | Shadery. Světlo je buď z ateliéru, nebo ze hry (`HRA`) |
| `app.js` | Prohlížeč a společné jádro. `do-hry.ps1` ho dělí podle komentářů, **značky v něm neměň** |
| `hra.js` | Jen pro hru: vybírá pohyb podle stavu hráče, skládá běh nohou s úderem rukou |

Ve hře to propojuje `kovarna-3d/js/postavy.js`: hráč, družina, nabídka vzhledu a volání z `Gfx.render`. Vzhled se ukládá v `Hero.look`. Když se hrdinové nenačtou, hra kreslí původní postavy z `living.js`.

### Poučení, která stála nejvíc času

- **Třes postavy** dělaly záznamy s 30 snímky za vteřinu spojené rovnými čarami. Pomohlo vyhlazení v čase a kubické čtení. Výšku nad zemí počítej předem pro celý pohyb, ne v každém snímku.
- **„Vykloubené“ ruce** měly tři příčiny: loket přeskakoval mezi dvěma řešeními, předloktí se točilo naráz a palec trčel do strany. Loket teď `pohyby.js` hledá jako polohu s nejmenším napětím v kloubech a pamatuje si předchozí.
- **Bodnutí a zápěstí:** když čepel pokračuje ve směru předloktí, je otočení ruky nejednoznačné. Řeší to dorovnání zápěstí o zbytek úhlu, ne otočení celé ruky.
- **Cíle rukou v klíčích jsou ve světě postavy**, ne vůči trupu. Když se posune pánev dopředu, musí se posunout i ruce.
- **Špička na hrudi** vznikala vyhlazováním látky: síť je tam hustší, takže okolí kleslo a střed zůstal. Než něco vyhladíš, změř výsledek (`nastroje`), nehádej.
- **Vlasy** se lámaly, když je od těla odtlačoval shader. Teď se počítá 104 vodicích pramenů v prostoru hlavy a ostatní je následují.
- **Vlasy prosvítaly**, protože ztenčený konec vlasu spadl do kategorie chmýří.
- Součet vah kostí po zaokrouhlení není přesně 1. Při lineárním míchání výsledek vyděl součtem, jinak je obrys roztřepený.
- **Dívej se na výsledek zblízka a z více úhlů.** Většina chyb, které autor našel, byla na malém obrázku celé postavy neviditelná.

## Kontroly

Hra (každá sada končí `VSE PROSLO`): příkazy jsou v [AGENTS.md](AGENTS.md). `test-rpg.js` losuje svět i souboje, takže občas spadne na dungeonu Hrobka ticha nebo na mapě bez nepřátel. Dělal to i před hrdiny. Pusť ho znovu, a teprve když padá pořád na stejném místě, hledej chybu.

Hrdinové, spouští se přes `kovarna-3d\tools\page.ps1 -Root <celá cesta k modely> -Page lide.html -Pre 'window.STILL=1;'`:

| Skript v `modely/nastroje` | Co ověří |
|---|---|
| `klouby.js` | Rozsah kloubů, trhnutí, průniky zbraní tělem, obě ruce na držadle. Čísla jsou překročení meze |
| `klepani.js` | Třes v milimetrech na snímek. Stoj 0, chůze a běh do 2 až 3 |
| `ovladani.js` | Všechna tlačítka a 126 kombinací postav, zbraní a pohybů |
| `foto.js` | Obrázky z libovolného pohybu, času a úhlu. Zadání je v `window.FOTO`, příklad je v souboru |
| `foto-hra.js` | Totéž přímo ze hry, pouští se nad `kovarna-3d` |
| `foto-pohyb.js` | Pohyb ve hře snímek po snímku z boku: běh, úskoky, údery, skok |
| `plynulost-hry.js` | Změří ve hře, jestli tělo mezi dvěma snímky neposkočí |

## Co není hotové

1. Zápěstí se při nejprudších švizích ohne víc, než je běžné, hlavně levé u kladiva.
2. Plynulost na skutečné grafické kartě nikdo neměřil. Hrdina má přes 100 tisíc trojúhelníků a desítky tisíc vlasů, pro slabší karty bude potřeba úsporná verze.
3. Hrdinové chodí ve spodním prádle. Další krok je **zbroj jako samostatné kusy** připnuté na místa `MISTA` v `zbrane.js`, s vlastní fyzikou, a propojení s výbavou ve hře.
4. Zbojníci, čarodějky a lidé ve městě jsou ještě staré modely z `living.js`.
5. Potom podle plánu ve `STYL.md`: další lidé, děti jako obyvatelé světa, zvířata, zombie, příšery, bossové a prostředí.
6. Převod zbytku hry do Rustu. V Rustu je krajina, nárazy a pravidla RPG, vykreslování a nabídky jsou v JavaScriptu.
7. Autor zvažoval Unreal Engine 5, zatím se nerozhodl.

## Pohyb ve hře

Autor chce akční pohyb jako v Guild Wars 2. Chování je na třech místech:

- `kovarna-3d/js/mounty.js`, objekt `Beh`: rychlost pěšky. Běh 5,2 m/s, po třech vteřinách rovně 5,9 m/s („tempo“), Shift 7,6 m/s na sedm vteřin výdrže. Autor chce pěšky pomalejší pohyb, rychlost mají dávat mounti. `sim.js` řeší rozběh, nárazy a trysky.
- `kovarna-3d/js/rpg.js`: úskok `dodge()`, výpad k nepříteli `lunge()`, zpoždění čísel zranění do chvíle zásahu a dojezd kamery ve `view()`.
- `modely/js/hra.js`: samotná animace. `SEG` jsou úseky úderů s okamžikem zásahu, `whip()` jejich zrychlení, `ROLL` kotoul, `BACK` odskok vzad, `tilt()` náklon a `stride()` délka kroku. Po úpravě pusť `do-hry.ps1`.

Každé přepnutí pohybu musí mít přechod (`snapCut` nebo `fade`), jinak tělo v jednom snímku škubne. Hlídá to `plynulost-hry.js`.

## Mounti

Kůň (pozemní, má ho každý od začátku) a Hvězdná sova (létající, 25 000 zlata od úrovně 20). V nasedne a sesedne, N otevře Jízdárnu.

- **Modely:** `modely/blender/mounty/kun.py` a `sova.py` vyrobí `kovarna-3d/art/mounty/*.gz`, každý asi za 20 vteřin. Proporce vycházejí ze skutečných zvířat (kostra a boční fotky teplokrevníka, výr velký v letu i na zemi, prohlížené na Wikimedia Commons). Při dalším zvířeti si nejdřív najdi předlohu a změř ji:
  `blender -b --factory-startup --python modely\blender\mounty\kun.py -- <celá cesta ke složce modely>`. Tělo je součet hladkých tvarů v mřížce vzdáleností (`zaklad.py`), sedlo vzniká odsazením od hřbetu, takže vždycky sedí. Sova má přes čtyři tisíce samostatných per, každé patří k jednomu místu na těle nebo ke dvěma ze šesti vějířových kostí křídla.
- **Barvy nejsou v textuře.** Body nesou jen masky (tmavé konce, odznaky, světlé břicho, záře) a barvu skládá shader podle `VZHLEDY` v `zvirata.js`.
- **Srst** jsou vrstvy chlupů nad kůží (`srst` v `zvirata.js`, počet `Zvirata.nast.vrstev`), z dálky se vypnou. **Hříva, ohon a střapce** jsou tisíce vlasů na 79 vodicích pramenech. Prameny vyváží `kun.py` (`ZINE`), vlasy vznikají při načtení (`ziniSit`) a fyziku počítá třída `Zine`. Po napnutí pramene se musí opravit i rychlost, jinak se ohon sám kroutí.
- **Peří** má obrys v síti, ne v průhlednosti. Materiál 7 jsou krycí pera, 10 letky s pruhy, rub letek vybarví shader světle.
- **Pohyby jsou počítané, ne nahrané:** `kun.js` má čtyři chody s dobou dopadu každé nohy a klouby dopočítá ke kopytu, takže kopyta nekloužou. `sova.js` skládá mávání, střemhlavý let, brzdu, chůzi a složená křídla.
- **Jezdec:** zvíře předá míry metodou `jezdec()`, postoj, nasedání, otěže a třmeny počítá `modely/js/jizda.js` (po úpravě pusť `do-hry.ps1`). Postava se kreslí v soustavě sedla. Sukně a róby odtlačují válce `telo`, jinak by látka prošla zvířetem.
- **Let** je v `Mounty.letKrok`: pohled řídí směr, výška a rychlost se přelévají, máchnutí stojí „vítr“. Názvy, čísla, vybrání z pádu i pírka jsou naše vlastní. Nepřebírej jména, ikony ani přesné hodnoty z jiných her.
- **Prohlížení:** `http://localhost:8130/tools/nahled-mountu.html` ukáže obě zvířata, zbarvení a všechny pohyby i s jezdcem.

## Zbroje a zbraně sedmi zaměření

Hráč si vybírá ze sedmi zaměření: válečník, paladin, mág, čaroděj, vyvolávač, lučištník a druid. Každé má vlastní set a zbraně.

| Kde | Co tam je |
|---|---|
| `modely/blender/vybava/zaklad.py` | Dílna: tvary (`plat`, `tah`, `soustruh`, `cepel`), materiály (`material`), zapečení textur a vývoz |
| `modely/blender/vybava/zbrane.py` | Jedna funkce na každou zbraň |
| `modely/blender/vybava/zbroje.py` | Třída `Dilna` se základními díly zbroje (hrud, nárameník, přilba, sukně), měření těla |
| `modely/vybava/` | Výsledek: `.bin` síť a tři textury `.webp` (barva, reliéf, stín + drsnost + kov) |
| `modely/js/vybava.js` | Načtení, kreslení, fyzika sukní, seznam `ZAMERENI` a zbraní |
| `kovarna-3d/js/rpg.js` | `SPECS`: role, popis a názvy dovedností |

Postup při změně (Blender 5.3, grafika RTX):

```powershell
blender -b --factory-startup --python modely\blender\vybava\zbrane.py -- <složka modely> nahled mag_hul
blender -b --factory-startup --python modely\blender\vybava\zbrane.py -- <složka modely> zapec mag_hul
blender -b --factory-startup --python modely\blender\vybava\sety.py -- <složka modely> nahled mag:3,7 m z
modely\do-hry.ps1
```

`sety.py` potřebuje těla z `nastroje/vyvoz-telo.js` (soubory `blender/telo_m.json` a `telo_z.json` v gitu nejsou). `okno.py` otevře živé okno Blenderu, které si samo načítá `ukazka.blend`.

Co se osvědčilo:

- Zbroj se tvaruje podle změřeného těla, proto jeden předpis sedí muži i ženě. Počet bodů musí být u obou stejný, počty dílů proto nikdy nepočítej z výšky postavy.
- Levá polovina se modeluje, pravá se ve hře zrcadlí a sdílí texturu.
- Kůže pod zbrojí se nekreslí (`zakryto`), jinak při pohybu prosvítá.
- Díl naruby se zapeče černý. `zapec` takové díly vypíše jako `tmave dily`; svítící krystaly a vnitřky v seznamu nevadí.
- Autor nechce nic, co připomíná konkrétní předmět z jiné hry. Hůl s beraní lebkou odmítl kvůli podobnosti s World of Warcraft.
- Snímky zblízka dělá `nastroje/foto-vybava.js`, pohyb `nastroje/foto-pohyb.js`.

## 140 setů, kusy zbroje a Zrcadlo podob

Každé zaměření má 20 setů a každý set osm samostatných kusů: helma, nárameníky, hruď, náramky, rukavice, opasek, kalhoty, boty. Každý kus jde nosit s čímkoli.

| Kde | Co tam je |
|---|---|
| `modely/blender/vybava/recepty.py` | Jména, kovy, barvy, záře a velikost všech setů. Pořadí = úroveň |
| `modely/blender/vybava/strihy.py` | Tvary všech kusů. `HELMY` a `RAMENA` přidělují tvar ručně, `rozdel()` zbytek tak, aby dva sety měly nejvýš jeden další prvek společný |
| `modely/blender/vybava/krejci.py` | Základ jednotlivých kusů, zapečení a vývoz jednoho setu |
| `modely/blender/vybava/sety.py` | Spouštění: `prehled`, `zkouska` (postaví vše a vypíše chyby), `nahled`, `zapec` |
| `kovarna-3d/art/vybava/set_<zaměření>_<číslo>` | Výsledek: `.gz` síť a tři textury |
| `kovarna-3d/js/zrcadlo.js` | Co je na postavě vidět, sbírka podob, Zrcadlník ve městě, zkušební režim (F2) |
| `kovarna-3d/js/sety.js` | Jména a barvy pro nabídky, vygenerováno z `recepty.py` |

- Autor chce, aby **každý set byl opravdu jiný**. Nový tvar přidej do `strihy.py` a v jednom zaměření nikdy neopakuj helmu ani nárameníky.
- Kouzelníci mají na mužském těle bundu, kabát nebo tuniku s kalhotami, na ženském róbu. Díly jen pro jedno pohlaví mají `s.pohl = 'm'` nebo `'z'`.
- Podobu předmětu určuje `Podoba.kusu()` z jeho úrovně. Zrcadlo podob mění jen vzhled: podobu odemkne získaný předmět, platí pro jedno zaměření, stojí zlato, schovat kus je zdarma.
- Další záložka zkušebního režimu je jeden řádek v `Ladeni.zalozky`.
- Všechny sety vyrobíš příkazem `sety.py -- <složka modely> zapec valecnik paladin mag carodej vyvolavac lucistrelec druid /znovu`, trvá to asi půl hodiny, ve třech souběžných dávkách kolem deseti minut.

## Předměty z databáze (`items`)

Tabulky navrhlo Perplexity, do hry je zapojuje `items/bridge.js`:

- Všechno leží v jednom batohu `Game.player.inv`. Zbraně a zbroj jdou rovnou do výbavy, kterou počítá Rust (`rpg_add`). Sílu určuje úroveň a vzácnost, sloupce `attack` a `armor` jsou zatím orientační.
- Kořist padá z nepřátel (`Veci.korist`). Nejde koupit, jinak by se na výrobě dalo vydělávat bez hraní.
- Suroviny `m_*` se dělají v dílně z věcí, které ve hře už byly: z rudy drť, z ní ingot a slitina.
- Výroba jde jen v dílně na ostrově, obchod jen ve městě. Platí se zlatem. Zdarma rozdává předměty jen zkušební režim (F2).
- Lektvary síly, rychlosti a odolnosti počítá Rust (`rpg_drink`).
- Bydlení, dekorace, sedla a mazlíčci jsou zatím jen do sbírky. Čekají na stavění domů.
- Vaky (`items/db/bags.js`) zvětšují místo na výbavu: základ 60, nejvýš čtyři vaky v `Home.data.vaky`. Rust se to dozví přes `rpg_room`.
- Zbraň a štít se na postavě kreslí, jen když jsou nasazené (`Podoba.zbrane()`).
