"use client"

import { useState } from "react"
import { BarChart3, Users, Scissors, UserCog, CreditCard, ChevronDown, LogOut, MapPin } from "lucide-react"
import { useDatabase, branchName, type BranchId } from "@/lib/store"
import { useAuth } from "@/lib/auth-local"
import { LoginScreen } from "@/components/login-screen"
import { BranchSelect } from "@/components/branch-select"
import { Dashboard } from "@/components/dashboard"
import { ClientsSection } from "@/components/clients-section"
import { ServicesSection } from "@/components/services-section"
import { EmployeesSection } from "@/components/employees-section"
import { PaymentsSection } from "@/components/payments-section"
import { cn } from "@/lib/utils"

export default function Page() {
  const auth = useAuth()

  if (!auth.ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-muted-foreground">
        Загрузка…
      </div>
    )
  }

  if (!auth.authed) return <LoginScreen auth={auth} />
  if (!auth.branchId)
    return <BranchSelect onSelect={(id) => auth.setBranch(id)} onLogout={auth.logout} />

  return (
    <AppMain
      branchId={auth.branchId}
      onSwitchBranch={() => auth.setBranch(null)}
      onLogout={auth.logout}
    />
  )
}

type Tab = "home" | "clients" | "services" | "employees" | "payments"

const tabs: { id: Tab; label: string; icon: typeof BarChart3 }[] = [
  { id: "home", label: "Аналитика", icon: BarChart3 },
  { id: "clients", label: "Клиенты", icon: Users },
  { id: "services", label: "Услуги", icon: Scissors },
  { id: "employees", label: "Мастера", icon: UserCog },
  { id: "payments", label: "Оплата", icon: CreditCard },
]

function AppMain({
  branchId,
  onSwitchBranch,
  onLogout,
}: {
  branchId: BranchId
  onSwitchBranch: () => void
  onLogout: () => void
}) {
  const store = useDatabase(branchId)
  const [tab, setTab] = useState<Tab>("home")
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-primary px-4 py-3 text-primary-foreground">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-foreground/15">
          <Scissors className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="leading-tight">
          <h1 className="text-lg font-bold tracking-tight">Чик Чик</h1>
          <p className="text-xs text-primary-foreground/70">Учёт клиентов и стрижек</p>
        </div>

        <div className="relative ml-auto">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-lg bg-primary-foreground/15 px-3 py-1.5 text-sm font-medium"
          >
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {branchName(branchId)}
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          </button>
          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                aria-hidden="true"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onSwitchBranch()
                  }}
                  className="flex w-full items-center gap-2 px-4 py-3 text-sm transition-colors hover:bg-accent"
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  Сменить филиал
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onLogout()
                  }}
                  className="flex w-full items-center gap-2 border-t border-border px-4 py-3 text-sm text-destructive transition-colors hover:bg-accent"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Выйти
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      <main className="flex-1 px-4 pb-28 pt-4">
        {!store.ready ? (
          <div className="flex h-64 items-center justify-center text-muted-foreground">
            Загрузка…
          </div>
        ) : (
          <>
            {tab === "home" && <Dashboard store={store} onGoToClients={() => setTab("clients")} />}
            {tab === "clients" && <ClientsSection store={store} />}
            {tab === "services" && <ServicesSection store={store} />}
            {tab === "employees" && <EmployeesSection store={store} />}
            {tab === "payments" && <PaymentsSection store={store} />}
          </>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 mx-auto flex w-full max-w-md items-stretch border-t border-border bg-card">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
