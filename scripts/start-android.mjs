#!/usr/bin/env node
/**
 * Запуск Expo на Android: проверяет SDK, поднимает эмулятор, стартует expo.
 */
import { spawn, spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"

const isWin = process.platform === "win32"
const sdkRoot =
  process.env.ANDROID_HOME ||
  process.env.ANDROID_SDK_ROOT ||
  join(homedir(), "AppData", "Local", "Android", "Sdk")

const adb = join(sdkRoot, "platform-tools", isWin ? "adb.exe" : "adb")
const emulator = join(sdkRoot, "emulator", isWin ? "emulator.exe" : "emulator")
const avdName = "ExpoPixel"

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", ...opts })
  return r
}

function hasDevice() {
  if (!existsSync(adb)) return false
  const r = run(adb, ["devices"])
  return r.stdout.split("\n").some((line) => line.includes("\tdevice"))
}

function listAvds() {
  if (!existsSync(emulator)) return []
  const r = run(emulator, ["-list-avds"])
  return r.stdout.trim().split("\n").filter(Boolean)
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function waitForDevice(timeoutMs = 120_000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (hasDevice()) return true
    await sleep(2000)
  }
  return false
}

async function main() {
  if (!existsSync(adb)) {
    console.error("\nAndroid SDK не найден.")
    console.error("Запустите: node scripts/setup-android.mjs\n")
    process.exit(1)
  }

  process.env.ANDROID_HOME = sdkRoot
  process.env.ANDROID_SDK_ROOT = sdkRoot
  const pathKey = isWin ? "Path" : "PATH"
  const extra = [join(sdkRoot, "platform-tools"), join(sdkRoot, "emulator")]
  process.env[pathKey] = [...extra, process.env[pathKey] || ""].join(isWin ? ";" : ":")

  if (!hasDevice()) {
    const avds = listAvds()
    const name = avds.includes(avdName) ? avdName : avds[0]
    if (!name) {
      console.error("\nНет Android-эмулятора (AVD).")
      console.error("Запустите: node scripts/setup-android.mjs\n")
      process.exit(1)
    }

    console.log(`Запуск эмулятора «${name}»… (первый раз может занять 1–2 мин)`)
    const child = spawn(emulator, ["-avd", name], {
      detached: true,
      stdio: "ignore",
      env: process.env,
    })
    child.unref()

    const ok = await waitForDevice()
    if (!ok) {
      console.error("\nЭмулятор не успел загрузиться. Подождите и повторите.\n")
      process.exit(1)
    }
    console.log("Эмулятор готов.\n")
  }

  const mobileDir = join(import.meta.dirname, "../mobile")
  const expo = join(mobileDir, "node_modules", "expo", "bin", "cli")
  const child = spawn(process.execPath, [expo, "start", "--android"], {
    cwd: mobileDir,
    stdio: "inherit",
    env: process.env,
    shell: isWin,
  })
  child.on("exit", (code) => process.exit(code ?? 1))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
