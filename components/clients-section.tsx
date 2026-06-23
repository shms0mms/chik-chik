"use client"

import { useMemo, useState } from "react"
import { Plus, Search, Scissors, Phone, Trash2, UserPlus } from "lucide-react"
import type { useDatabase } from "@/lib/store"
import { formatPhone, normalizePhone } from "@/lib/store"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { VisitDialog } from "@/components/visit-dialog"

type Store = ReturnType<typeof useDatabase>

export function ClientsSection({ store }: { store: Store }) {
  const { db, addClient, removeClient } = store
  const [query, setQuery] = useState("")
  const [addOpen, setAddOpen] = useState(false)
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [visitClientId, setVisitClientId] = useState<string | null>(null)

  const clients = useMemo(() => {
    const q = query.trim().toLowerCase()
    const qPhone = normalizePhone(query)
    return db.clients
      .map((c) => ({
        ...c,
        count: db.visits.filter((v) => v.clientId === c.id).length,
      }))
      .filter((c) => {
        if (!q) return true
        return (
          c.name.toLowerCase().includes(q) ||
          (qPhone.length > 0 && c.phone.includes(qPhone))
        )
      })
      .sort((a, b) => b.createdAt - a.createdAt)
  }, [db.clients, db.visits, query])

  function handleAdd() {
    if (!phone.trim()) return
    addClient(name.trim(), phone.trim())
    setName("")
    setPhone("")
    setAddOpen(false)
  }

  const visitClient = db.clients.find((c) => c.id === visitClientId) ?? null

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по имени или телефону"
          className="pl-9"
          inputMode="tel"
        />
      </div>

      <Button size="lg" className="h-12 text-base" onClick={() => setAddOpen(true)}>
        <UserPlus className="h-5 w-5" aria-hidden="true" />
        Новый клиент
      </Button>

      <div className="flex flex-col gap-2">
        {clients.length === 0 ? (
          <Card className="p-6 text-center text-sm text-muted-foreground">
            {query ? "Клиенты не найдены." : "Список клиентов пуст. Добавьте первого клиента."}
          </Card>
        ) : (
          clients.map((c) => (
            <Card key={c.id} className="flex items-center justify-between gap-3 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground">
                  {(c.name || "?").slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-semibold text-card-foreground">
                    {c.name || "Без имени"}
                  </p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Phone className="h-3 w-3" aria-hidden="true" />
                    {formatPhone(c.phone)}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-primary">
                    <Scissors className="h-3 w-3" aria-hidden="true" />
                    {c.count} стрижек
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <Button size="sm" onClick={() => setVisitClientId(c.id)}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Стрижка
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Удалить клиента ${c.name || formatPhone(c.phone)}?`)) removeClient(c.id)
                  }}
                  className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Удалить
                </button>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Диалог добавления клиента */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новый клиент</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="client-phone">Телефон</Label>
              <Input
                id="client-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+7 (___) ___-__-__"
                inputMode="tel"
                autoFocus
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="client-name">Имя (необязательно)</Label>
              <Input
                id="client-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например: Сергей"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleAdd} disabled={!phone.trim()}>
              Добавить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Диалог записи стрижки */}
      <VisitDialog
        store={store}
        client={visitClient}
        open={visitClient !== null}
        onClose={() => setVisitClientId(null)}
      />
    </div>
  )
}
