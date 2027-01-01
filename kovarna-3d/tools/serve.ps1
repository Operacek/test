# Spusti hru na tomto pocitaci: http://localhost:8130. Ukonci se klavesami Ctrl+C.
param([int]$Port = 8130)
$root = Split-Path $PSScriptRoot -Parent; $l = New-Object System.Net.HttpListener; $l.Prefixes.Add("http://localhost:$Port/"); $l.Start(); Write-Output "Hra bezi na http://localhost:$Port"
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.webp' = 'image/webp' }
try { while ($l.IsListening) {
  $wait = $l.BeginGetContext($null, $null); while (-not $wait.AsyncWaitHandle.WaitOne(200)) { }
  $c = $l.EndGetContext($wait); $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath.TrimStart('/')); if (-not $p) { $p = 'index.html' }
  try { $f = [IO.Path]::GetFullPath((Join-Path $root $p)); if ($f.StartsWith($root + '\') -and (Test-Path -LiteralPath $f -PathType Leaf)) { $b = [IO.File]::ReadAllBytes($f); $t = $types[[IO.Path]::GetExtension($f)]; if ($t) { $c.Response.ContentType = $t }; $c.Response.Headers.Add('Cache-Control', 'no-store'); $c.Response.OutputStream.Write($b, 0, $b.Length) } else { $c.Response.StatusCode = 404 } } catch { } finally { $c.Response.Close() }
} } finally { $l.Stop() }