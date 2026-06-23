"use client"

import { Scissors, Wallet, AlertCircle, Users } from "lucide-react"
import type { useDatabase } from "@/lib/store"
import { formatMoney, isSameDay, formatPhone } from "@/lib/store"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

type Store = ReturnType<typeof useDatabase>

export function Dashboard({ store, onGoToClients }: { store: Store; onGoToClients: () => void }) {
  const { db } = store

  const todayVisits = db.visits.filter((v) => isSameDay(v.createdAt))
  const todayCount = todayVisits.length
  const todayRevenue = todayVisits.filter((v) => v.paid).reduce((sum, v) => sum + v.price, 0)
  const unpaidCount = db.visits.filter((v) => !v.paid).length
  const unpaidSum = db.visits.filter((v) => !v.paid).reduce((sum, v) => sum + v.price, 0)

  // Стрижки по мастерам (всего)
  const perEmployee = db.employees
    .map((e) => ({
      name: e.name,
      count: db.visits.filter((v) => v.employeeId === e.id).length,
    }))
    .sort((a, b) => b.count - a.count)
  const maxEmp = Math.max(1, ...perEmployee.map((e) => e.count))

  // Топ клиентов по числу стрижек
  const topClients = db.clients
    .map((c) => ({
      ...c,
      count: db.visits.filter((v) => v.clientId === c.id).length,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-sm font-semibold text-muted-foreground">Сегодня</h2>

      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={Scissors} label="Стрижек" value={String(todayCount)} />
        <StatCard icon={Wallet} label="Выручка" value={formatMoney(todayRevenue)} />
      </div>

      <Card className="flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-card-foreground">Не оплачено</p>
            <p className="text-xs text-muted-foreground">{unpaidCount} стрижек на {formatMoney(unpaidSum)}</p>
          </div>
        </div>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Стрижки по мастерам</h2>
        <Card className="flex flex-col gap-3 p-4">
          {perEmployee.length === 0 && (
            <p className="text-sm text-muted-foreground">Нет мастеров</p>
          )}
          {perEmployee.map((e) => (
            <div key={e.name} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-card-foreground">{e.name}</span>
                <span className="text-muted-foreground">{e.count}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${(e.count / maxEmp) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </Card>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Постоянные клиенты</h2>
        <Card className="flex flex-col divide-y divide-border p-0">
          {topClients.length === 0 ? (
            <div className="flex flex-col items-center gap-3 p-6 text-center">
              <Users className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">Пока нет стрижек. Добавьте клиента и отметьте визит.</p>
              <Button size="sm" onClick={onGoToClients}>
                Перейти к клиентам
              </Button>
            </div>
          ) : (
            topClients.map((c, i) => (
              <div key={c.id} className="flex items-center justify-between gap-3 p-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">
                    {i + 1}
                  </span>
                  <div className="leading-tight">
                    <p className="text-sm font-medium text-card-foreground">{c.name || "Без имени"}</p>
                    <p className="text-xs text-muted-foreground">{formatPhone(c.phone)}</p>
                  </div>
                </div>
                <span className="flex items-center gap-1 text-sm font-semibold text-primary">
                  <Scissors className="h-4 w-4" aria-hidden="true" />
                  {c.count}
                </span>
              </div>
            ))
          )}
        </Card>
      </section>
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Scissors
  label: string
  value: string
}) {
  return (
    <Card className="flex flex-col gap-2 p-4">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="leading-tight">
        <p className="text-2xl font-bold text-card-foreground">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </Card>
  )
}
