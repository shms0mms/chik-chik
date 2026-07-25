#!/usr/bin/env node
/**
 * Создаёт таблицы (через SUPABASE_DB_URL) и пользователей admin + barber (service_role).
 * mobile/.env: EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
 */
import { readFileSync, existsSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"
import { createClient } from "@supabase/supabase-js"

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
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
const anonKey = env.EXPO_PUBLIC_SUPABASE_ANON_KEY
const dbUrl = env.SUPABASE_DB_URL

const ADMIN_EMAIL = (env.ADMIN_EMAIL ?? "chikchik38@gmail.com").toLowerCase()
const ADMIN_PASSWORD = env.ADMIN_PASSWORD ?? "akzirtskihc83"
const ADMIN_NAME = env.ADMIN_NAME ?? "Администратор"

const BARBER_VAMPILOVA_EMAIL = (env.BARBER_VAMPILOVA_EMAIL ?? "vampilova.tablet@chikchik.ru").toLowerCase()
const BARBER_VAMPILOVA_PASSWORD = env.BARBER_VAMPILOVA_PASSWORD ?? "planwamp2026"
const BARBER_VAMPILOVA_NAME = env.BARBER_VAMPILOVA_NAME ?? "Планшет · Вампилова"

const BARBER_SHELEKHOV_EMAIL = (env.BARBER_SHELEKHOV_EMAIL ?? "shelekhov.tablet@chikchik.ru").toLowerCase()
const BARBER_SHELEKHOV_PASSWORD = env.BARBER_SHELEKHOV_PASSWORD ?? "planshel2026"
const BARBER_SHELEKHOV_NAME = env.BARBER_SHELEKHOV_NAME ?? "Планшет · Шелехов"

const LEGACY_BARBER_EMAIL = "parikmacher@chikchik.ru"

if (!url || !serviceKey) {
  console.error(
    "\nДобавьте SUPABASE_SERVICE_ROLE_KEY в mobile/.env\n" +
      "(Supabase → Project Settings → API → service_role)\n",
  )
  process.exit(1)
}

async function applySqlFile(relativePath, label) {
  const sql = readFileSync(resolve(root, relativePath), "utf8")
  if (dbUrl) {
    const pg = await import("pg")
    const client = new pg.default.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } })
    await client.connect()
    await client.query(sql)
    await client.end()
    console.log(label, "applied via SUPABASE_DB_URL")
    return true
  }

  const sqlRes = await fetch(`${url}/pg/query`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  }).catch(() => null)

  if (sqlRes?.ok) {
    console.log(label, "applied via pg/query")
    return true
  }
  return false
}

async function applySchema() {
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
  const { error: probe } = await admin.from("services").select("id").limit(1)

  if (!probe) {
    console.log("Schema already exists")
    return true
  }

  if (!probe.message.includes("does not exist") && probe.code !== "PGRST205") {
    console.warn("Probe:", probe.message)
    return true
  }

  const ok = await applySqlFile(
    "supabase/migrations/20260702120000_initial_schema.sql",
    "Initial schema",
  )
  if (!ok) {
    console.warn(
      "\nТаблицы не найдены — выполните SQL в Supabase → SQL Editor:\n" +
        "  supabase/migrations/20260702120000_initial_schema.sql\n",
    )
  }
  return ok
}

async function applyRolesMigration() {
  const ok = await applySqlFile(
    "supabase/migrations/20260704120000_user_roles.sql",
    "Roles migration",
  )
  if (!ok) {
    console.warn(
      "\nМиграция ролей не применена — выполните SQL в Supabase → SQL Editor:\n" +
        "  supabase/migrations/20260704120000_user_roles.sql\n",
    )
  }
  return ok
}

async function applyProfileFixMigration() {
  const ok = await applySqlFile(
    "supabase/migrations/20260704140000_fix_sync_my_profile.sql",
    "Profile sync fix",
  )
  if (!ok) {
    console.warn(
      "\nФикс sync_my_profile — выполните SQL в Supabase → SQL Editor:\n" +
        "  supabase/migrations/20260704140000_fix_sync_my_profile.sql\n",
    )
  }
  return ok
}

async function applyServicesCustomPriceMigration() {
  const ok = await applySqlFile(
    "supabase/migrations/20260721120000_services_custom_price.sql",
    "Services custom price",
  )
  if (!ok) {
    console.warn(
      "\nМиграция произвольной цены — выполните SQL в Supabase → SQL Editor:\n" +
        "  supabase/migrations/20260721120000_services_custom_price.sql\n",
    )
  }
  return ok
}

async function applyClientsPhoneUniqueMigration() {
  const ok = await applySqlFile(
    "supabase/migrations/20260723120000_clients_phone_unique.sql",
    "Clients phone unique",
  )
  if (!ok) {
    console.warn(
      "\nМиграция уникальности телефона — выполните SQL в Supabase → SQL Editor:\n" +
        "  supabase/migrations/20260723120000_clients_phone_unique.sql\n",
    )
  }
  return ok
}

async function applyServiceGuestMigration() {
  const ok = await applySqlFile(
    "supabase/migrations/20260725120000_clients_service_guest.sql",
    "Service guest client",
  )
  if (!ok) {
    console.warn(
      "\nМиграция гостевого клиента — выполните SQL в Supabase → SQL Editor:\n" +
        "  supabase/migrations/20260725120000_clients_service_guest.sql\n",
    )
  }
  return ok
}

async function ensureAppUser(admin, { email, password, name, role }) {
  const { data: list, error: listErr } = await admin.auth.admin.listUsers()
  if (listErr) {
    console.error("List users error:", listErr.message)
    process.exit(1)
  }

  const matches = list?.users?.filter((u) => u.email?.toLowerCase() === email) ?? []
  const primary = matches[0]
  let userId = primary?.id

  if (primary) {
    const { error } = await admin.auth.admin.updateUserById(primary.id, {
      email_confirm: true,
      password,
    })
    if (error) {
      console.error(`Update ${role} error:`, error.message)
      process.exit(1)
    }
    console.log(`${role} updated:`, email)
    for (const dup of matches.slice(1)) {
      await admin.auth.admin.deleteUser(dup.id)
      console.log("Removed duplicate:", dup.id)
    }
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })
    if (error) {
      console.error(`Create ${role} error:`, error.message)
      process.exit(1)
    }
    userId = data.user?.id
    console.log(`${role} created:`, email)
  }

  if (userId) {
    await admin.from("profiles").upsert({
      id: userId,
      role,
      email,
      name,
    })
  }
}

async function removeLegacyBarber(admin) {
  const { data: list } = await admin.auth.admin.listUsers()
  const legacy = list?.users?.filter((u) => u.email?.toLowerCase() === LEGACY_BARBER_EMAIL) ?? []
  for (const user of legacy) {
    await admin.auth.admin.deleteUser(user.id)
    console.log("Removed legacy barber:", LEGACY_BARBER_EMAIL)
  }
}

async function ensureUsers() {
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } })
  await ensureAppUser(admin, {
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    name: ADMIN_NAME,
    role: "admin",
  })
  await ensureAppUser(admin, {
    email: BARBER_VAMPILOVA_EMAIL,
    password: BARBER_VAMPILOVA_PASSWORD,
    name: BARBER_VAMPILOVA_NAME,
    role: "barber",
  })
  await ensureAppUser(admin, {
    email: BARBER_SHELEKHOV_EMAIL,
    password: BARBER_SHELEKHOV_PASSWORD,
    name: BARBER_SHELEKHOV_NAME,
    role: "barber",
  })
  await removeLegacyBarber(admin)

  if (anonKey) {
    const client = createClient(url, anonKey)
    for (const creds of [
      { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, label: "admin" },
      { email: BARBER_VAMPILOVA_EMAIL, password: BARBER_VAMPILOVA_PASSWORD, label: "barber-vampilova" },
      { email: BARBER_SHELEKHOV_EMAIL, password: BARBER_SHELEKHOV_PASSWORD, label: "barber-shelekhov" },
    ]) {
      const { error: signInErr } = await client.auth.signInWithPassword(creds)
      if (signInErr) {
        console.warn(`Sign-in test (${creds.label}):`, signInErr.message)
        continue
      }
      const { count, error } = await client.from("services").select("*", { count: "exact", head: true })
      if (error) console.warn(`Data test (${creds.label}):`, error.message)
      else console.log(`OK (${creds.label}) — services:`, count)
      await client.auth.signOut()
    }
  }
}

const schemaOk = await applySchema()
const rolesOk = await applyRolesMigration()
const profileFixOk = await applyProfileFixMigration()
const customPriceOk = await applyServicesCustomPriceMigration()
const phoneUniqueOk = await applyClientsPhoneUniqueMigration()
const serviceGuestOk = await applyServiceGuestMigration()
await ensureUsers()

console.log("\n--- Аккаунты ---")
console.log("Админ:              ", ADMIN_EMAIL, "/", ADMIN_PASSWORD)
console.log("Планшет Вампилова:  ", BARBER_VAMPILOVA_EMAIL, "/", BARBER_VAMPILOVA_PASSWORD)
console.log("Планшет Шелехов:    ", BARBER_SHELEKHOV_EMAIL, "/", BARBER_SHELEKHOV_PASSWORD)
console.log("\nДля вкладки «Пользователи» разверните Edge Function:")
console.log("  pnpm run db:deploy-functions\n")

if (!schemaOk || !rolesOk || !profileFixOk || !customPriceOk || !phoneUniqueOk || !serviceGuestOk) {
  console.log("Если миграции не применились — выполните SQL в Supabase SQL Editor.\n")
}
