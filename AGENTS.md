# Pokyny pro vývojáře a AI

Hra je česky, stejně tak komentáře a texty. S autorem mluv česky a jednoduše. Začni souborem [NAVOD-PRO-AI.md](NAVOD-PRO-AI.md), vysvětluje celý projekt a jak vznikl.

## Co autor chce

- Realistický vzhled ve full HD, pocit otevřeného světa jako No Man's Sky, později MMO s ekonomikou jako EVE Online.
- Každý hráč má vlastní ostrov, kam nikdo cizí nesmí, pokud ho hráč nepozve. Obchodní město je společné.
- Mikrotransakce hlavně kosmetické, s malými výhodami. Platby zapojené nejsou, hvězdný prach se získává jen hraním.
- Cílový jazyk je Rust, aby hra šla vydat jako program pro Windows. Převádí se postupně a webová verze musí pořád fungovat.
- **Aplikaci pro Windows nesestavuj, dokud si o ni autor neřekne.**
- Autorův notebook padal do modré obrazovky. Testy pouštěj procesorem (výchozí chování `page.ps1`). Náhledy smí na RTX 5060 přes `-Gpu`, ale krátce, po jednom a nikdy, když autor zrovna hraje.

## Větve na GitHubu

- `main` je hlavní hra. **Nikdy do ní neukládej sám.** Slučuje se do ní, až když to autor výslovně napíše.
- `claude-edit`: sem Claude ukládá každou svou hotovou úpravu.
- `perplexity-edit`: sem ukládá úpravy Perplexity. Jeden pomocník nesahá do větve druhého.
- `gemini-edit`: sem ukládá úpravy Gemini. Vznikla z `main`.
- Před novou prací si do své větve stáhni aktuální `main`.

## Soubory 3D hry (`kovarna-3d/js`)

Obyčejné skripty bez sestavování. Pořadí načtení určuje `index.html`.

| Soubor | Obsah |
|---|---|
| `core.js` | Matematika, šum, náhoda ze semínka |
| `../data/*.js` | Předměty, terén, recepty, stroje, výzkum, planety, tvorové a příběh. Vzniklo rozřezáním původního `data.js` |
| `../items` | Databáze 719 předmětů: tabulky v `db/`, načítač `items.js`, zapojení do batohu, kořisti, výroby a trhu `bridge.js` (objekt `Veci`) |
| `world.js` | Výška krajiny, osady, rostliny. Vše ze semínka, ukládají se jen změny |
| `voxel.js` | Kopání: čtverce 16 × 16 m, které se při prvním kopnutí převedou na objem |
| `models.js` | Modely skládané z jednoduchých těles |
| `rust.js`, `core-wasm.js` | Napojení jádra v Rustu. `core-wasm.js` je vygenerovaný |
| `render.js` | Celé vykreslování a shadery |
| `sim.js` | Pohyb, nárazy, těžba |
| `life.js` | Zvířata a skener |
| `home.js` | Ostrov: stavba, naleziště, výroba, přenos mezi světy |
| `pieces.js` | Obsah ostrova: díly, povrchy, vylepšení a jejich modely |
| `skins.js` | Vzhledy výstroje a obrázky dílů do nabídek |
| `baked.js`, `art/models.js`, `mod/` | Skutečné modely z Poly Haven a jejich textury, vyrábí je `tools/pack-models.js` |
| `planets.js` | Pět dalších planet, výstroj, dovednosti, počasí, vraky, mazlíčci |
| `market.js` | Ceny, příkazy, aukce, zakázky |
| `goals.js` | Cíle, skládají se samy z obsahu hry |
| `town.js` | Obchodní město, obchodníci, atrakce |
| `ui.js`, `pages.js` | Ukazatele, batoh, menu a velké nabídky |
| `living.js`, `rpg.js`, `hud.js`, `maps.js` | Původní živé modely, most k pravidlům RPG v Rustu, ukazatele a mapy s dungeony |
| `hrdinove.js`, `art/hrdinove` | Hráčova postava. **Vygenerované** skriptem `modely/do-hry.ps1` |
| `postavy.js` | Zapojení hrdinů: hráč, družina, nabídka vzhledu (klávesa L) |
| `sety.js`, `zrcadlo.js` | Jména 140 setů, kusy zbroje na postavě, sbírka podob, Zrcadlník ve městě a zkušební režim (F2). Výroba setů viz `NAVOD-PRO-AI.md` |
| `zvirata.js`, `kun.js`, `sova.js` | Jezdecká zvířata: načtení modelu, kostra, shader srsti a peří, zbarvení, pohyby koně a sovy |
| `mounty.js` | Nasedání (V), jízda, let, vítr a dech, světelná pírka, vylepšení, okno Jízdárna (N) a rychlost běhu pěšky (`Beh`) |
| `ikony.js` | Ikony zbroje z 3D modelů, atlasy v `art/ikony`. Vyrábí je `tools/pec-ikony.js`, po změně modelu setu je potřeba upéct znovu |
| `../css` | `base.css` a `game.css` rozložení, `theme.css` barvy a písmo, `prvky.css` ikony, Jízdárna a opravy, které musí platit nad každým vzhledem. Při změně vzhledu měň jen `theme.css` a z `index.html` nic neodebírej. Písmo musí umět češtinu |
| `ladeni.js` | Zkušební režim (F2): záložky na zkoušení celé hry |
| `main.js` | Úkoly, zvuk, ukládání, smyčka, klávesy |

## Jak přidat obsah

- **Stavební díl:** řádek v `PIECES` a model `b_<klíč>` v `pieces.js`. Nabídka, obrázek i deset cílů vzniknou samy.
- **Povrch:** řádek ve `FINISHES`. Čísla materiálů: 6 kůra, 7 balvan, 8 beton, 9 kov, 10 látka a srst, 11 list, 12 prkna, 13 lak, 14 zlato, 15 model s vlastní texturou.
- **Planeta:** řádek `planet(...)` v `planets.js`. Tvar počítá stejné jádro, takže se v Rustu nic nemění.
- **Skutečný model dílu:** viz `ASSETS.md`.
- **Recept nebo surovina:** `RECIPE` v `data/recepty.js` a `ITEMS` v `data/predmety.js`. Cena na trhu se spočítá ze surovin.
- **Zbraň, výstroj, lektvar, jídlo, bydlení:** jeden řádek v tabulce `items/db/`. Katalog, výroba i obchod vzniknou samy. Hotové `id` už neměň, podle něj se pozná kus v uložené hře.
- **Zbarvení mounta:** řádek ve `VZHLEDY` v `zvirata.js`. **Nový mount:** model v `modely/blender/mounty`, pohyby jako `kun.js`, řádek v `MOUNTI` a větev v `Mounty.krok`.
- **Kus zbroje:** patří napořád k jednomu setu, zápis je v `Home.data.sady` a čte ho `Podoba.set(předmět)`. Konkrétní kus přidá `Podoba.pridej('mag_14', 'helma')`. Ikony jednoho zaměření upeče `kovarna-3d\tools\page.ps1 -Page tools/pekac-ikon.html -Script kovarna-3d\tools\pec-ikony.js -Seconds 900 -Pre 'window.ZAM="mag";'` (asi pět minut na procesoru).
- **Obchodník nebo atrakce:** `TRADERS` nebo `Town.init()` a metoda se jménem v `act`.

- **Zkušební režim:** každou novou věc přidej i do F2 (`ladeni.js`), pokud to dává smysl. Autor ho chce mít vždy úplný. Seznamy se skládají z dat hry, úplnost hlídá `tools/test-ladeni.js`.

## Na co si dát pozor
- Zbraně a zbroj nikdy nedávej mezi suroviny (`player.inv`), patří do výbavy přes `Veci.prijmi()`. Z batohu se neprodává, jen u obchodníka (`UI.uNpc`) a v aukci.
- Testy a servery po použití vypni a nespouštěj je zbytečně.

- Krajina v `world.js`, `voxel.js` a v Rustu musí dávat **stejné výsledky**. Změníš-li jedno, změň i druhé a pusť `test-rust.js`.
- Pořadí a počet náhodných čísel v `World.grow` neměň, čísla vytěžených věcí jsou v uložených hrách.
- Nové pole v uložení přidej do `Home.fresh()`, staré hry ho pak dostanou samy přes `Home.load()`.
- Vrchol modelu má 14 čísel: poloha 3, směr 3, barva 3, odstín + 2 × materiál, záře, vlání, fáze nohy, kov.
- Paměť jádra se může zvětšit. Nejdřív si vezmi adresu, teprve potom sáhni na `memory.buffer`.
- `data:` obrázky v nabídkách obsahují náhodný text. Při hledání slova `NaN` je nejdřív odstraň.

## Testy

Potřebují jen Microsoft Edge ve Windows. Každý běží do minuty a končí řádkem `VSE PROSLO`.

```powershell
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tools\test.js -Pre 'window.PART=1;'
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tools\test.js -Pre 'window.PART=2;'
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tools\test-town.js
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tools\test-planets.js
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tools\test-warp.js
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tools\test-rust.js
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tools\test-ladeni.js -Seconds 105
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tools\test-mounty.js -Seconds 110
kovarna-3d\tools\page.ps1 -Script kovarna-3d\items\test-items.js -Seconds 110
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tests-ui\test-ui.js
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tests-ui\test-vzhled.js
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tests-ui\test-ikony.js -Seconds 100
kovarna-3d\tools\page.ps1 -Script kovarna-3d\tools\test-rpg.js -Seconds 200
```

## Rust

```powershell
rustup target add wasm32-unknown-unknown
cargo test --release --manifest-path kovarna-rust\Cargo.toml
kovarna-rust\web.ps1
```

`web.ps1` přeloží jádro a vloží ho do `kovarna-3d/js/core-wasm.js`. Když se WebAssembly nespustí, hra počítá dál v JavaScriptu.

## Co zbývá

1. Převést do Rustu pohyb, ostrov, zvířata a nakonec grafiku. Dnes Rust počítá krajinu, kopání, rostliny, nárazy do země a pravidla RPG.
2. Zbroj jako samostatné kusy na hrdiny, potom noví nepřátelé, lidé ve městě a zvířata ve stejné kvalitě.
3. Plynulost na skutečné grafické kartě nikdo neměřil, testy kreslí procesor.
4. Hra pro více hráčů. Autor ji teď **nechce řešit**, nezačínej s ní bez domluvy. Obchod ve městě zatím obstarávají postavy řízené hrou.