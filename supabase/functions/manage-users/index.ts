import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "npm:@supabase/supabase-js@2"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

type AppRole = "admin" | "barber"

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors })
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")

    if (!supabaseUrl || !serviceKey || !anonKey) {
      throw new Error("Server misconfigured")
    }

    const authHeader = req.headers.get("Authorization")
    if (!authHeader) throw new Error("Unauthorized")

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    })

    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser()
    if (userErr || !user) throw new Error("Unauthorized")

    const { data: caller } = await adminClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle()
    if (caller?.role !== "admin") throw new Error("Forbidden")

    const { action, payload } = await req.json()

    if (action === "create") {
      const email = String(payload?.email ?? "")
        .trim()
        .toLowerCase()
      const password = String(payload?.password ?? "")
      const name = String(payload?.name ?? "").trim()
      const role: AppRole = payload?.role === "admin" ? "admin" : "barber"

      if (!email || !password) throw new Error("Email and password required")

      const { data, error } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      })
      if (error) throw error
      if (!data.user) throw new Error("User not created")

      const { error: profileErr } = await adminClient.from("profiles").upsert({
        id: data.user.id,
        role,
        email,
        name,
      })
      if (profileErr) throw profileErr

      return json({ ok: true, id: data.user.id })
    }

    if (action === "update") {
      const id = String(payload?.id ?? "")
      const email = payload?.email ? String(payload.email).trim().toLowerCase() : undefined
      const password = payload?.password ? String(payload.password) : undefined
      const name = payload?.name !== undefined ? String(payload.name).trim() : undefined
      const role: AppRole | undefined =
        payload?.role === "admin" ? "admin" : payload?.role === "barber" ? "barber" : undefined

      if (!id) throw new Error("User id required")
      if (id === user.id && role === "barber") {
        throw new Error("Cannot demote yourself")
      }

      const authUpdate: { email?: string; password?: string; email_confirm?: boolean } = {}
      if (email) authUpdate.email = email
      if (password) authUpdate.password = password
      if (Object.keys(authUpdate).length > 0) {
        authUpdate.email_confirm = true
        const { error } = await adminClient.auth.admin.updateUserById(id, authUpdate)
        if (error) throw error
      }

      const profileUpdate: { email?: string; name?: string; role?: AppRole } = {}
      if (email) profileUpdate.email = email
      if (name !== undefined) profileUpdate.name = name
      if (role) profileUpdate.role = role

      if (Object.keys(profileUpdate).length > 0) {
        const { error } = await adminClient.from("profiles").update(profileUpdate).eq("id", id)
        if (error) throw error
      }

      return json({ ok: true })
    }

    if (action === "delete") {
      const id = String(payload?.id ?? "")
      if (!id) throw new Error("User id required")
      if (id === user.id) throw new Error("Cannot delete yourself")

      const { data: target } = await adminClient
        .from("profiles")
        .select("email")
        .eq("id", id)
        .maybeSingle()
      const targetEmail = (target?.email ?? "").trim().toLowerCase()
      const builtin = [
        "chikchik38@gmail.com",
        "vampilova.tablet@chikchik.ru",
        "shelekhov.tablet@chikchik.ru",
        "parikmacher@chikchik.ru",
      ]
      if (builtin.includes(targetEmail)) {
        throw new Error("Нельзя удалить встроенного пользователя")
      }

      const { error } = await adminClient.auth.admin.deleteUser(id)
      if (error) throw error

      return json({ ok: true })
    }

    throw new Error("Unknown action")
  } catch (e) {
    const message = e instanceof Error ? e.message : "Error"
    const status = message === "Unauthorized" ? 401 : message === "Forbidden" ? 403 : 400
    return json({ error: message }, status)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  })
}
