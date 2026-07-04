import { readFileSync, existsSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"
import { createClient } from "@supabase/supabase-js"

const __dirname = dirname(fileURLToPath(import.meta.url))
const envPath = resolve(__dirname, "../mobile/.env")

function loadEnv() {
  const out = {}
  if (!existsSync(envPath)) return out
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const t = line.trim()
    if (!t || t.startsWith("#")) continue
    const i = t.indexOf("=")
    if (i === -1) continue
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim()
  }
  return out
}

const env = loadEnv()
const url = env.EXPO_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY
const sql = readFileSync(
  resolve(__dirname, "../supabase/migrations/20260702120000_initial_schema.sql"),
  "utf8",
)

const admin = createClient(url, key, { auth: { persistSession: false } })
const { error: before } = await admin.from("services").select("id").limit(1)
if (!before) {
  console.log("Schema already exists")
  process.exit(0)
}

const endpoints = [`${url}/pg/query`, `${url}/rest/v1/rpc/exec_sql`]
for (const endpoint of endpoints) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  }).catch(() => null)
  if (res?.ok) {
    console.log("Applied via", endpoint)
    break
  }
}

const { error: after } = await admin.from("services").select("id").limit(1)
if (!after) {
  console.log("Schema OK")
  const { count } = await admin.from("services").select("*", { count: "exact", head: true })
  console.log("Services seeded:", count)
} else {
  console.error("Schema still missing. Paste SQL in Supabase SQL Editor:")
  console.error("  supabase/migrations/20260702120000_initial_schema.sql")
  console.error(after.message)
  process.exit(1)
}
