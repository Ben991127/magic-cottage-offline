$ErrorActionPreference = 'Stop'
Push-Location (Split-Path $PSScriptRoot)
try {
    $version = (Get-Content -Raw -LiteralPath VERSION).Trim()
    if ($version -notmatch '^\d+(?:\.\d+)+$') { throw 'Invalid VERSION' }
    $name = "MagicCottage-Offline-v$version-Windows"
    python desktop/cottage.py --test
    if ($LASTEXITCODE -ne 0) { throw 'Local site test failed' }
    $files = foreach ($path in (Get-Content -Encoding UTF8 -LiteralPath assets.txt)) {
        $dir = Split-Path -Parent "app/$path"
        '--add-data'
        "$($PWD.Path)\app\$path;$dir"
    }
    pyinstaller.exe --onefile --console --name $name --noupx --log-level WARN --noconfirm `
        --icon "$($PWD.Path)\desktop\cottage.ico" --specpath build --workpath build/desktop --distpath dist `
        --add-data "$($PWD.Path)\VERSION;." --add-data "$($PWD.Path)\assets.txt;." @files desktop/cottage.py
    if ($LASTEXITCODE -ne 0) { throw 'Windows build failed' }
    & ".\dist\$name.exe" --test
    if ($LASTEXITCODE -ne 0) { throw 'Bundled site test failed' }
} finally {
    Pop-Location
}
