# Kovárna hvězd

Česká hra z první osoby ve webovém prohlížeči: nekonečná planeta, kopání kamkoli, vlastní ostrov, výroba a Obchodní město. Kreslí se ve WebGL2 bez herního enginu, výpočet krajiny běží v Rustu přeloženém do WebAssembly.

| Složka | Co v ní je |
|---|---|
| `kovarna-3d` | Hlavní 3D hra, na té se pracuje |
| `kovarna-rust` | Jádro v Rustu: krajina, kopání, rostliny, nárazy do země |
| `kovarna-hvezd` | Starší 2D verze. Obsahuje šest planet, továrny a bohatší obsah, který se dá převést do 3D |

## Spuštění

```powershell
powershell -ExecutionPolicy Bypass -File kovarna-3d\tools\serve.ps1
```

Pak otevři http://localhost:8130. Dvojklik na `index.html` nestačí, prohlížeč by nepustil textury.

Pokyny pro vývoj jsou v [AGENTS.md](../AGENTS.md), přehled assetů v [ASSETS.md](../ASSETS.md).