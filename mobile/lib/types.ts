export const BRANCHES = [
  { id: "vampilova", name: "Вампилова" },
  { id: "shelekhov", name: "Шелехов" },
] as const

export type BranchId = (typeof BRANCHES)[number]["id"]

export const FREE_EVERY = 6

/** Служебный номер гостя без регистрации (по одному на филиал). */
export const SERVICE_CLIENT_PHONE = "88000000000"
export const SERVICE_CLIENT_NAME = "Гость (без регистрации)"

export const ADMIN_EMAIL = "chikchik38@gmail.com"
export const ADMIN_PASSWORD = "akzirtskihc83"
export const ADMIN_NAME = "Администратор"

/** Планшет на филиале Вампилова */
export const BARBER_VAMPILOVA_EMAIL = "vampilova.tablet@chikchik.ru"
export const BARBER_VAMPILOVA_PASSWORD = "planwamp2026"
export const BARBER_VAMPILOVA_NAME = "Планшет · Вампилова"

/** Планшет на филиале Шелехов */
export const BARBER_SHELEKHOV_EMAIL = "shelekhov.tablet@chikchik.ru"
export const BARBER_SHELEKHOV_PASSWORD = "planshel2026"
export const BARBER_SHELEKHOV_NAME = "Планшет · Шелехов"

export const BARBER_ACCOUNTS = [
  {
    email: BARBER_VAMPILOVA_EMAIL,
    password: BARBER_VAMPILOVA_PASSWORD,
    branchId: "vampilova" as const,
    name: BARBER_VAMPILOVA_NAME,
  },
  {
    email: BARBER_SHELEKHOV_EMAIL,
    password: BARBER_SHELEKHOV_PASSWORD,
    branchId: "shelekhov" as const,
    name: BARBER_SHELEKHOV_NAME,
  },
] as const

/** @deprecated старый общий аккаунт */
export const BARBER_EMAIL = BARBER_VAMPILOVA_EMAIL
/** @deprecated */
export const BARBER_PASSWORD = BARBER_VAMPILOVA_PASSWORD
/** @deprecated */
export const BARBER_NAME = BARBER_VAMPILOVA_NAME

export const BUILTIN_USER_EMAILS = [
  ADMIN_EMAIL,
  ...BARBER_ACCOUNTS.map((a) => a.email),
] as const

export function isBuiltinUser(email: string) {
  return (BUILTIN_USER_EMAILS as readonly string[]).includes(email.trim().toLowerCase())
}

export function barberBranchForEmail(email: string): BranchId | null {
  const account = BARBER_ACCOUNTS.find((a) => a.email === email.trim().toLowerCase())
  return account?.branchId ?? null
}

export function matchBuiltinAccount(email: string, password: string) {
  const trimmed = email.trim().toLowerCase()
  if (trimmed === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    return { email: trimmed, password }
  }
  const barber = BARBER_ACCOUNTS.find((a) => a.email === trimmed && a.password === password)
  if (barber) return { email: trimmed, password }
  return null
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
  /** При записи можно указать любую цену вручную */
  allowCustomPrice: boolean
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
  /** Участвует в программе «каждая 6-я бесплатная» */
  participatesInBonus: boolean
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
