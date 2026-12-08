$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$version = if ($env:NODE_VERSION) { $env:NODE_VERSION.Trim() } else { 'v24.23.0' }
$arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' }
$root = Split-Path -Parent $PSScriptRoot
$runtimeDir = Join-Path $root 'runtime'
$target = Join-Path $runtimeDir 'node'
$tempRoot = Join-Path $env:TEMP ("chat-overlay-node-" + [Guid]::NewGuid().ToString('N'))
$zipName = "node-$version-win-$arch.zip"
$zipPath = Join-Path $tempRoot $zipName
$extractPath = Join-Path $tempRoot 'extract'
$url = "https://nodejs.org/dist/$version/$zipName"

Write-Host "  Downloading Node.js $version ($arch)..."
Write-Host "  $url"

try {
  New-Item -ItemType Directory -Force -Path $tempRoot | Out-Null
  Invoke-WebRequest -Uri $url -OutFile $zipPath -UseBasicParsing
  Expand-Archive -Path $zipPath -DestinationPath $extractPath -Force

  $folder = Get-ChildItem -Path $extractPath -Directory | Select-Object -First 1
  if (-not $folder) { throw 'The downloaded archive did not contain a Node folder.' }

  New-Item -ItemType Directory -Force -Path $runtimeDir | Out-Null
  if (Test-Path $target) { Remove-Item -Path $target -Recurse -Force }
  Move-Item -Path $folder.FullName -Destination $target

  if (-not (Test-Path (Join-Path $target 'node.exe'))) {
    throw 'node.exe was not found after extracting the archive.'
  }

  Write-Host "  Portable Node.js installed in runtime\node"
} finally {
  if (Test-Path $tempRoot) {
    Remove-Item -Path $tempRoot -Recurse -Force -ErrorAction SilentlyContinue
  }
}
