"use client"

import { useState } from "react"
import { Plus, Scissors, Trash2 } from "lucide-react"
import type { useDatabase } from "@/lib/store"
import { formatMoney } from "@/lib/store"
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

type Store = ReturnType<typeof useDatabase>

export function ServicesSection({ store }: { store: Store }) {
  const { db, addService, removeService } = store
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")

  function handleAdd() {
    const p = Number(price)
    if (!name.trim() || Number.isNaN(p) || p < 0) return
    addService(name.trim(), p)
    setName("")
    setPrice("")
    setOpen(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Услуги и стоимость</h2>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Добавить
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {db.services.length === 0 ? (
          <Card className="p-6 text-center text-sm text-muted-foreground">Нет услуг.</Card>
        ) : (
          db.services.map((s) => (
            <Card key={s.id} className="flex items-center justify-between gap-3 p-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                  <Scissors className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-semibold text-card-foreground">{s.name}</p>
                  <p className="text-sm font-medium text-primary">{formatMoney(s.price)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Удалить услугу «${s.name}»?`)) removeService(s.id)
                }}
                className="p-2 text-muted-foreground transition-colors hover:text-destructive"
                aria-label="Удалить услугу"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </Card>
          ))
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новая услуга</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 py-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="service-name">Название</Label>
              <Input
                id="service-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например: Мужская стрижка"
                autoFocus
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="service-price">Стоимость, ₽</Label>
              <Input
                id="service-price"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="800"
                inputMode="numeric"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleAdd}>Добавить</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
