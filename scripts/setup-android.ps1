$ErrorActionPreference = "Stop"
$sdkRoot = "$env:LOCALAPPDATA\Android\Sdk"
$cmdline = "$sdkRoot\cmdline-tools\latest\bin\sdkmanager.bat"
$avd = "$sdkRoot\cmdline-tools\latest\bin\avdmanager.bat"

if (-not (Test-Path $cmdline)) {
  Write-Host "Скачиваю Android command-line tools..."
  New-Item -ItemType Directory -Force -Path "$sdkRoot\cmdline-tools\latest" | Out-Null
  $zip = "$env:TEMP\android-cmdline-tools.zip"
  Invoke-WebRequest -Uri "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip" -OutFile $zip -UseBasicParsing
  Expand-Archive -Path $zip -DestinationPath "$env:TEMP\android-cmdline" -Force
  Copy-Item -Path "$env:TEMP\android-cmdline\cmdline-tools\*" -Destination "$sdkRoot\cmdline-tools\latest" -Recurse -Force
}

$jdkDir = "$env:LOCALAPPDATA\Programs\Microsoft\jdk-17"
if (-not (Test-Path "$jdkDir\bin\java.exe")) {
  Write-Host "Скачиваю JDK 17..."
  $jdkZip = "$env:TEMP\microsoft-jdk-17.zip"
  Invoke-WebRequest -Uri "https://aka.ms/download-jdk/microsoft-jdk-17.0.15-windows-x64.zip" -OutFile $jdkZip -UseBasicParsing
  Expand-Archive -Path $jdkZip -DestinationPath "$env:LOCALAPPDATA\Programs\Microsoft" -Force
  $found = Get-ChildItem "$env:LOCALAPPDATA\Programs\Microsoft" -Directory | Where-Object { $_.Name -like "jdk-17*" } | Select-Object -First 1
  if ($found -and $found.FullName -ne $jdkDir) { Move-Item $found.FullName $jdkDir -Force }
}
$env:JAVA_HOME = $jdkDir

Write-Host "Устанавливаю platform-tools, emulator, system image..."
$yes = ("y`n" * 30)
$yes | & $cmdline --sdk_root=$sdkRoot "platform-tools" "emulator" "platforms;android-35" "system-images;android-35;google_apis;x86_64"

Write-Host "Создаю AVD ExpoPixel..."
echo no | & $avd create avd -n ExpoPixel -k "system-images;android-35;google_apis;x86_64" -d pixel_6 --force

[System.Environment]::SetEnvironmentVariable("ANDROID_HOME", $sdkRoot, "User")
[System.Environment]::SetEnvironmentVariable("ANDROID_SDK_ROOT", $sdkRoot, "User")
$userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
foreach ($p in @("$sdkRoot\platform-tools", "$sdkRoot\emulator")) {
  if ($userPath -notlike "*$p*") { $userPath = "$userPath;$p" }
}
[System.Environment]::SetEnvironmentVariable("Path", $userPath, "User")

Write-Host ""
Write-Host "Готово. Перезапустите терминал и выполните: pnpm run mobile:android"
Write-Host "ANDROID_HOME=$sdkRoot"
