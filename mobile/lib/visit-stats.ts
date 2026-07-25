import type { Employee, PaymentMethod, Visit } from "./types"
import { isSbpPaymentName } from "./payments"

export type EmployeeDayStats = {
  id: string
  name: string
  totalCount: number
  paidCount: number
  freeCount: number
  cashRevenue: number
  cardRevenue: number
}

export function isCashPayment(methods: PaymentMethod[], paymentMethodId: string) {
  const payment = methods.find((m) => m.id === paymentMethodId)
  if (!payment) return false
  return payment.name === "Наличные" || isSbpPaymentName(payment.name)
}

export function isCardPayment(methods: PaymentMethod[], paymentMethodId: string) {
  const payment = methods.find((m) => m.id === paymentMethodId)
  if (!payment) return false
  return payment.name === "Карта"
}

export function computePaymentTotals(
  visits: Visit[],
  paymentMethods: PaymentMethod[],
  predicate?: (visit: Visit) => boolean,
) {
  const paidVisits = visits.filter((v) => !v.free && (!predicate || predicate(v)))
  const cashRevenue = paidVisits
    .filter((v) => isCashPayment(paymentMethods, v.paymentMethodId))
    .reduce((sum, v) => sum + v.price, 0)
  const cardRevenue = paidVisits
    .filter((v) => isCardPayment(paymentMethods, v.paymentMethodId))
    .reduce((sum, v) => sum + v.price, 0)

  return {
    cashRevenue,
    cardRevenue,
    totalRevenue: cashRevenue + cardRevenue,
  }
}

export function computeEmployeeStats(
  visits: Visit[],
  employees: Employee[],
  paymentMethods: PaymentMethod[],
  predicate?: (visit: Visit) => boolean,
): EmployeeDayStats[] {
  return employees
    .map((employee) => {
      const empVisits = visits.filter(
        (v) => v.employeeId === employee.id && (!predicate || predicate(v)),
      )
      const paidVisits = empVisits.filter((v) => !v.free)
      const freeVisits = empVisits.filter((v) => v.free)
      const cashRevenue = paidVisits
        .filter((v) => isCashPayment(paymentMethods, v.paymentMethodId))
        .reduce((sum, v) => sum + v.price, 0)
      const cardRevenue = paidVisits
        .filter((v) => isCardPayment(paymentMethods, v.paymentMethodId))
        .reduce((sum, v) => sum + v.price, 0)

      return {
        id: employee.id,
        name: employee.name,
        totalCount: empVisits.length,
        paidCount: paidVisits.length,
        freeCount: freeVisits.length,
        cashRevenue,
        cardRevenue,
      }
    })
    .sort((a, b) => b.totalCount - a.totalCount)
}
