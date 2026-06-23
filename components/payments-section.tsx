"use client"

import { useState } from "react"
import { Plus, Trash2, CreditCard } from "lucide-react"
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

export function PaymentsSection({ store }: { store: Store }) {
  const { db, addPaymentMethod, removePaymentMethod } = store
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")

  function handleAdd() {
    if (!name.trim()) return
    addPaymentMethod(name.trim())
    setName("")
    setOpen(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Виды оплаты</h2>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Добавить
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {db.paymentMethods.length === 0 ? (
          <Card className="p-6 text-center text-sm text-muted-foreground">Нет видов оплаты.</Card>
        ) : (
          db.paymentMethods.map((p) => {
            const sum = db.visits
              .filter((v) => v.paymentMethodId === p.id && v.paid)
              .reduce((acc, v) => acc + v.price, 0)
            return (
              <Card key={p.id} className="flex items-center justify-between gap-3 p-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                    <CreditCard className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-sm font-semibold text-card-foreground">{p.name}</p>
                    <p className="text-xs text-muted-foreground">Получено: {formatMoney(sum)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Удалить вид оплаты «${p.name}»?`)) removePaymentMethod(p.id)
                  }}
                  className="p-2 text-muted-foreground transition-colors hover:text-destructive"
                  aria-label="Удалить вид оплаты"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </Card>
            )
          })
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Новый вид оплаты</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-2">
            <Label htmlFor="payment-name">Название</Label>
            <Input
              id="payment-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Карта"
              autoFocus
            />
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
