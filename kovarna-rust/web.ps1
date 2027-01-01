# Prelozi jadro pro web a vlozi ho do webove hry.
$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"
cargo build --release --quiet --lib --target wasm32-unknown-unknown --manifest-path "$PSScriptRoot\Cargo.toml"; if ($LASTEXITCODE) { exit 1 }
$b = [Convert]::ToBase64String([IO.File]::ReadAllBytes("$PSScriptRoot\target\wasm32-unknown-unknown\release\kovarna.wasm"))
[IO.File]::WriteAllText("$(Split-Path $PSScriptRoot)\kovarna-3d\js\core-wasm.js", "// Vyrobil kovarna-rust/web.ps1 z jazyka Rust, neupravovat rucne.`nconst CORE_WASM = '$b';`n", (New-Object Text.UTF8Encoding $false))