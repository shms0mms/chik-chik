import { spawnSync } from "child_process"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"
import { setupAdbReverse } from "./adb-reverse.mjs"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const gradleHome = process.env.GRADLE_USER_HOME ?? "C:\\gradle"
const port = Number(process.env.RCT_METRO_PORT ?? 8081)

setupAdbReverse(port)

const env = {
  ...process.env,
  GRADLE_USER_HOME: gradleHome,
  RCT_METRO_PORT: String(port),
}

console.log("GRADLE_USER_HOME =", gradleHome)

const result = spawnSync("npx", ["expo", "run:android", ...process.argv.slice(2)], {
  cwd: root,
  env,
  stdio: "inherit",
  shell: true,
})

process.exit(result.status ?? 1)
