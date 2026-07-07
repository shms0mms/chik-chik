export const BRANCHES = [
  { id: "vampilova", name: "Вампилова" },
  { id: "shelekhov", name: "Шелехов" },
] as const

export type BranchId = (typeof BRANCHES)[number]["id"]

export const FREE_EVERY = 6

export const ADMIN_EMAIL = "chikchik38@gmail.com"
export const ADMIN_PASSWORD = "akzirtskihc83"
export const ADMIN_NAME = "Администратор"

export const BARBER_EMAIL = "parikmacher@chikchik.ru"
export const BARBER_PASSWORD = "chikchik2026"
export const BARBER_NAME = "Парикмахер"

export const BUILTIN_USER_EMAILS = [ADMIN_EMAIL, BARBER_EMAIL] as const

export function isBuiltinUser(email: string) {
  return (BUILTIN_USER_EMAILS as readonly string[]).includes(email.trim().toLowerCase())
}

/** @deprecated use ADMIN_EMAIL */
export const DEFAULT_EMAIL = ADMIN_EMAIL
/** @deprecated use ADMIN_PASSWORD */
export const DEFAULT_PASSWORD = ADMIN_PASSWORD

export type AppRole = "admin" | "barber"

export type Service = {
  id: string
  name: string
  price: number
  /** Участвует в программе «каждая 6-я бесплатная» */
  countsTowardFree: boolean
}

export type Employee = {
  id: string
  name: string
  branchId: BranchId
}

export type PaymentMethod = {
  id: string
  name: string
}

export type Client = {
  id: string
  name: string
  phone: string
  branchId: BranchId
  createdAt: number
}

export type Visit = {
  id: string
  clientId: string
  serviceId: string
  employeeId: string
  paymentMethodId: string
  branchId: BranchId
  price: number
  free: boolean
  createdAt: number
}

export type User = {
  id: string
  email: string
  name: string
  role: AppRole
}

export type AppUser = {
  id: string
  email: string
  name: string
  role: AppRole
  createdAt: number
}
