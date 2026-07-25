import { FREE_EVERY, type BranchId, BRANCHES, type Client, type Service, type Visit, SERVICE_CLIENT_PHONE } from "./types"

export function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export function branchName(id: BranchId) {
  return BRANCHES.find((b) => b.id === id)?.name ?? ""
}

export function isServiceClient(client: Pick<Client, "phone" | "participatesInBonus">) {
  return !client.participatesInBonus || client.phone === SERVICE_CLIENT_PHONE
}

export function formatClientPhone(client: Pick<Client, "phone" | "participatesInBonus">) {
  if (isServiceClient(client)) return "без номера"
  return formatPhone(client.phone)
}

export function countQualifyingVisits(
  visits: Visit[],
  clientId: string,
  services: Service[],
  client?: Pick<Client, "participatesInBonus" | "phone">,
) {
  if (client && isServiceClient(client)) return 0
  const qualifying = new Set(
    services.filter((s) => s.countsTowardFree).map((s) => s.id),
  )
  return visits.filter((v) => v.clientId === clientId && qualifying.has(v.serviceId)).length
}

export function untilFree(qualifyingVisitCount: number) {
  const pos = qualifyingVisitCount % FREE_EVERY
  return pos === FREE_EVERY - 1 ? 0 : FREE_EVERY - 1 - pos
}

export function nextIsFree(qualifyingVisitCount: number) {
  return (qualifyingVisitCount + 1) % FREE_EVERY === 0
}

export const PHONE_DIGITS = 11

/** Приводит номер к виду 8XXXXXXXXXX (11 цифр). */
export function normalizePhone(phone: string) {
  let digits = phone.replace(/\D/g, "")
  if (digits.length === 11 && digits[0] === "7") {
    digits = "8" + digits.slice(1)
  } else if (digits.length === 10 && digits[0] === "9") {
    digits = "8" + digits
  }
  return digits.slice(0, PHONE_DIGITS)
}

export function isValidPhone(phone: string) {
  const digits = normalizePhone(phone)
  return /^8\d{10}$/.test(digits)
}

/** Маска ввода: 8 (XXX) XXX-XX-XX */
export function formatPhoneInput(value: string) {
  const digits = normalizePhone(value)
  if (digits.length === 0) return ""
  if (digits.length <= 1) return digits
  if (digits.length <= 4) return `${digits[0]} (${digits.slice(1)}`
  if (digits.length <= 7) return `${digits[0]} (${digits.slice(1, 4)}) ${digits.slice(4)}`
  if (digits.length <= 9) {
    return `${digits[0]} (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`
  }
  return `${digits[0]} (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`
}

export function formatPhone(phone: string) {
  const digits = normalizePhone(phone)
  if (isValidPhone(digits)) {
    const d = digits.slice(1)
    return `8 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8, 10)}`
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

export function formatDateShort(ts: number) {
  return new Date(ts).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function formatDateRange(fromMs: number, toMs: number) {
  if (startOfDay(fromMs) === startOfDay(toMs)) {
    return formatDateShort(fromMs)
  }
  return `${formatDateShort(fromMs)} – ${formatDateShort(toMs)}`
}

export function startOfDay(d: Date | number) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x.getTime()
}

export function endOfDay(d: Date | number) {
  const x = new Date(d)
  x.setHours(23, 59, 59, 999)
  return x.getTime()
}

export function isInDateRange(ts: number, fromMs: number, toMs: number) {
  return ts >= startOfDay(fromMs) && ts <= endOfDay(toMs)
}

export function eachDayInRange(fromMs: number, toMs: number) {
  const days: number[] = []
  const cur = new Date(startOfDay(fromMs))
  const end = startOfDay(toMs)
  while (cur.getTime() <= end) {
    days.push(cur.getTime())
    cur.setDate(cur.getDate() + 1)
  }
  return days
}

export function dayLabel(ts: number) {
  return new Date(ts).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })
}

export function isTablet(width: number) {
  return width >= 768
}

/** Суббота 00:00 — начало рабочей недели (сб–пт). */
export function getBusinessWeekStart(ref = new Date()) {
  const d = new Date(ref)
  d.setHours(0, 0, 0, 0)
  const daysSinceSaturday = (d.getDay() + 1) % 7
  d.setDate(d.getDate() - daysSinceSaturday)
  return d.getTime()
}

export function getBusinessWeekEnd(weekStartMs: number) {
  const end = new Date(weekStartMs)
  end.setDate(end.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return end.getTime()
}

export function isInBusinessWeek(ts: number, weekStartMs: number) {
  const end = getBusinessWeekEnd(weekStartMs)
  return ts >= weekStartMs && ts <= end
}

export function formatWeekRange(weekStartMs: number) {
  const start = new Date(weekStartMs)
  const end = new Date(getBusinessWeekEnd(weekStartMs))
  const fmt = (d: Date) =>
    d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" })
  return `${fmt(start)} – ${fmt(end)}`
}

export function listBusinessWeeks(count: number, from = new Date()) {
  let start = getBusinessWeekStart(from)
  const weeks: { start: number; label: string }[] = []
  for (let i = 0; i < count; i++) {
    weeks.push({ start, label: formatWeekRange(start) })
    const prev = new Date(start)
    prev.setDate(prev.getDate() - 7)
    start = prev.getTime()
  }
  return weeks
}

export function shiftBusinessWeek(weekStartMs: number, deltaWeeks: number) {
  const d = new Date(weekStartMs)
  d.setDate(d.getDate() + deltaWeeks * 7)
  return d.getTime()
}
