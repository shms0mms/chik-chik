import { spawnSync } from "child_process"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"
import { setupAdbReverse } from "./adb-reverse.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const port = Number(process.env.RCT_METRO_PORT ?? 8081)

setupAdbReverse(port)

console.log("\nMetro на порту", port, "— откройте приложение на эмуляторе или нажмите R для reload\n")

const result = spawnSync("npx", ["expo", "start", ...process.argv.slice(2)], {
  cwd: root,
  env: { ...process.env, RCT_METRO_PORT: String(port) },
  stdio: "inherit",
  shell: true,
})

process.exit(result.status ?? 1)
