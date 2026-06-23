"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

// ---------- Филиалы и лояльность ----------

export const BRANCHES = [
  { id: "vampilova", name: "Вампилова" },
  { id: "shelekhov", name: "Шелехов" },
] as const

export type BranchId = (typeof BRANCHES)[number]["id"]

// Каждая 6-я стрижка клиента — бесплатная
export const FREE_EVERY = 6

export function branchName(id: BranchId) {
  return BRANCHES.find((b) => b.id === id)?.name ?? ""
}

/** Сколько платных стрижек осталось до бесплатной (0 — следующая бесплатная). */
export function untilFree(visitCount: number) {
  const pos = visitCount % FREE_EVERY
  return pos === FREE_EVERY - 1 ? 0 : FREE_EVERY - 1 - pos
}

/** Будет ли следующая стрижка бесплатной. */
export function nextIsFree(visitCount: number) {
  return (visitCount + 1) % FREE_EVERY === 0
}

// ---------- Типы данных ----------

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

export type Database = {
  services: Service[]
  employees: Employee[]
  paymentMethods: PaymentMethod[]
  clients: Client[]
  visits: Visit[]
}

// ---------- Хранилище ----------

const STORAGE_KEY = "chik-chik-db-v2"

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

const seed: Database = {
  services: [
    { id: uid(), name: "Мужская стрижка", price: 800 },
    { id: uid(), name: "Женская стрижка", price: 1500 },
    { id: uid(), name: "Стрижка машинкой", price: 500 },
    { id: uid(), name: "Стрижка бороды", price: 400 },
    { id: uid(), name: "Детская стрижка", price: 600 },
  ],
  employees: [
    { id: uid(), name: "Анна", branchId: "vampilova" },
    { id: uid(), name: "Игорь", branchId: "vampilova" },
    { id: uid(), name: "Марина", branchId: "shelekhov" },
    { id: uid(), name: "Олег", branchId: "shelekhov" },
  ],
  paymentMethods: [
    { id: uid(), name: "Наличные" },
    { id: uid(), name: "Карта" },
    { id: uid(), name: "Перевод (СБП)" },
  ],
  clients: [],
  visits: [],
}

function load(): Database {
  if (typeof window === "undefined") return seed
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
      return seed
    }
    const parsed = JSON.parse(raw) as Database
    return {
      services: parsed.services ?? [],
      employees: parsed.employees ?? [],
      paymentMethods: parsed.paymentMethods ?? [],
      clients: parsed.clients ?? [],
      visits: parsed.visits ?? [],
    }
  } catch {
    return seed
  }
}

function save(db: Database) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  window.dispatchEvent(new Event("chik-chik-db-change"))
}

// ---------- Хук доступа к данным (с привязкой к филиалу) ----------

export function useDatabase(branchId: BranchId) {
  const [fullDb, setFullDb] = useState<Database>(seed)
  const [ready, setReady] = useState(false)
  const dbRef = useRef<Database>(seed)

  useEffect(() => {
    const initial = load()
    dbRef.current = initial
    setFullDb(initial)
    setReady(true)
    const onChange = () => {
      const next = load()
      dbRef.current = next
      setFullDb(next)
    }
    window.addEventListener("chik-chik-db-change", onChange)
    window.addEventListener("storage", onChange)
    return () => {
      window.removeEventListener("chik-chik-db-change", onChange)
      window.removeEventListener("storage", onChange)
    }
  }, [])

  // Чистая мутация: считаем следующее состояние из ref (не из setState-колбэка),
  // чтобы избежать двойного применения в React Strict Mode.
  const mutate = useCallback((fn: (prev: Database) => Database) => {
    const next = fn(dbRef.current)
    dbRef.current = next
    setFullDb(next)
    save(next)
  }, [])

  // Данные, отфильтрованные по текущему филиалу.
  // Услуги и виды оплаты — общие для всей сети.
  const db = useMemo(
    () => ({
      services: fullDb.services,
      paymentMethods: fullDb.paymentMethods,
      employees: fullDb.employees.filter((e) => e.branchId === branchId),
      clients: fullDb.clients.filter((c) => c.branchId === branchId),
      visits: fullDb.visits.filter((v) => v.branchId === branchId),
    }),
    [fullDb, branchId],
  )

  // --- Услуги (общие) ---
  const addService = useCallback(
    (name: string, price: number) =>
      mutate((db) => ({ ...db, services: [...db.services, { id: uid(), name, price }] })),
    [mutate],
  )
  const updateService = useCallback(
    (id: string, name: string, price: number) =>
      mutate((db) => ({
        ...db,
        services: db.services.map((s) => (s.id === id ? { ...s, name, price } : s)),
      })),
    [mutate],
  )
  const removeService = useCallback(
    (id: string) => mutate((db) => ({ ...db, services: db.services.filter((s) => s.id !== id) })),
    [mutate],
  )

  // --- Сотрудники (по филиалу) ---
  const addEmployee = useCallback(
    (name: string) =>
      mutate((db) => ({ ...db, employees: [...db.employees, { id: uid(), name, branchId }] })),
    [mutate, branchId],
  )
  const removeEmployee = useCallback(
    (id: string) => mutate((db) => ({ ...db, employees: db.employees.filter((e) => e.id !== id) })),
    [mutate],
  )

  // --- Виды оплаты (общие) ---
  const addPaymentMethod = useCallback(
    (name: string) =>
      mutate((db) => ({ ...db, paymentMethods: [...db.paymentMethods, { id: uid(), name }] })),
    [mutate],
  )
  const removePaymentMethod = useCallback(
    (id: string) =>
      mutate((db) => ({ ...db, paymentMethods: db.paymentMethods.filter((p) => p.id !== id) })),
    [mutate],
  )

  // --- Клиенты (по филиалу) ---
  const addClient = useCallback(
    (name: string, phone: string) => {
      const id = uid()
      mutate((db) => ({
        ...db,
        clients: [
          ...db.clients,
          { id, name, phone: normalizePhone(phone), branchId, createdAt: Date.now() },
        ],
      }))
      return id
    },
    [mutate, branchId],
  )
  const removeClient = useCallback(
    (id: string) =>
      mutate((db) => ({
        ...db,
        clients: db.clients.filter((c) => c.id !== id),
        visits: db.visits.filter((v) => v.clientId !== id),
      })),
    [mutate],
  )

  // --- Визиты (стрижки) ---
  const addVisit = useCallback(
    (visit: Omit<Visit, "id" | "createdAt" | "branchId">) =>
      mutate((db) => ({
        ...db,
        visits: [...db.visits, { ...visit, id: uid(), branchId, createdAt: Date.now() }],
      })),
    [mutate, branchId],
  )
  const removeVisit = useCallback(
    (id: string) => mutate((db) => ({ ...db, visits: db.visits.filter((v) => v.id !== id) })),
    [mutate],
  )

  return {
    db,
    ready,
    branchId,
    addService,
    updateService,
    removeService,
    addEmployee,
    removeEmployee,
    addPaymentMethod,
    removePaymentMethod,
    addClient,
    removeClient,
    addVisit,
    removeVisit,
  }
}

// ---------- Утилиты ----------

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
