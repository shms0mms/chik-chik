import type { PaymentMethod, Visit } from "./types"

export function isSbpPaymentName(name: string) {
  const n = name.trim().toLowerCase()
  return n.includes("сбп") || n.includes("перевод")
}

export function visiblePaymentMethods(methods: PaymentMethod[]) {
  return methods.filter((m) => !isSbpPaymentName(m.name))
}

export function normalizeVisitPayments(visits: Visit[], methods: PaymentMethod[]): Visit[] {
  const cash = methods.find((m) => m.name === "Наличные")
  if (!cash) return visits

  const sbpIds = new Set(methods.filter((m) => isSbpPaymentName(m.name)).map((m) => m.id))
  if (sbpIds.size === 0) return visits

  return visits.map((v) =>
    sbpIds.has(v.paymentMethodId) ? { ...v, paymentMethodId: cash.id } : v,
  )
}

export function paymentLabel(methods: PaymentMethod[], paymentMethodId: string) {
  const payment = methods.find((m) => m.id === paymentMethodId)
  if (!payment) return ""
  return isSbpPaymentName(payment.name) ? "Наличные" : payment.name
}
