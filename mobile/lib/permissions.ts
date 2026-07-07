import type { AppRole, User } from "./types"

export function isAdmin(user: User | null | undefined) {
  return user?.role === "admin"
}

export function isBarber(user: User | null | undefined) {
  return user?.role === "barber"
}

export function canDeleteClient(user: User | null | undefined) {
  return isAdmin(user)
}

export function canDeleteVisit(user: User | null | undefined) {
  return isAdmin(user)
}

export function canManageSettings(user: User | null | undefined) {
  return isAdmin(user)
}

export function canManageUsers(user: User | null | undefined) {
  return isAdmin(user)
}

export function roleLabel(role: AppRole) {
  return role === "admin" ? "Администратор" : "Парикмахер"
}
