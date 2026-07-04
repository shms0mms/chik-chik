$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
$emulator = "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe"

if (-not (Test-Path $emulator)) {
  Write-Error "Emulator not found: $emulator"
  exit 1
}

& $adb start-server | Out-Null
$devices = & $adb devices 2>&1 | Out-String
if ($devices -match "emulator-\d+\s+device") {
  Write-Host "Emulator already running."
  exit 0
}

Write-Host "Starting ExpoPixel (wait for the home screen)..."
Start-Process $emulator -ArgumentList "@ExpoPixel"

$deadline = (Get-Date).AddMinutes(5)
do {
  Start-Sleep -Seconds 3
  $devices = & $adb devices 2>&1 | Out-String
  if ($devices -match "emulator-\d+\s+device") {
    Write-Host "Emulator ready."
    exit 0
  }
} while ((Get-Date) -lt $deadline)

Write-Warning "Emulator still booting. Wait for home screen, then run: pnpm run mobile:open:android"
exit 0
