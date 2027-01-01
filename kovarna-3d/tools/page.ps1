# Otevre stranku z teto slozky v Edge bez okna, spusti v ni skript a ulozi, co skript posle.
# Skript vola say(text), save(cesta, platno|blob|text) a na konci done().
param([string]$Page = 'index.html', [string]$Script = '', [int]$Seconds = 55, [string]$Query = '', [string]$Pre = '', [string]$Size = '1280,800', [string]$Out = '', [string]$Flags = '', [string]$Root = '', [switch]$Gpu)
# Bez -Gpu kresli procesor. Soubeh s rozehranou hrou tak nikdy nepretizi ovladac grafiky.
if (-not $Gpu) { $Flags += ' --use-angle=swiftshader --enable-unsafe-swiftshader' }
$root = if ($Root) { $Root } else { Split-Path $PSScriptRoot -Parent }; if (-not $Out) { $Out = $root }
$port = 20000 + (Get-Random -Maximum 20000); $l = New-Object System.Net.HttpListener; $l.Prefixes.Add("http://localhost:$port/"); $l.Start()
$ud = Join-Path ([IO.Path]::GetTempPath()) ('kovarna-' + [Guid]::NewGuid().ToString('N'))
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$null = Start-Process $edge -ArgumentList "--headless=new --no-first-run --mute-audio --disable-popup-blocking --window-size=$Size --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --disable-features=CalculateNativeWinOcclusion $Flags --user-data-dir=`"$ud`" `"http://localhost:$port/$Page$Query`""
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.json'='application/json; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.webp'='image/webp' }
$head = "<script>window.say=x=>fetch('/__say',{method:'POST',body:typeof x==='string'?x:JSON.stringify(x)});window.save=async(n,b)=>{if(b.toBlob)b=await new Promise(r=>b.toBlob(r,/jpg$/.test(n)?'image/jpeg':'image/webp',.92));await fetch('/__save?n='+encodeURIComponent(n),{method:'POST',body:b})};window.done=()=>fetch('/__end',{method:'POST',body:''});addEventListener('error',e=>say('ERR '+e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno));addEventListener('unhandledrejection',e=>say('ERR '+(e.reason&&e.reason.stack||e.reason)));$Pre</script>"
$body = if ($Script) { [IO.File]::ReadAllText($Script) } else { '' }; $end = (Get-Date).AddSeconds($Seconds); $done = $false
try { while (-not $done) {
  $p = $l.BeginGetContext($null, $null); while (-not $p.AsyncWaitHandle.WaitOne(250)) { if ((Get-Date) -gt $end) { throw 'cas vyprsel' } }
  $c = $l.EndGetContext($p); $path = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath.TrimStart('/'))
  if ($c.Request.HttpMethod -eq 'POST') { $ms = New-Object IO.MemoryStream; $c.Request.InputStream.CopyTo($ms)
    if ($path -eq '__say') { Write-Output ([Text.Encoding]::UTF8.GetString($ms.ToArray())) } elseif ($path -eq '__save') { $f = [IO.Path]::GetFullPath((Join-Path $Out $c.Request.QueryString['n'])); if ($f.StartsWith($Out)) { $null = New-Item -ItemType Directory -Force (Split-Path $f); [IO.File]::WriteAllBytes($f, $ms.ToArray()) } } else { $done = $true } }
  elseif ($path -eq '__run.js') { $b = [Text.Encoding]::UTF8.GetBytes("(async()=>{const slp=ms=>new Promise(r=>setTimeout(r,ms));try{$body`n}catch(e){await say('VYJIMKA '+e.stack)}await done()})();"); $c.Response.ContentType = $types['.js']; $c.Response.OutputStream.Write($b, 0, $b.Length) }
  else { $f = [IO.Path]::GetFullPath((Join-Path $root $path)); if ($f.StartsWith($root + '\') -and (Test-Path -LiteralPath $f -PathType Leaf)) { $b = [IO.File]::ReadAllBytes($f); if ($path -eq $Page) { $t = [Text.Encoding]::UTF8.GetString($b); $t = ([regex]'<body[^>]*>').Replace($t, { param($m) $m.Value + $head }, 1); if ($Script) { $t = $t.Replace('</body>', '<script src="/__run.js"></script></body>') }; $b = [Text.Encoding]::UTF8.GetBytes($t) }; $c.Response.ContentType = $types[[IO.Path]::GetExtension($f)]; $c.Response.OutputStream.Write($b, 0, $b.Length) } else { $c.Response.StatusCode = 404 } }
  $c.Response.Close() } } catch { Write-Output "STOP: $($_.Exception.Message)" } finally { $l.Stop()
  Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$ud*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 300; Remove-Item $ud -Recurse -Force -ErrorAction SilentlyContinue }