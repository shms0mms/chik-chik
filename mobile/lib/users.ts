import type { AppRole, AppUser } from "./types"
import { getSupabase } from "./supabase"

function mapAppUser(row: {
  id: string
  email: string | null
  name: string
  role: AppRole
  created_at: string
}): AppUser {
  return {
    id: row.id,
    email: row.email ?? "",
    name: row.name,
    role: row.role,
    createdAt: new Date(row.created_at).getTime(),
  }
}

export async function listAppUsers(): Promise<AppUser[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, name, role, created_at")
    .order("created_at")
  if (error) throw new Error(error.message)
  return (data ?? []).map(mapAppUser)
}

async function invokeManageUsers(action: string, payload: Record<string, unknown>) {
  const supabase = getSupabase()
  const { data, error } = await supabase.functions.invoke("manage-users", {
    body: { action, payload },
  })

  if (error) {
    throw new Error(
      error.message.includes("FunctionsFetchError") || error.message.includes("Failed to send")
        ? "Функция manage-users не развёрнута. Запустите: pnpm run db:deploy-functions"
        : error.message,
    )
  }

  const result = data as { error?: string; ok?: boolean } | null
  if (result?.error) throw new Error(result.error)
  return result
}

export async function createAppUser(input: {
  email: string
  password: string
  name: string
  role: AppRole
}) {
  await invokeManageUsers("create", {
    email: input.email.trim().toLowerCase(),
    password: input.password,
    name: input.name.trim(),
    role: input.role,
  })
}

export async function updateAppUser(input: {
  id: string
  email?: string
  password?: string
  name?: string
  role?: AppRole
}) {
  await invokeManageUsers("update", {
    id: input.id,
    email: input.email?.trim().toLowerCase(),
    password: input.password || undefined,
    name: input.name?.trim(),
    role: input.role,
  })
}

export async function deleteAppUser(id: string) {
  await invokeManageUsers("delete", { id })
}
