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

### Modely

Také z Poly Haven, licence CC0. Originály leží v `kovarna-3d/tools/src-models`.

| Díl ve hře | Model |
|---|---|
| Sud, bedna, židle, stůl | [wine_barrel_01](https://polyhaven.com/a/wine_barrel_01), [wooden_crate_02](https://polyhaven.com/a/wooden_crate_02), [painted_wooden_chair_01](https://polyhaven.com/a/painted_wooden_chair_01), [WoodenTable_01](https://polyhaven.com/a/WoodenTable_01) |
| Pohovka, křeslo, postel, knihovna | [Sofa_01](https://polyhaven.com/a/Sofa_01), [ArmChair_01](https://polyhaven.com/a/ArmChair_01), [vintage_day_bed](https://polyhaven.com/a/vintage_day_bed), [wooden_bookshelf_worn](https://polyhaven.com/a/wooden_bookshelf_worn) |
| Televize, komoda, lucerna, ohniště | [Television_01](https://polyhaven.com/a/Television_01), [painted_wooden_cabinet](https://polyhaven.com/a/painted_wooden_cabinet), [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01), [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| Lavice, piknikový stůl, truhlík, rostlina | [painted_wooden_bench](https://polyhaven.com/a/painted_wooden_bench), [wooden_picnic_table](https://polyhaven.com/a/wooden_picnic_table), [planter_box_01](https://polyhaven.com/a/planter_box_01), [potted_plant_04](https://polyhaven.com/a/potted_plant_04) |
| Kachna, kočka, žralok, velryba | [rubber_duck_toy](https://polyhaven.com/a/rubber_duck_toy), [concrete_cat_statue](https://polyhaven.com/a/concrete_cat_statue), [bronze_shark_statue](https://polyhaven.com/a/bronze_shark_statue), [bronze_whale_statue](https://polyhaven.com/a/bronze_whale_statue) |

### Lidé, zvířata a skeny

| Co | Zdroj | Licence |
|---|---|---|
| Zvířata ve hře | [Fur Loop](https://github.com/offbyone1/fur-loop) | CC0 |
| Lidé ve hře | [VALID](https://github.com/c-frame/valid-avatars-glb), Tiffany Do | MIT |
| Stromy, keře, kámen | Poly Haven: island_tree_02, fir_sapling, shrub_03, shrub_sorrel_01, rock_09 | CC0 |
| Obličej návrhu hrdiny (modely/hrdina.html, zatím mimo hru) | Infinite, 3D Head Scan by Lee Perry-Smith, www.ir-ltd.net | CC BY 3.0, autora je nutné uvést |

### Ostatní

- **Ikony předmětů** (`kovarna-3d/art/items.webp`): vlastní, vyrábí je `kovarna-hvezd/tools/bake.ps1`.
- **Ostatní modely** (postavy, zvířata, rostliny, stavby): vlastní, skládá je kód v `models.js`, `pieces.js` a `town.js`.
- **Zvuky a hudba**: vlastní, počítá je `Sound` v `main.js`. Žádné zvukové soubory hra nemá.
- **Písmo** [Barlow](https://fonts.google.com/specimen/Barlow): licence OFL, načítá se z Google Fonts.

## Jak přidat texturu

1. Ulož tři obrázky 1K do `kovarna-3d/tools/src-textures` jako `nazev-d.jpg`, `nazev-n.jpg` (směr ve verzi GL) a `nazev-a.jpg` (soubor ARM).
2. Připiš název na konec seznamu v `kovarna-3d/tools/pack-textures.js`.
3. Spusť `kovarna-3d\tools\page.ps1 -Page tools/blank.html -Script kovarna-3d\tools\pack-textures.js`. Vypíše průměrné barvy.
4. V `render.js` zvětši počet vrstev z 11 a doplň průměrnou barvu do `MEAN`.
5. Doplň název do `kovarna-3d/tex/LICENCE.txt` a do tabulky výš.

## Jak přidat model

1. Stáhni glTF v rozlišení 1K do `kovarna-3d/tools/src-models/<název>` i se souborem `.bin` a barevnou texturou. Vyber model do 12 tisíc trojúhelníků.
2. Přidej řádek do `LIST` v `kovarna-3d/tools/pack-models.js`: složka, klíč dílu, největší rozměr, otočení.
3. Spusť `kovarna-3d\tools\page.ps1 -Page tools/blank.html -Script kovarna-3d\tools\pack-models.js`.
4. Nový díl zapiš do `PIECES` v `baked.js`. Kvádr pro nárazy se doplní sám.

## Co stáhnout dál

Seřazeno podle toho, co nejvíc pomůže vzhledu. U každého souboru si před použitím ověř licenci, nejlepší je CC0.

| Co | K čemu | Kde hledat |
|---|---|---|
| Postava s kostrou a pohyby: stání, chůze, běh, skok, mávání | hráč, obchodníci, obyvatelé města | [Quaternius](https://quaternius.com), [Mixamo](https://www.mixamo.com) |
| Čtyřnohá zvířata s pohyby | Mechovec, Dlouhokrk, Skokan | [Quaternius](https://quaternius.com), [Sketchfab](https://sketchfab.com) s filtrem CC0 |
| Ptáci s máváním křídel | Skřelout | [Sketchfab](https://sketchfab.com) s filtrem CC0 |
| Stromy, keře, kapradiny a trsy trávy s průhledným listím | krajina | [Poly Haven](https://polyhaven.com/models) |
| Skály a balvany ve třech velikostech | krajina, rudné žíly | [Poly Haven](https://polyhaven.com/models) |
| Stroje a potrubí | dílna, pec, naleziště | [Kenney](https://kenney.nl), [Quaternius](https://quaternius.com) |
| Textury: dlažba, cihly, střešní tašky, látka, kůže, rez | stavby a povrchy | [Poly Haven](https://polyhaven.com/textures), [ambientCG](https://ambientcg.com) |
| Zvuky: kroky po trávě, kameni a dřevě, vrták, trysky, vítr, moře, ptáci | celá hra | [Freesound](https://freesound.org) s filtrem CC0 |
| Hudba: klidná na průzkum, veselá do města | celá hra | [OpenGameArt](https://opengameart.org) s filtrem CC0 |

Modely stahuj ve formátu **glTF (.glb)**, zvířata a postavy zhruba do 15 tisíc trojúhelníků, rostliny do 5 tisíc. Nehybné modely převede `pack-models.js`. Pro postavy a zvířata s pohybem je potřeba dopsat kostru do třídy `Herd` a shaderu `PROP_VS`.

## Hrdinové (muž a žena)

| Co | Zdroj | Licence |
|---|---|---|
| Tělo, ovladače tvaru, kostra | [MakeHuman](https://github.com/makehumancommunity/makehuman) a mpfb2 | CC0 |
| Textury pleti | MakeHuman skins01 a skins02 | CC0 |
| Pohyby | [CMU Motion Capture Database](http://mocap.cs.cmu.edu), převod una-dinosauria/cmu-mocap | volné použití |
| Póry, vrásky a svaly | `modely/blender/kuze.py` v Blenderu 5.3 | vlastní |

Postup: `modely/lide.js` připraví data, `modely/blender/kuze.py` textury, `modely/sestav.ps1` složí `hrdinove.html`.
