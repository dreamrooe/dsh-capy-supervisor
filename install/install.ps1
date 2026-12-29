param([string]$ProfileDir = "")
$ErrorActionPreference = 'Stop'
if (-not $ProfileDir) { $ProfileDir = Join-Path $env:USERPROFILE '.dsh\profiles\desktop' }
$src = Join-Path $PSScriptRoot 'dsh-capy-supervisor'
if (-not (Test-Path -LiteralPath (Join-Path $src 'package.json'))) { $src = Split-Path $PSScriptRoot -Parent }
$pkgPath = Join-Path $ProfileDir 'package.json'
if (-not (Test-Path -LiteralPath (Join-Path $src 'package.json'))) { throw "Plugin folder not found: $src" }
if (-not (Test-Path -LiteralPath $pkgPath)) {
  throw "DSH profile not found: $ProfileDir (install and launch DSH Desktop once first, or pass -ProfileDir)"
}

$dst = Join-Path $ProfileDir 'node_modules\dsh-capy-supervisor'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
Copy-Item -LiteralPath $pkgPath -Destination (Join-Path $ProfileDir "package.json.bak-capy-$stamp")

if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
New-Item -ItemType Directory -Force -Path $dst | Out-Null
foreach ($item in @('lib', 'client.js', 'cordis.patch.yml', 'package.json', 'README.md', 'assets')) {
  if (Test-Path -LiteralPath (Join-Path $src $item)) {
    Copy-Item -LiteralPath (Join-Path $src $item) -Destination $dst -Recurse -Force
  }
}

$pkg = Get-Content -LiteralPath $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
if (-not ($pkg.PSObject.Properties.Name -contains 'dependencies')) {
  $pkg | Add-Member -NotePropertyName dependencies -NotePropertyValue (New-Object psobject) -Force
}
$depName = 'dsh-capy-supervisor'
if (-not ($pkg.dependencies.PSObject.Properties.Name -contains $depName)) {
  $pkg.dependencies | Add-Member -NotePropertyName $depName -NotePropertyValue ('file:' + $dst.Replace('\', '/')) -Force
}
if (-not ($pkg.PSObject.Properties.Name -contains 'dsh')) {
  $pkg | Add-Member -NotePropertyName dsh -NotePropertyValue (New-Object psobject) -Force
}
if (-not ($pkg.dsh.PSObject.Properties.Name -contains 'profile')) {
  $pkg.dsh | Add-Member -NotePropertyName profile -NotePropertyValue (New-Object psobject) -Force
}
if (-not ($pkg.dsh.profile.PSObject.Properties.Name -contains 'bundles')) {
  $pkg.dsh.profile | Add-Member -NotePropertyName bundles -NotePropertyValue @() -Force
}
$bundles = @($pkg.dsh.profile.bundles)
if ($bundles -notcontains $depName) { $bundles += $depName }
$pkg.dsh.profile.bundles = $bundles

[IO.File]::WriteAllText($pkgPath, ($pkg | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))

Write-Host ""
Write-Host "== dsh-capy-supervisor install finished ==" -ForegroundColor Green
Write-Host "Plugin dir : $dst"
Write-Host "Manifest   : $pkgPath"
Write-Host "Next steps :"
Write-Host "  1) Fully quit DSH Desktop and reopen it (plugin loads after restart)"
Write-Host "  2) A 'Capy' item appears in the DSH sidebar -> open the panel: switch / model / effort / context"
Write-Host "  3) If Capy is not running or lacks CDP, the plugin restarts it with --remote-debugging-port=9333"
Write-Host "  4) Capy on this PC must be signed in (open Capy once and log in first)"
