param([string]$ProfileDir = "")
$ErrorActionPreference = 'Stop'
if (-not $ProfileDir) { $ProfileDir = Join-Path $env:USERPROFILE '.dsh\profiles\desktop' }
$pkgPath = Join-Path $ProfileDir 'package.json'
$dst = Join-Path $ProfileDir 'node_modules\dsh-capy-supervisor'
if (-not (Test-Path -LiteralPath $pkgPath)) { throw "DSH profile not found: $ProfileDir" }
Copy-Item -LiteralPath $pkgPath -Destination (Join-Path $ProfileDir ("package.json.bak-capy-uninstall-" + (Get-Date -Format 'yyyyMMdd-HHmmss')))
if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
$pkg = Get-Content -LiteralPath $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
if ($pkg.dependencies -and ($pkg.dependencies.PSObject.Properties.Name -contains 'dsh-capy-supervisor')) {
  $pkg.dependencies.PSObject.Properties.Remove('dsh-capy-supervisor')
}
if ($pkg.dsh -and $pkg.dsh.profile -and $pkg.dsh.profile.bundles) {
  $pkg.dsh.profile.bundles = @($pkg.dsh.profile.bundles | Where-Object { $_ -ne 'dsh-capy-supervisor' })
}
[IO.File]::WriteAllText($pkgPath, ($pkg | ConvertTo-Json -Depth 12), (New-Object System.Text.UTF8Encoding($false)))
Write-Host "== dsh-capy-supervisor uninstalled (restart DSH to take effect) ==" -ForegroundColor Yellow
