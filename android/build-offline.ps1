# Build a locally signed debug APK for development on Windows.
param([string]$Sdk = $env:ANDROID_HOME)
$ErrorActionPreference = 'Stop'
if (!$Sdk) { throw 'Set ANDROID_HOME or pass -Sdk with the Android SDK directory.' }
$Sdk = (Resolve-Path -LiteralPath $Sdk).Path
$tools = Join-Path $Sdk 'build-tools\36.0.0'
$androidJar = Join-Path $Sdk 'platforms\android-36\android.jar'
if (!(Test-Path -LiteralPath $androidJar) -or !(Test-Path -LiteralPath "$tools\aapt2.exe")) {
    throw 'Install Android SDK Platform 36 and Build Tools 36.0.0.'
}
function Invoke-OfflineAndroidStep([string]$Command, [string[]]$Arguments) {
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Failed to run $Command" }
}

Push-Location (Split-Path $PSScriptRoot)
try {
    $web = 'app'
    $work = 'build/android'
    $key = "$work/local-debug.jks"
    $version = (Get-Content -Raw -LiteralPath 'VERSION').Trim()
    if ($version -notmatch '^\d+(?:\.\d+)+$') { throw 'Invalid VERSION' }
    $apk = "dist/MagicCottage-Offline-v$version-debug.apk"
    # Never include arbitrary files copied into the web directory.
    $assets = Get-Content -Encoding UTF8 -LiteralPath 'assets.txt'
    foreach ($path in $web,"$web/assets","$web/assets/visitors","$web/vendor") {
        if ((Get-Item -LiteralPath $path).Attributes -band [System.IO.FileAttributes]::ReparsePoint) {
            throw "Unexpected link: $path"
        }
    }
    foreach ($name in $assets) {
        if ($name -cnotmatch '^(?:(?:assets(?:/visitors)?|vendor)/)?[a-zA-Z0-9][a-zA-Z0-9_.-]*\.(css|js|html|txt|png|svg)$') {
            throw "Unexpected asset path: $name"
        }
        $file = Get-Item -LiteralPath "$web/$name"
        if ($file.PSIsContainer -or ($file.Attributes -band [System.IO.FileAttributes]::ReparsePoint)) {
            throw "Expected a regular file: $name"
        }
    }

    $null = New-Item -ItemType Directory -Force -Path "$work/classes","$work/dex","$work/res/drawable",'dist'
    [xml]$svg = Get-Content -Encoding UTF8 -Raw -LiteralPath "$web/assets/cottage.svg"
    $paths = foreach ($part in $svg.svg.path) {
        '<path android:fillColor="' + $part.fill + '" android:pathData="' + $part.d + '"/>'
    }
    $icon = '<vector xmlns:android="http://schemas.android.com/apk/res/android" android:viewportWidth="48" android:viewportHeight="48" android:width="96dp" android:height="96dp">' + ($paths -join '') + '</vector>'
    Set-Content -LiteralPath "$work/res/drawable/icon.xml" -Value $icon -Encoding ASCII
    Invoke-OfflineAndroidStep "$tools\aapt2.exe" @('compile','--dir',"$work/res",'-o',"$work/res.zip")
    Invoke-OfflineAndroidStep "$tools\aapt2.exe" @('link','-I',$androidJar,'--manifest','android/offline/AndroidManifest.xml','-o',"$work/raw.apk","$work/res.zip")
    Invoke-OfflineAndroidStep 'javac' @('-encoding','UTF-8','-source','8','-target','8','-classpath',$androidJar,'-d',"$work/classes",'android/offline/src/MainActivity.java')
    Invoke-OfflineAndroidStep 'jar' @('cf',"$work/classes.jar",'-C',"$work/classes",'studio/magiccottage/offline')
    Invoke-OfflineAndroidStep "$tools\d8.bat" @('--min-api','26','--lib',$androidJar,'--output',"$work/dex","$work/classes.jar")

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [System.IO.Compression.ZipFile]::Open((Resolve-Path -LiteralPath "$work/raw.apk").Path, 'Update')
    try {
        $dex = (Resolve-Path -LiteralPath "$work/dex/classes.dex").Path
        $null = [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $dex, 'classes.dex', [System.IO.Compression.CompressionLevel]::NoCompression)
        foreach ($name in $assets) {
            $file = (Resolve-Path -LiteralPath "$web/$name").Path
            $null = [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file, "assets/$name")
        }
    } finally { $archive.Dispose() }

    Invoke-OfflineAndroidStep "$tools\zipalign.exe" @('-f','4',"$work/raw.apk","$work/aligned.apk")
    # This conventional debug password is public. Never use this key for distribution.
    if (!(Test-Path -LiteralPath $key -PathType Leaf)) {
        Invoke-OfflineAndroidStep 'keytool' @(
            '-genkeypair','-keystore',$key,'-storetype','JKS','-storepass','android',
            '-alias','androiddebugkey','-keypass','android','-keyalg','RSA','-keysize','2048',
            '-validity','10000','-dname','CN=Android Debug,O=Android,C=US','-noprompt'
        )
    }
    Invoke-OfflineAndroidStep "$tools\apksigner.bat" @('sign','--ks',$key,'--ks-pass','pass:android','--out',$apk,"$work/aligned.apk")
    Invoke-OfflineAndroidStep "$tools\apksigner.bat" @('verify','--verbose',$apk)
    Invoke-OfflineAndroidStep "$tools\zipalign.exe" @('-c','4',$apk)
    Invoke-OfflineAndroidStep 'python' @('tests/verify_apk.py',$apk)
    $info = Invoke-OfflineAndroidStep "$tools\aapt2.exe" @('dump','badging',$apk)
    if (!($info -match "package: name='studio\.magiccottage\.offline'.*versionName='$([regex]::Escape($version))'") -or
        !($info -match "launchable-activity: name='studio\.magiccottage\.offline\.MainActivity'") -or
        ($info -match 'android\.permission\.INTERNET')) {
        throw 'Unexpected offline Android package, version, activity or permissions.'
    }
    Write-Output "PASS standalone v$version, offline launcher, no INTERNET permission"
    Get-Item -LiteralPath $apk | Select-Object Name,Length
} finally {
    Pop-Location
}
