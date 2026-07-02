import { FREE_EVERY, type BranchId, BRANCHES } from "./types"

export function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export function branchName(id: BranchId) {
  return BRANCHES.find((b) => b.id === id)?.name ?? ""
}

export function untilFree(visitCount: number) {
  const pos = visitCount % FREE_EVERY
  return pos === FREE_EVERY - 1 ? 0 : FREE_EVERY - 1 - pos
}

export function nextIsFree(visitCount: number) {
  return (visitCount + 1) % FREE_EVERY === 0
}

export function normalizePhone(phone: string) {
  return phone.replace(/[^\d+]/g, "")
}

export function formatPhone(phone: string) {
  const digits = phone.replace(/\D/g, "")
  if (digits.length === 11 && (digits[0] === "7" || digits[0] === "8")) {
    const d = digits.slice(1)
    return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8, 10)}`
  }
  return phone
}

export function formatMoney(value: number) {
  return new Intl.NumberFormat("ru-RU").format(value) + " ₽"
}

export function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

export function isSameDay(ts: number, ref = new Date()) {
  const d = new Date(ts)
  return (
    d.getDate() === ref.getDate() &&
    d.getMonth() === ref.getMonth() &&
    d.getFullYear() === ref.getFullYear()
  )
}

export function isSameMonth(ts: number, ref = new Date()) {
  const d = new Date(ts)
  return d.getMonth() === ref.getMonth() && d.getFullYear() === ref.getFullYear()
}

export function monthLabel(year: number, month: number) {
  return new Date(year, month, 1).toLocaleDateString("ru-RU", {
    month: "short",
  })
}

export function isTablet(width: number) {
  return width >= 768
}
