import { rmSync, existsSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"
import { spawnSync } from "child_process"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const androidDir = resolve(root, "android")

function rm(path) {
  if (existsSync(path)) {
    rmSync(path, { recursive: true, force: true })
    console.log("Removed:", path)
  }
}

rm(resolve(androidDir, "build"))
rm(resolve(androidDir, "app", "build"))
rm(resolve(androidDir, ".gradle"))

for (const dir of ["react-native-worklets", "react-native-screens", "react-native-reanimated"]) {
  rm(resolve(root, "node_modules", dir, "android", "build"))
}

if (existsSync(resolve(androidDir, "gradlew.bat"))) {
  console.log("Gradle clean...")
  spawnSync("gradlew.bat", ["clean"], { cwd: androidDir, shell: true, stdio: "inherit" })
}

console.log("Done. Re-run: pnpm run mobile:run:android")
