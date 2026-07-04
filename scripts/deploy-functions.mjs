#!/usr/bin/env node
import { readFileSync, existsSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"
import { spawnSync } from "child_process"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, "..")
const envPath = resolve(root, "mobile/.env")

function loadEnv() {
  if (!existsSync(envPath)) return {}
  const out = {}
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const t = line.trim()
    if (!t || t.startsWith("#")) continue
    const i = t.indexOf("=")
    if (i === -1) continue
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim()
  }
  return out
}

const env = { ...process.env, ...loadEnv() }
const url = env.EXPO_PUBLIC_SUPABASE_URL
if (!url) {
  console.error("EXPO_PUBLIC_SUPABASE_URL not found in mobile/.env")
  process.exit(1)
}

const ref = new URL(url).hostname.split(".")[0]
console.log("Deploying manage-users to project:", ref)

const result = spawnSync(
  "npx",
  ["supabase", "functions", "deploy", "manage-users", "--project-ref", ref],
  { stdio: "inherit", shell: true, cwd: root, env: { ...process.env, SUPABASE_ACCESS_TOKEN: env.SUPABASE_ACCESS_TOKEN } },
)

process.exit(result.status ?? 1)
