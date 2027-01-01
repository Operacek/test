# Spusti testy hry v Edge bez okna ve dvou soubeznych polovinach. Navratovy kod 0 = vse proslo.
$page = "$PSScriptRoot\page.ps1"; $file = "$(Split-Path $PSScriptRoot -Parent)\tests\tests.js"
$jobs = foreach ($half in 0, 1) { Start-Job { param($page, $file, $half) & $page -Script $file -Pre "window.ONLY=$half;" -Query "?svet=test$half" -Seconds 100 } -ArgumentList $page, $file, $half }
$null = Wait-Job $jobs; $out = $jobs | ForEach-Object { Receive-Job $_ }; $jobs | Remove-Job; $out
if (@($out | Where-Object { $_ -like 'V*ECH*PRO*' }).Count -ne 2) { exit 1 }