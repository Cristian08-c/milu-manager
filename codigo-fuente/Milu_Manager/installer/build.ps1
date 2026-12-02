# Ejecutar en Windows x64, en PowerShell, con Python y Node instalados.
[CmdletBinding()]
param([string]$Python = 'python', [string]$Version = '0.9.0', [switch]$Package, [switch]$IncludeRuntime, [switch]$SkipFrontend, [string]$ISCC = '')
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Checked([scriptblock]$Command) { & $Command; if ($LASTEXITCODE -ne 0) { throw "Comando fallido: $Command ($LASTEXITCODE)" } }
if ($env:OS -ne 'Windows_NT') { throw 'El ejecutable Windows debe compilarse en Windows.' }
if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Versión inválida (X.Y.Z).' }
if (-not $Package) {
  Checked { & $Python -c "import struct,platform; assert struct.calcsize('P')==8 and platform.machine().lower() in ('amd64','x86_64')" }
  if (-not $SkipFrontend) {
    Checked { npm --prefix frontend ci --ignore-scripts --no-audit --no-fund }
    # TypeScript se instala en dependencia de desarrollo, versión fijada por el proyecto.
    Checked { npm --prefix frontend install --no-save --package-lock=false --ignore-scripts --no-audit --no-fund typescript@6.0.3 }
    Checked { node frontend/construir.cjs --desktop }
  } else { Write-Warning 'Se usará el HTML ya compilado. No equivale a compilación estricta.' }
  if (-not (Test-Path '.venv-build\Scripts\python.exe')) { Checked { & $Python -m venv .venv-build } }
  $BuildPython = (Resolve-Path '.venv-build\Scripts\python.exe').Path
  Checked { & $BuildPython -m pip install -r installer/requirements-win.txt }
  Checked { & $BuildPython -m pip check }
  New-Item -Force -ItemType Directory dist | Out-Null
  & $BuildPython -m pip freeze | Set-Content -Encoding UTF8 dist/lock-windows.txt
  Checked { & $BuildPython -m PyInstaller --clean --noconfirm installer/Milu_Manager.spec }
  if (-not (Test-Path 'dist/Milu_Manager/Milu_Manager.exe')) { throw 'No se generó el ejecutable.' }
  $bytes = (Get-ChildItem dist/Milu_Manager -File -Recurse | Measure-Object Length -Sum).Sum
  Write-Host ('Tamaño instalado sin runtime externo: {0:N1} MiB' -f ($bytes / 1MB))
  Write-Host 'Prueba el EXE con datos temporales antes de ejecutar build.ps1 -Package.'
} else {
  if (-not (Test-Path 'dist/Milu_Manager/Milu_Manager.exe')) { throw 'Primero compila y prueba el EXE.' }
  if (-not $ISCC) {
    $ISCC = "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe"
    if (-not (Test-Path $ISCC)) { $ISCC = "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe" }
  }
  if (-not (Test-Path $ISCC)) { throw 'Instala Inno Setup 6 o indica -ISCC.' }
  $flags = @("/DAppVersion=$Version")
  if ($IncludeRuntime) {
    $runtime = Join-Path $PSScriptRoot 'MicrosoftEdgeWebView2RuntimeInstallerX64.exe'
    if (-not (Test-Path $runtime)) { throw 'Falta el instalador offline oficial de WebView2 x64.' }
    $signature=Get-AuthenticodeSignature $runtime
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Microsoft Corporation') { throw 'Runtime sin firma válida de Microsoft.' }
    $flags += '/DIncludeRuntime=1'
  }
  Checked { & $ISCC @flags installer/Milu_Manager.iss }
  $file = Get-Item "dist/entrega/Milu_Manager_Setup_${Version}_x64.exe"
  Get-FileHash $file.FullName -Algorithm SHA256 | Format-List
  Write-Host ('Tamaño instalador: {0:N1} MiB' -f ($file.Length / 1MB))
}
