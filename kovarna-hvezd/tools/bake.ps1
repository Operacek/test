# Vyrenderuje ze 3D modelu v tools\art obrazky, ktere jeste nejsou hotove. S -All vsechny znovu (dlouho).
# Kresli procesor a jen jeden arch naraz, aby se nepretizil ovladac grafiky, kdyz zrovna bezi hra.
param([switch]$All)
$page = "$PSScriptRoot\page.ps1"; $art = "$PSScriptRoot\art"; $query = if ($All) { '?vse=1' } else { '' }
foreach ($what in 'bake-items', 'bake-sprites') { & $page -Page 'tools/art/index.html' -Script "$art\$what.js" -Query $query -Seconds 550 }
# Kopie obrazku ve skriptu pro spusteni primo ze slozky.
$root = Split-Path $PSScriptRoot -Parent; $js = "'use strict';`nwindow.ART_DATA = {`n"
foreach ($f in 'sprites', 'sprites_n', 'items') { $js += "  'art/$f.webp': 'data:image/webp;base64,$([Convert]::ToBase64String([IO.File]::ReadAllBytes("$root\art\$f.webp")))',`n" }
[IO.File]::WriteAllText("$root\art\data.js", $js + "};`n", (New-Object Text.UTF8Encoding $false))