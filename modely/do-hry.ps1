# Přenese hrdiny z modelárny do hry: kód do kovarna-3d/js/hrdinove.js, data a textury do kovarna-3d/art/hrdinove.
# Spusť pokaždé, když změníš cokoli v modely/js, lide.json nebo modely/kuze.
$m = $PSScriptRoot; $g = Join-Path (Split-Path $m -Parent) 'kovarna-3d'; $u = New-Object Text.UTF8Encoding $false; $read = { param($n) [IO.File]::ReadAllText("$m\js\$n.js").Replace("`r", '') }
$app = & $read 'app'; $a = $app.IndexOf('// Pleti od nejsvětlejší'); $b = $app.IndexOf('/** Připraví síť, vlasy'); $c = $app.IndexOf('function draw(W, H) {'); if ($a -lt 0 -or $b -lt $a -or $c -lt $b) { throw 'V app.js chybí značky, podle kterých se kód dělí.' }
$core = $app.Substring($a, $c - $a)
# tick() prohlížeče ve hře není potřeba, nahrazuje ho play() z hra.js
$t0 = $core.IndexOf('function tick(dt) {'); $t1 = $core.IndexOf('const dq = (b, out'); $core = $core.Substring(0, $t0) + $core.Substring($t1)
$lib = ('bvh', 'postava', 'pohyby', 'vlasy', 'zbrane', 'fyzika', 'kresli', 'vybava', 'jizda' | ForEach-Object { & $read $_ }) -join "`n"
$out = @"
'use strict';
// Vygenerováno skriptem modely/do-hry.ps1, neupravuj ručně. Zdroj je v modely/js.
const Hrdina = (() => {
$lib
const K = Kresli, M4 = K.M4;
/** Jedna postava s vlastním vzhledem, kostrou a vlasy. Síť, data a textury sdílí všechny. */
const create = ({ gl: gl0, data, mesh, tex: tex0 }) => {
const APP = { sit: mesh };
$core
$(& $read 'hra')
gl = gl0; d = data; tex = tex0; setup();
return { S, play, dress, ready, shadowPass, scenePass, glowPass, get tall() { return p.tall; }, get names() { return p; }, get sukne() { return zakryto ? odev.suk.x : null; }, get odev() { return odev; } };
};
return { create, Sit, Kresli: K, Q, v3, init: (gl, glsl) => { Vybava.init(gl); K.init(gl, glsl); }, Vybava, ZAMERENI, texture: i => K.texture(i), M4, SKINS: null, STYLES: Vlasy.STYLES, ZBRANE };
})();
"@
$out = $out.Replace("SKINS: null", "get SKINS() { return VZHLED.SKINS; }, get HEADS() { return VZHLED.HEADS; }, get HAIRC() { return VZHLED.HAIRC; }, get IRISC() { return VZHLED.IRISC; }")
$lists = $app.Substring($a, $app.IndexOf('const lin = h =>') - $a) + [regex]::Match($app, 'const HEADS = \[[^\]]*\]').Value + ';'
$out = $out.Replace("const K = Kresli, M4 = K.M4;", "const K = Kresli, M4 = K.M4; const VZHLED = (() => { $lists return { SKINS, HAIRC, IRISC, HEADS }; })();")
[IO.File]::WriteAllText("$g\js\hrdinove.js", $out, $u)
$null = New-Item -ItemType Directory -Force "$g\art\hrdinove"; [IO.File]::WriteAllText("$g\art\hrdinove\data.js", 'const HRDINOVE_DATA = ' + [IO.File]::ReadAllText("$m\lide.json") + ';', $u)
$null = New-Item -ItemType Directory -Force "$g\art\vybava"; Copy-Item "$m\vybava\*" "$g\art\vybava" -Force
foreach ($n in 'm2', 'm3', 'z0', 'z3', 'nm', 'nz', 'cm', 'cz') { Copy-Item "$m\kuze\$n.jpg" "$g\art\hrdinove\$n.jpg" -Force }
"hrdinove.js $([math]::Round((Get-Item "$g\js\hrdinove.js").Length / 1KB)) kB, art $([math]::Round((Get-ChildItem "$g\art\hrdinove" | Measure-Object Length -Sum).Sum / 1MB, 1)) MB"
