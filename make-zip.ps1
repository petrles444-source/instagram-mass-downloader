# Builds the ZIP for Chrome Web Store.
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File make-zip.ps1
#
# Why not Compress-Archive: PowerShell 5.1 writes entry paths with backslashes
# (icons\frame-16.png) and Chrome then cannot find the icons. Entry names here
# use forward slashes, as the ZIP format requires.
#
# NOTE: this file is intentionally ASCII-only. PowerShell 5.1 reads .ps1
# without BOM as ANSI and would corrupt any Cyrillic text.

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$src = Split-Path -Parent $MyInvocation.MyCommand.Path
$manifestPath = Join-Path $src "manifest.json"

if (-not (Test-Path $manifestPath)) {
    Write-Error ("manifest.json not found next to this script: " + $manifestPath)
    exit 1
}

$manifest = Get-Content $manifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
$version = $manifest.version
$zip = Join-Path $src ("mass-instagram-downloader-" + $version + ".zip")

if (Test-Path $zip) { Remove-Item $zip -Force }

# Only files the extension needs at runtime.
$entries = @(
    "manifest.json",
    "background.js",
    "content.js",
    "content.css",
    "i18n.js",
    "media.js",
    "transport.js",
    "profile-grid.js",
    "instagram.js",
    "archive-bridge.js",
    "archive.html",
    "archive.js",
    "vendor/zip.js",
    "vendor/zip-LICENSE.txt",
    "icons/frame-16.png",
    "icons/frame-32.png",
    "icons/frame-48.png",
    "icons/frame-128.png",
    "_locales/ru/messages.json",
    "_locales/en/messages.json",
    "_locales/de/messages.json",
    "_locales/fr/messages.json",
    "_locales/it/messages.json",
    "_locales/ar/messages.json",
    "_locales/zh_CN/messages.json"
)

$missing = @()
foreach ($name in $entries) {
    $local = Join-Path $src ($name -replace "/", "\")
    if (-not (Test-Path $local)) { $missing += $name }
}
if ($missing.Count -gt 0) {
    Write-Error ("missing files: " + ($missing -join ", "))
    exit 1
}

$arc = [System.IO.Compression.ZipFile]::Open($zip, [System.IO.Compression.ZipArchiveMode]::Create)
foreach ($name in $entries) {
    $local = Join-Path $src ($name -replace "/", "\")
    [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $arc, $local, $name, [System.IO.Compression.CompressionLevel]::Optimal)
}
$arc.Dispose()

# Verify: manifest at root, every path uses forward slashes.
$z = [System.IO.Compression.ZipFile]::OpenRead($zip)
$names = @()
$badPaths = 0
foreach ($e in $z.Entries) {
    $names += $e.FullName
    if ($e.FullName.Contains('\')) { $badPaths++ }
}
$z.Dispose()

Write-Output ("version:         " + $version)
Write-Output ("files in zip:    " + $names.Count)
Write-Output ("manifest at root " + ($names -contains "manifest.json"))
Write-Output ("backslash paths: " + $badPaths)
Write-Output ("zip:             " + $zip)
Write-Output ("size:            " + (Get-Item $zip).Length + " bytes")
Write-Output ""
Write-Output "Next: chrome.google.com/webstore/devconsole -> Add new item -> this ZIP"
