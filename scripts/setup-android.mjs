#!/usr/bin/env node
/** Установка Android SDK + эмулятор для локальной разработки (Windows). */
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync } from "node:fs"
import { homedir, platform } from "node:os"
import { join } from "node:path"

if (platform() !== "win32") {
  console.log("Скрипт для Windows. На macOS/Linux установите Android Studio вручную.")
  process.exit(0)
}

const sdkRoot = join(homedir(), "AppData", "Local", "Android", "Sdk")
const ps1 = join(import.meta.dirname, "setup-android.ps1")

console.log("Запуск setup-android.ps1 …")
mkdirSync(sdkRoot, { recursive: true })

const r = spawnSync(
  "powershell",
  ["-ExecutionPolicy", "Bypass", "-File", ps1],
  { stdio: "inherit" },
)
process.exit(r.status ?? 1)
