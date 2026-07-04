/** Одноразовая регистрация admin через anon key (если signup включён в Supabase). */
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
const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY
const email = (env.ADMIN_EMAIL ?? "chikchik38@gmail.com").toLowerCase()
const password = env.ADMIN_PASSWORD ?? "akzirtskihc83"

const client = createClient(url, anonKey)

const signIn = await client.auth.signInWithPassword({ email, password })
if (!signIn.error) {
  console.log("OK: user exists, login works")
  process.exit(0)
}

console.log("Sign-in:", signIn.error.message)

const signUp = await client.auth.signUp({ email, password })
if (signUp.error) {
  console.error("Sign-up failed:", signUp.error.message)
  console.error("\nНужен SUPABASE_SERVICE_ROLE_KEY в mobile/.env и команда: pnpm run db:setup")
  process.exit(1)
}

if (signUp.data.session) {
  console.log("OK: admin created and logged in (email confirm disabled)")
  process.exit(0)
}

console.log("User created but email confirmation required.")
console.log("Supabase → Authentication → Providers → Email → отключите Confirm email")
console.log("Or add SUPABASE_SERVICE_ROLE_KEY and run: pnpm run db:setup")
