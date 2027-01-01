# Assety

## Co je ve hře

### Textury

Z [Poly Haven](https://polyhaven.com), licence CC0: smí se použít i v placené hře a autora není nutné uvádět. Originály v rozlišení 1K leží v `kovarna-3d/tools/src-textures`, ke každé patří barva (`-d`), směr povrchu (`-n`) a drsnost (`-a`, zelený kanál).

| Vrstva | Textura | Kde se používá |
|---|---|---|
| 0 | [leafy_grass](https://polyhaven.com/a/leafy_grass) | tráva |
| 1 | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) | suchá tráva a lesní půda |
| 2 | [brown_mud_03](https://polyhaven.com/a/brown_mud_03) | hlína |
| 3 | [rock_face_03](https://polyhaven.com/a/rock_face_03) | skály a stěny jeskyní |
| 4 | [coast_sand_01](https://polyhaven.com/a/coast_sand_01) | písek |
| 5 | [snow_02](https://polyhaven.com/a/snow_02) | sníh |
| 6 | [bark_brown_02](https://polyhaven.com/a/bark_brown_02) | kůra |
| 7 | [rock_boulder_dry](https://polyhaven.com/a/rock_boulder_dry) | kameny a rudné žíly |
| 8 | [concrete_wall_007](https://polyhaven.com/a/concrete_wall_007) | stavby a náměstí |
| 9 | [metal_plate_02](https://polyhaven.com/a/metal_plate_02) | kov a nástroj |
| 10 | [wood_planks_grey](https://polyhaven.com/a/wood_planks_grey) | dřevo |

### Ostatní

- **Ikony předmětů** (`kovarna-3d/art/items.webp`): vlastní, vyrábí je `kovarna-hvezd/tools/bake.ps1`.
- **Modely** postav, zvířat, rostlin a staveb: vlastní, skládá je kód v `models.js`, `pieces.js` a `town.js`.
- **Zvuky a hudba**: vlastní, počítá je `Sound` v `main.js`. Žádné zvukové soubory hra nemá.
- **Písmo** [Barlow](https://fonts.google.com/specimen/Barlow): licence OFL, načítá se z Google Fonts.

## Jak přidat texturu

1. Ulož tři obrázky 1K do `kovarna-3d/tools/src-textures` jako `nazev-d.jpg`, `nazev-n.jpg` (směr ve verzi GL) a `nazev-a.jpg` (soubor ARM).
2. Připiš název na konec seznamu v `kovarna-3d/tools/pack-textures.js`.
3. Spusť `kovarna-3d\tools\page.ps1 -Page tools/blank.html -Script kovarna-3d\tools\pack-textures.js`. Vypíše průměrné barvy.
4. V `render.js` zvětši počet vrstev z 11 a doplň průměrnou barvu do `MEAN`.
5. Doplň název do `kovarna-3d/tex/LICENCE.txt` a do tabulky výš.

## Co stáhnout dál

Seřazeno podle toho, co nejvíc pomůže vzhledu. U každého souboru si před použitím ověř licenci, nejlepší je CC0.

| Co | K čemu | Kde hledat |
|---|---|---|
| Postava s kostrou a pohyby: stání, chůze, běh, skok, mávání | hráč, obchodníci, obyvatelé města | [Quaternius](https://quaternius.com), [Mixamo](https://www.mixamo.com) |
| Čtyřnohá zvířata s pohyby | Mechovec, Dlouhokrk, Skokan | [Quaternius](https://quaternius.com), [Sketchfab](https://sketchfab.com) s filtrem CC0 |
| Ptáci s máváním křídel | Skřelout | [Sketchfab](https://sketchfab.com) s filtrem CC0 |
| Stromy, keře, kapradiny a trsy trávy s průhledným listím | krajina | [Poly Haven](https://polyhaven.com/models) |
| Skály a balvany ve třech velikostech | krajina, rudné žíly | [Poly Haven](https://polyhaven.com/models) |
| Nábytek, sudy, bedny, lampy | ostrov a město | [Poly Haven](https://polyhaven.com/models), [Kenney](https://kenney.nl) |
| Stroje a potrubí | dílna, pec, naleziště | [Kenney](https://kenney.nl), [Quaternius](https://quaternius.com) |
| Textury: dlažba, cihly, střešní tašky, látka, kůže, rez | stavby a povrchy | [Poly Haven](https://polyhaven.com/textures), [ambientCG](https://ambientcg.com) |
| Zvuky: kroky po trávě, kameni a dřevě, vrták, trysky, vítr, moře, ptáci | celá hra | [Freesound](https://freesound.org) s filtrem CC0 |
| Hudba: klidná na průzkum, veselá do města | celá hra | [OpenGameArt](https://opengameart.org) s filtrem CC0 |

Modely stahuj ve formátu **glTF (.glb)**, zvířata a postavy zhruba do 15 tisíc trojúhelníků, rostliny do 5 tisíc. Hra zatím soubory glTF číst neumí, je potřeba dopsat načítání do tříd `Mesh` a `Herd` a pro pohyby přidat kostru do shaderu `PROP_VS`.