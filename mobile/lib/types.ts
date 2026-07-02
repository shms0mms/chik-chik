export const BRANCHES = [
  { id: "vampilova", name: "Вампилова" },
  { id: "shelekhov", name: "Шелехов" },
] as const

export type BranchId = (typeof BRANCHES)[number]["id"]

export const FREE_EVERY = 6
export const APP_LOCK_PIN = "56131"
export const DEFAULT_EMAIL = "chikchik38@gmail.com"
export const DEFAULT_PASSWORD = "akzirtskihc83"

export type Service = {
  id: string
  name: string
  price: number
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
}
