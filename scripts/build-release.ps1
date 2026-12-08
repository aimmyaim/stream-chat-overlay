param(
  [switch]$SourceOnly
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$package = Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
$version = $package.version
$dist = Join-Path $root 'dist'
$stage = Join-Path $dist 'stream-chat-overlay'
$zip = Join-Path $dist ("stream-chat-overlay-v$version-win64.zip")

if (Test-Path $stage) { Remove-Item -Path $stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $stage | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $stage 'server') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $stage 'scripts') | Out-Null

$rootFiles = @('start.bat', 'start.sh', 'README.md', 'LICENSE', 'package.json')
foreach ($file in $rootFiles) {
  $source = Join-Path $root $file
  if (Test-Path $source) { Copy-Item -Path $source -Destination (Join-Path $stage $file) -Force }
}

$serverFiles = @(
  'server.js', 'config.js', 'twitch.js', 'tiktok.js',
  'package.json', 'package-lock.json', 'config.example.json'
)
foreach ($file in $serverFiles) {
  $source = Join-Path $root (Join-Path 'server' $file)
  if (Test-Path $source) {
    Copy-Item -Path $source -Destination (Join-Path $stage (Join-Path 'server' $file)) -Force
  }
}

Copy-Item -Path (Join-Path $root 'public') -Destination (Join-Path $stage 'public') -Recurse -Force
Copy-Item -Path (Join-Path $root 'scripts\install-node.ps1') -Destination (Join-Path $stage 'scripts\install-node.ps1') -Force

$docs = Join-Path $root 'docs'
if (Test-Path $docs) {
  Copy-Item -Path $docs -Destination (Join-Path $stage 'docs') -Recurse -Force
}

$streamElements = Join-Path $root 'streamelements'
if (Test-Path $streamElements) {
  Copy-Item -Path $streamElements -Destination (Join-Path $stage 'streamelements') -Recurse -Force
}

$modules = Join-Path $root 'server\node_modules'
if (Test-Path $modules) {
  Copy-Item -Path $modules -Destination (Join-Path $stage 'server\node_modules') -Recurse -Force
} else {
  Write-Warning 'server\node_modules is missing. Run: npm --prefix server install'
}

if (-not $SourceOnly) {
  $node = Join-Path $root 'runtime\node\node.exe'
  if (Test-Path $node) {
    New-Item -ItemType Directory -Force -Path (Join-Path $stage 'runtime') | Out-Null
    Copy-Item -Path (Join-Path $root 'runtime\node') -Destination (Join-Path $stage 'runtime\node') -Recurse -Force
  } else {
    Write-Warning 'runtime\node is missing. The release will download Node on first run.'
  }
}

New-Item -ItemType Directory -Force -Path $dist | Out-Null
if (Test-Path $zip) { Remove-Item -Path $zip -Force }
Write-Host "  Packing $zip ..."
Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip -CompressionLevel Optimal -Force

$size = (Get-Item $zip).Length / 1MB
Write-Host ""
Write-Host ("  Release ready: {0}" -f $zip)
Write-Host ("  Size: {0:N1} MB" -f $size)
Write-Host ""
Write-Host "  Upload this zip to GitHub Releases, or share it directly."
