# Připraví hrdiny od podkladů až do hry. -Blender přepočítá i textury kůže, trvá to pár minut navíc.
param([switch]$Blender, [string]$BlenderExe = "$env:ProgramFiles\Blender Foundation\Blender 5.3\blender.exe")
$m = $PSScriptRoot; $page = Join-Path (Split-Path $m -Parent) 'kovarna-3d\tools\page.ps1'; $still = 'window.STILL=1;'
& $page -Root $m -Page 'prazdna.html' -Script "$m\lide.js" -Out $m -Size '400,300' -Seconds 120
& $page -Root $m -Page 'lide.html' -Script "$m\nastroje\stiny.js" -Out $m -Size '400,300' -Seconds 90 -Pre $still
if ($Blender) {
  & $page -Root $m -Page 'lide.html' -Script "$m\nastroje\vyvoz.js" -Out $m -Size '400,300' -Seconds 90 -Pre $still
  foreach ($s in 'm', 'z') { & $BlenderExe --background --factory-startup --python "$m\blender\kuze.py" -- $m $s 4096 }
}
& "$m\sestav.ps1"; & "$m\do-hry.ps1"
