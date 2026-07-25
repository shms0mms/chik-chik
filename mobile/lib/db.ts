import type { PostgrestError } from "@supabase/supabase-js"
import type { AppRole, BranchId, Client, Employee, PaymentMethod, Service, Visit } from "./types"
import { SERVICE_CLIENT_NAME, SERVICE_CLIENT_PHONE } from "./types"
import { isSbpPaymentName, visiblePaymentMethods } from "./payments"
import { supabase } from "./supabase"
import { isValidPhone, normalizePhone } from "./utils"

function throwIf(error: PostgrestError | null) {
  if (error) throw new Error(error.message)
}

function mapService(row: {
  id: string
  name: string
  price: number | string
  counts_toward_free?: boolean
  allow_custom_price?: boolean
}): Service {
  return {
    id: row.id,
    name: row.name,
    price: Number(row.price),
    countsTowardFree: row.counts_toward_free ?? true,
    allowCustomPrice: row.allow_custom_price ?? false,
  }
}

function mapEmployee(row: { id: string; name: string; branch_id: BranchId }): Employee {
  return { id: row.id, name: row.name, branchId: row.branch_id }
}

function mapPayment(row: { id: string; name: string }): PaymentMethod {
  return { id: row.id, name: row.name }
}

function mapClient(row: {
  id: string
  name: string
  phone: string
  branch_id: BranchId
  created_at: string
  participates_in_bonus?: boolean
}): Client {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    branchId: row.branch_id,
    createdAt: new Date(row.created_at).getTime(),
    participatesInBonus: row.participates_in_bonus ?? true,
  }
}

function mapVisit(row: {
  id: string
  client_id: string
  service_id: string
  employee_id: string
  payment_method_id: string | null
  branch_id: BranchId
  price: number | string
  free: boolean
  created_at: string
}): Visit {
  return {
    id: row.id,
    clientId: row.client_id,
    serviceId: row.service_id,
    employeeId: row.employee_id,
    paymentMethodId: row.payment_method_id ?? "",
    branchId: row.branch_id,
    price: Number(row.price),
    free: row.free,
    createdAt: new Date(row.created_at).getTime(),
  }
}

export async function initDatabase() {
  const { error } = await supabase.from("services").select("id").limit(1)
  if (error?.code === "PGRST205" || error?.message.includes("does not exist")) {
    throw new Error(
      "Таблицы в Supabase ещё не созданы. Запустите: pnpm run db:setup",
    )
  }
  throwIf(error)
}

export async function getServices(): Promise<Service[]> {
  const { data, error } = await supabase.from("services").select("*").order("name")
  throwIf(error)
  return (data ?? []).map(mapService)
}

export async function addService(
  name: string,
  price: number,
  countsTowardFree = true,
  allowCustomPrice = false,
) {
  const { error } = await supabase
    .from("services")
    .insert({
      name,
      price,
      counts_toward_free: countsTowardFree,
      allow_custom_price: allowCustomPrice,
    })
  throwIf(error)
}

export async function updateService(
  id: string,
  name: string,
  price: number,
  countsTowardFree: boolean,
  allowCustomPrice: boolean,
) {
  const { error } = await supabase
    .from("services")
    .update({
      name,
      price,
      counts_toward_free: countsTowardFree,
      allow_custom_price: allowCustomPrice,
    })
    .eq("id", id)
  throwIf(error)
}

export async function removeService(id: string) {
  const { error } = await supabase.from("services").delete().eq("id", id)
  throwIf(error)
}

export async function getEmployees(branchId: BranchId): Promise<Employee[]> {
  const { data, error } = await supabase
    .from("employees")
    .select("*")
    .eq("branch_id", branchId)
    .order("name")
  throwIf(error)
  return (data ?? []).map(mapEmployee)
}

export async function addEmployee(name: string, branchId: BranchId) {
  const { error } = await supabase.from("employees").insert({ name, branch_id: branchId })
  throwIf(error)
}

export async function updateEmployee(id: string, name: string, branchId: BranchId) {
  const { error } = await supabase
    .from("employees")
    .update({ name, branch_id: branchId })
    .eq("id", id)
  throwIf(error)
}

export async function removeEmployee(id: string) {
  const { error } = await supabase.from("employees").delete().eq("id", id)
  throwIf(error)
}

async function fetchAllPaymentMethods(): Promise<PaymentMethod[]> {
  const { data, error } = await supabase.from("payment_methods").select("*").order("name")
  throwIf(error)
  return (data ?? []).map(mapPayment)
}

export { fetchAllPaymentMethods }

export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  return visiblePaymentMethods(await fetchAllPaymentMethods())
}

/** Переводит визиты с СБП на «Наличные» и удаляет способ оплаты (нужны права admin). */
export async function cleanupSbpPayments() {
  const methods = await fetchAllPaymentMethods()
  const cash = methods.find((m) => m.name === "Наличные")
  const sbp = methods.filter((m) => isSbpPaymentName(m.name))
  if (!cash || sbp.length === 0) return

  for (const method of sbp) {
    const { error: moveErr } = await supabase
      .from("visits")
      .update({ payment_method_id: cash.id })
      .eq("payment_method_id", method.id)
    throwIf(moveErr)

    const { error: delErr } = await supabase.from("payment_methods").delete().eq("id", method.id)
    throwIf(delErr)
  }
}

export async function addPaymentMethod(name: string) {
  if (isSbpPaymentName(name)) {
    throw new Error("Способ оплаты «СБП / перевод» больше не используется — выбирайте «Наличные»")
  }
  const { error } = await supabase.from("payment_methods").insert({ name })
  throwIf(error)
}

export async function updatePaymentMethod(id: string, name: string) {
  const { error } = await supabase.from("payment_methods").update({ name }).eq("id", id)
  throwIf(error)
}

export async function removePaymentMethod(id: string) {
  const { error } = await supabase.from("payment_methods").delete().eq("id", id)
  throwIf(error)
}

export async function ensureServiceClient(branchId: BranchId) {
  const { data: existing, error: findErr } = await supabase
    .from("clients")
    .select("id")
    .eq("branch_id", branchId)
    .eq("phone", SERVICE_CLIENT_PHONE)
    .maybeSingle()
  throwIf(findErr)
  if (existing) return

  const { error } = await supabase.from("clients").insert({
    name: SERVICE_CLIENT_NAME,
    phone: SERVICE_CLIENT_PHONE,
    branch_id: branchId,
    participates_in_bonus: false,
  })
  if (error?.code === "23505") return
  throwIf(error)
}

export async function getClients(branchId: BranchId): Promise<Client[]> {
  await ensureServiceClient(branchId)
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("branch_id", branchId)
    .order("created_at", { ascending: false })
  throwIf(error)
  return (data ?? []).map(mapClient)
}

export async function addClient(name: string, phone: string, branchId: BranchId) {
  const normalized = normalizePhone(phone)
  if (!isValidPhone(normalized)) {
    throw new Error("Номер телефона должен начинаться с 8 и содержать 11 цифр")
  }
  if (normalized === SERVICE_CLIENT_PHONE) {
    throw new Error("Этот номер зарезервирован. Для гостей используйте «Гость без регистрации»")
  }

  const { data: existing, error: findErr } = await supabase
    .from("clients")
    .select("id")
    .eq("branch_id", branchId)
    .eq("phone", normalized)
    .maybeSingle()
  throwIf(findErr)
  if (existing) {
    throw new Error("Клиент с таким номером уже зарегистрирован")
  }

  const { data, error } = await supabase
    .from("clients")
    .insert({ name, phone: normalized, branch_id: branchId })
    .select("id")
    .single()
  if (error?.code === "23505") {
    throw new Error("Клиент с таким номером уже зарегистрирован")
  }
  throwIf(error)
  return data!.id as string
}

export async function removeClient(id: string) {
  const { data: client, error: findErr } = await supabase
    .from("clients")
    .select("phone, participates_in_bonus")
    .eq("id", id)
    .maybeSingle()
  throwIf(findErr)
  if (client && (client.phone === SERVICE_CLIENT_PHONE || client.participates_in_bonus === false)) {
    throw new Error("Служебного клиента «Гость» нельзя удалить")
  }

  const { error } = await supabase.from("clients").delete().eq("id", id)
  throwIf(error)
}

export async function getVisits(branchId: BranchId): Promise<Visit[]> {
  const { data, error } = await supabase
    .from("visits")
    .select("*")
    .eq("branch_id", branchId)
    .order("created_at", { ascending: false })
  throwIf(error)
  return (data ?? []).map(mapVisit)
}

export async function addVisit(
  visit: Omit<Visit, "id" | "createdAt" | "branchId">,
  branchId: BranchId,
) {
  const { error } = await supabase.from("visits").insert({
    client_id: visit.clientId,
    service_id: visit.serviceId,
    employee_id: visit.employeeId,
    payment_method_id: visit.paymentMethodId || null,
    branch_id: branchId,
    price: visit.price,
    free: visit.free,
  })
  throwIf(error)
}

export async function addVisits(
  visits: Omit<Visit, "id" | "createdAt" | "branchId">[],
  branchId: BranchId,
) {
  if (visits.length === 0) return
  const rows = visits.map((visit) => ({
    client_id: visit.clientId,
    service_id: visit.serviceId,
    employee_id: visit.employeeId,
    payment_method_id: visit.paymentMethodId || null,
    branch_id: branchId,
    price: visit.price,
    free: visit.free,
  }))
  const { error } = await supabase.from("visits").insert(rows)
  throwIf(error)
}

export async function removeVisit(id: string) {
  const { error } = await supabase.from("visits").delete().eq("id", id)
  throwIf(error)
}

export async function getAllVisits(): Promise<Visit[]> {
  const { data, error } = await supabase
    .from("visits")
    .select("*")
    .order("created_at", { ascending: false })
  throwIf(error)
  return (data ?? []).map(mapVisit)
}

export async function getAllEmployees(): Promise<Employee[]> {
  const { data, error } = await supabase.from("employees").select("*").order("name")
  throwIf(error)
  return (data ?? []).map(mapEmployee)
}

export async function fetchUserRole(userId?: string): Promise<{ role: AppRole; name: string }> {
  const { data: role, error } = await supabase.rpc("sync_my_profile")
  if (error) throw new Error(error.message)

  let id = userId
  if (!id) {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error("Not authenticated")
    id = user.id
  }

  const { data: profile, error: profileErr } = await supabase
    .from("profiles")
    .select("name")
    .eq("id", id)
    .maybeSingle()
  if (profileErr) throw new Error(profileErr.message)

  return {
    role: role === "admin" ? "admin" : "barber",
    name: profile?.name ?? "",
  }
}
