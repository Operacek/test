# Kovárna hvězd

Průzkum šesti planet, továrny a jedno zhaslé slunce. Spustíš dvojklikem na `index.html`, nic se neinstaluje.

## Kde co je

| Soubor | Obsah |
|---|---|
| `js/data.js` | Veškerý obsah: předměty, postupy, stroje, výzkum, planety, tvorové, úkoly |
| `js/world.js` | Planeta: hustota terénu, generátor, kopání, kapaliny |
| `js/gfx.js` | Vykreslování: hladký terén, obloha, světlo, modely, záře |
| `js/factory.js` | Dopravníky, stroje, elektrická síť, výzkum |
| `js/life.js` | Postava, tvorové, střely, částice |
| `js/game.js` | Stav hry, akce hráče, hlavní smyčka, časování snímků |
| `js/ui.js` | Ukazatele, okna, mapy |
| `js/net.js`, `js/links.js` | Společná hra a spojení mezi hráči |
| `js/system.js` | Zvuk, ukládání, start, klávesy |
| `art/` | Hotové obrázky. Vyrábí je `tools/bake.ps1` z 3D modelů v `tools/art` |

## Úprava obsahu

- Nový předmět: řádek v `ITEMS` a model v `tools/art/items.js`. Pak spusť `tools\bake.ps1` (asi minuta).
- Nový stroj: řádek v `MACHINES`, model `m_…` v `tools/art/sprites.js`, postupy v `RECIPES`, odemčení v `TECHS`.
- Pořadí v `TERRAIN` neměň, čísla hornin jsou v uložených hrách.

## Testy

```powershell
powershell -ExecutionPolicy Bypass -File tools\test.ps1
```

Kontrolují mimo jiné, že postup hrou nemá slepou uličku. `tests/input.js` hraje jen myší a klávesnicí, `tests/net.js` zkouší společnou hru dvou oken.
