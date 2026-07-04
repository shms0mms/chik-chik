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
const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY

const admin = createClient(url, key, { auth: { persistSession: false } })
const tables = ["services", "employees", "payment_methods", "clients", "visits"]

console.log("Service role check:")
for (const t of tables) {
  const { error } = await admin.from(t).select("id").limit(1)
  console.log(`  ${t}:`, error ? error.message : "OK")
}

if (anonKey) {
  const client = createClient(url, anonKey)
  await client.auth.signInWithPassword({ email: "admin@chikchik.ru", password: "admin123" })
  console.log("\nAuthenticated check:")
  for (const t of tables) {
    const { error } = await client.from(t).select("id").limit(1)
    console.log(`  ${t}:`, error ? error.message : "OK")
  }
}
