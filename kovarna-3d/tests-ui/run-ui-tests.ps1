# Spustí testy rozhraní v Microsoft Edge bez GPU (stejně jako ostatní testy v projektu).
$root = Split-Path -Parent $PSScriptRoot
& "$root\tools\page.ps1" -Script "$PSScriptRoot\test-ui.js"
