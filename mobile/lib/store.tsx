import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import type { BranchId, Client, Employee, PaymentMethod, Service, Visit } from "./types"
import { normalizeVisitPayments, visiblePaymentMethods } from "./payments"
import {
  addClient as dbAddClient,
  addEmployee as dbAddEmployee,
  addPaymentMethod as dbAddPaymentMethod,
  addService as dbAddService,
  addVisit as dbAddVisit,
  addVisits as dbAddVisits,
  cleanupSbpPayments,
  fetchAllPaymentMethods,
  getClients,
  getEmployees,
  getServices,
  getVisits,
  removeClient as dbRemoveClient,
  removeEmployee as dbRemoveEmployee,
  removePaymentMethod as dbRemovePaymentMethod,
  removeService as dbRemoveService,
  removeVisit as dbRemoveVisit,
  updateEmployee as dbUpdateEmployee,
  updatePaymentMethod as dbUpdatePaymentMethod,
  updateService as dbUpdateService,
} from "./db"

type StoreContextValue = {
  ready: boolean
  loadError: string | null
  services: Service[]
  employees: Employee[]
  paymentMethods: PaymentMethod[]
  clients: Client[]
  visits: Visit[]
  refresh: () => Promise<void>
  addService: (
    name: string,
    price: number,
    countsTowardFree?: boolean,
    allowCustomPrice?: boolean,
  ) => Promise<void>
  updateService: (
    id: string,
    name: string,
    price: number,
    countsTowardFree: boolean,
    allowCustomPrice: boolean,
  ) => Promise<void>
  removeService: (id: string) => Promise<void>
  addEmployee: (name: string, employeeBranchId: BranchId) => Promise<void>
  updateEmployee: (id: string, name: string, employeeBranchId: BranchId) => Promise<void>
  removeEmployee: (id: string) => Promise<void>
  addPaymentMethod: (name: string) => Promise<void>
  updatePaymentMethod: (id: string, name: string) => Promise<void>
  removePaymentMethod: (id: string) => Promise<void>
  addClient: (name: string, phone: string) => Promise<string>
  removeClient: (id: string) => Promise<void>
  addVisit: (visit: Omit<Visit, "id" | "createdAt" | "branchId">) => Promise<void>
  addVisits: (visits: Omit<Visit, "id" | "createdAt" | "branchId">[]) => Promise<void>
  removeVisit: (id: string) => Promise<void>
}

const StoreContext = createContext<StoreContextValue | null>(null)

export function StoreProvider({
  branchId,
  children,
}: {
  branchId: BranchId
  children: ReactNode
}) {
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [services, setServices] = useState<Service[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [visits, setVisits] = useState<Visit[]>([])

  const refresh = useCallback(async () => {
    try {
      setLoadError(null)
      await cleanupSbpPayments().catch(() => {})
      const [s, e, allPayments, c, v] = await Promise.all([
        getServices(),
        getEmployees(branchId),
        fetchAllPaymentMethods(),
        getClients(branchId),
        getVisits(branchId),
      ])
      setServices(s)
      setEmployees(e)
      setPaymentMethods(visiblePaymentMethods(allPayments))
      setClients(c)
      setVisits(normalizeVisitPayments(v, allPayments))
      setReady(true)
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Ошибка загрузки данных"
      setLoadError(msg)
      setReady(true)
    }
  }, [branchId])

  useEffect(() => {
    refresh()
  }, [refresh])

  const wrap =
    <T extends unknown[]>(fn: (...args: T) => Promise<void>) =>
    async (...args: T) => {
      await fn(...args)
      await refresh()
    }

  const value = useMemo<StoreContextValue>(
    () => ({
      ready,
      loadError,
      services,
      employees,
      paymentMethods,
      clients,
      visits,
      refresh,
      addService: wrap(async (name, price, countsTowardFree = true, allowCustomPrice = false) =>
        dbAddService(name, price, countsTowardFree, allowCustomPrice),
      ),
      updateService: wrap(async (id, name, price, countsTowardFree, allowCustomPrice) =>
        dbUpdateService(id, name, price, countsTowardFree, allowCustomPrice),
      ),
      removeService: wrap(async (id) => dbRemoveService(id)),
      addEmployee: wrap(async (name, employeeBranchId) => dbAddEmployee(name, employeeBranchId)),
      updateEmployee: wrap(async (id, name, employeeBranchId) =>
        dbUpdateEmployee(id, name, employeeBranchId),
      ),
      removeEmployee: wrap(async (id) => dbRemoveEmployee(id)),
      addPaymentMethod: wrap(async (name) => dbAddPaymentMethod(name)),
      updatePaymentMethod: wrap(async (id, name) => dbUpdatePaymentMethod(id, name)),
      removePaymentMethod: wrap(async (id) => dbRemovePaymentMethod(id)),
      addClient: async (name, phone) => {
        const id = await dbAddClient(name, phone, branchId)
        await refresh()
        return id
      },
      removeClient: wrap(async (id) => dbRemoveClient(id)),
      addVisit: wrap(async (visit) => dbAddVisit(visit, branchId)),
      addVisits: wrap(async (visits) => dbAddVisits(visits, branchId)),
      removeVisit: wrap(async (id) => dbRemoveVisit(id)),
    }),
    [ready, loadError, services, employees, paymentMethods, clients, visits, refresh, branchId],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error("useStore must be used within StoreProvider")
  return ctx
}
