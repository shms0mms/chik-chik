/** Подтверждение email + сброс пароля admin (service_role). */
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

const env = { ...process.env, ...loadEnv() }
const url = env.EXPO_PUBLIC_SUPABASE_URL
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY
const email = (env.ADMIN_EMAIL ?? "chikchik38@gmail.com").toLowerCase()
const password = env.ADMIN_PASSWORD ?? "akzirtskihc83"
const legacyEmail = "admin@chikchik.ru"

if (!url || !serviceKey) {
  console.error("Нужны EXPO_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY в mobile/.env")
  process.exit(1)
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
const { data: list } = await admin.auth.admin.listUsers()
const users = list?.users ?? []

const target = users.find((u) => u.email?.toLowerCase() === email)
const legacy = users.find((u) => u.email?.toLowerCase() === legacyEmail)

if (target) {
  await admin.auth.admin.updateUserById(target.id, { email_confirm: true, password })
  console.log("Пароль обновлён:", email)
} else if (legacy) {
  await admin.auth.admin.updateUserById(legacy.id, {
    email,
    email_confirm: true,
    password,
  })
  console.log("Email и пароль обновлены:", legacyEmail, "→", email)
} else {
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) {
    console.error(error.message)
    process.exit(1)
  }
  console.log("Пользователь создан:", email)
}

if (anonKey) {
  const client = createClient(url, anonKey)
  const { error } = await client.auth.signInWithPassword({ email, password })
  console.log(error ? "Login test FAILED: " + error.message : "Login test OK")
}
