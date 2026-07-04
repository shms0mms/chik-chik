import { spawnSync } from "child_process"
import { existsSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")

function adbPath() {
  const local = process.env.LOCALAPPDATA
  if (!local) return "adb"
  const full = resolve(local, "Android/Sdk/platform-tools/adb.exe")
  return existsSync(full) ? full : "adb"
}

export function setupAdbReverse(port = 8081) {
  const adb = adbPath()
  const result = spawnSync(adb, ["reverse", `tcp:${port}`, `tcp:${port}`], {
    shell: true,
    encoding: "utf8",
  })
  if (result.status === 0) {
    console.log(`adb reverse tcp:${port} tcp:${port}`)
  } else {
    console.warn("adb reverse failed — эмулятор запущен?")
  }
}

if (process.argv[1]?.endsWith("adb-reverse.mjs")) {
  setupAdbReverse(Number(process.env.RCT_METRO_PORT ?? 8081))
}
