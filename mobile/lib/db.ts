import type { PostgrestError } from "@supabase/supabase-js"
import type { AppRole, BranchId, Client, Employee, PaymentMethod, Service, Visit } from "./types"
import { supabase } from "./supabase"

function throwIf(error: PostgrestError | null) {
  if (error) throw new Error(error.message)
}

function mapService(row: {
  id: string
  name: string
  price: number | string
  counts_toward_free?: boolean
}): Service {
  return {
    id: row.id,
    name: row.name,
    price: Number(row.price),
    countsTowardFree: row.counts_toward_free ?? true,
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
}): Client {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    branchId: row.branch_id,
    createdAt: new Date(row.created_at).getTime(),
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

export async function addService(name: string, price: number, countsTowardFree = true) {
  const { error } = await supabase
    .from("services")
    .insert({ name, price, counts_toward_free: countsTowardFree })
  throwIf(error)
}

export async function updateService(
  id: string,
  name: string,
  price: number,
  countsTowardFree: boolean,
) {
  const { error } = await supabase
    .from("services")
    .update({ name, price, counts_toward_free: countsTowardFree })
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

export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  const { data, error } = await supabase.from("payment_methods").select("*").order("name")
  throwIf(error)
  return (data ?? []).map(mapPayment)
}

export async function addPaymentMethod(name: string) {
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

export async function getClients(branchId: BranchId): Promise<Client[]> {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("branch_id", branchId)
    .order("created_at", { ascending: false })
  throwIf(error)
  return (data ?? []).map(mapClient)
}

export async function addClient(name: string, phone: string, branchId: BranchId) {
  const normalized = phone.replace(/[^\d+]/g, "")
  const { data, error } = await supabase
    .from("clients")
    .insert({ name, phone: normalized, branch_id: branchId })
    .select("id")
    .single()
  throwIf(error)
  return data!.id as string
}

export async function removeClient(id: string) {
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

export async function fetchUserRole(): Promise<{ role: AppRole; name: string }> {
  const { data: role, error } = await supabase.rpc("sync_my_profile")
  if (error) throw new Error(error.message)

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error("Not authenticated")

  const { data: profile, error: profileErr } = await supabase
    .from("profiles")
    .select("name")
    .eq("id", user.id)
    .maybeSingle()
  if (profileErr) throw new Error(profileErr.message)

  return {
    role: role === "admin" ? "admin" : "barber",
    name: profile?.name ?? "",
  }
}
