"use client"

import { MapPin, Scissors, LogOut } from "lucide-react"
import { BRANCHES, type BranchId } from "@/lib/store"

export function BranchSelect({
  onSelect,
  onLogout,
}: {
  onSelect: (id: BranchId) => void
  onLogout: () => void
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background px-6 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Scissors className="h-8 w-8" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Выберите филиал</h1>
          <p className="text-sm text-muted-foreground">Где вы сегодня работаете?</p>
        </div>
      </div>

      <div className="mt-10 flex flex-col gap-3">
        {BRANCHES.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => onSelect(b.id)}
            className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 text-left transition-colors hover:border-primary hover:bg-accent"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
              <MapPin className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold text-card-foreground">{b.name}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onLogout}
        className="mt-auto flex items-center justify-center gap-2 py-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Выйти
      </button>
    </div>
  )
}
