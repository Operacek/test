# Složí prohlížeč hrdinů do jediného souboru hrdinove.html (funguje bez internetu i bez serveru).
$root = $PSScriptRoot; $u = New-Object Text.UTF8Encoding $false
$h = [IO.File]::ReadAllText("$root\lide.html")
$ms = New-Object IO.MemoryStream; $z = New-Object IO.Compression.GZipStream($ms, [IO.Compression.CompressionLevel]::Optimal, $true); $b = [IO.File]::ReadAllBytes("$root\lide.json"); $z.Write($b, 0, $b.Length); $z.Dispose()
$d = '<script id="data" type="text/plain">' + [Convert]::ToBase64String($ms.ToArray()) + "</script>`n<script>const KUZE={"
foreach ($n in 'm0','m1','m2','m3','z0','z1','z2','z3','nm','nz','cm','cz') { $d += "$n`:'data:image/jpeg;base64," + [Convert]::ToBase64String([IO.File]::ReadAllBytes("$root\kuze\$n.jpg")) + "'," }
$h = $h.Replace('<!--DATA-->', $d + "};window.KUZE=KUZE;</script>")
foreach ($n in 'bvh','postava','pohyby','vlasy','zbrane','fyzika','kresli','app') { $h = $h.Replace("<script src=`"js/$n.js`"></script>", "<script>`n" + [IO.File]::ReadAllText("$root\js\$n.js") + "`n</script>") }
[IO.File]::WriteAllText("$root\hrdinove.html", $h, $u); "hrdinove.html $([math]::Round((Get-Item "$root\hrdinove.html").Length / 1MB, 1)) MB"
