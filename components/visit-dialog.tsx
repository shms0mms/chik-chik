"use client"

import { useEffect, useState } from "react"
import { Check, Gift } from "lucide-react"
import type { Client, useDatabase } from "@/lib/store"
import { formatMoney, formatPhone, nextIsFree, FREE_EVERY } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

type Store = ReturnType<typeof useDatabase>

export function VisitDialog({
  store,
  client,
  open,
  onClose,
}: {
  store: Store
  client: Client | null
  open: boolean
  onClose: () => void
}) {
  const { db, addVisit } = store
  const [serviceId, setServiceId] = useState("")
  const [employeeId, setEmployeeId] = useState("")
  const [paymentId, setPaymentId] = useState("")

  useEffect(() => {
    if (open) {
      setServiceId(db.services[0]?.id ?? "")
      setEmployeeId(db.employees[0]?.id ?? "")
      setPaymentId(db.paymentMethods[0]?.id ?? "")
    }
  }, [open, db.services, db.employees, db.paymentMethods])

  const service = db.services.find((s) => s.id === serviceId)
  const visitCount = client ? db.visits.filter((v) => v.clientId === client.id).length : 0
  const nextNumber = visitCount + 1
  const free = nextIsFree(visitCount)
  const price = free ? 0 : (service?.price ?? 0)

  function handleSave() {
    if (!client || !service) return
    addVisit({
      clientId: client.id,
      serviceId,
      employeeId,
      paymentMethodId: free ? "" : paymentId,
      price,
      free,
    })
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Отметить стрижку</DialogTitle>
          {client && (
            <DialogDescription>
              {client.name || "Без имени"} · {formatPhone(client.phone)} · {nextNumber}-я стрижка
            </DialogDescription>
          )}
        </DialogHeader>

        {free && (
          <div className="flex items-center gap-3 rounded-xl border border-primary bg-accent p-3 text-accent-foreground">
            <Gift className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm font-medium">
              Каждая {FREE_EVERY}-я стрижка бесплатная — эта стрижка в подарок!
            </p>
          </div>
        )}

        <div className="flex flex-col gap-4 py-2">
          <PickGroup
            label="Тип стрижки"
            items={db.services.map((s) => ({ id: s.id, label: s.name, sub: formatMoney(s.price) }))}
            value={serviceId}
            onChange={setServiceId}
          />
          <PickGroup
            label="Мастер"
            items={db.employees.map((e) => ({ id: e.id, label: e.name }))}
            value={employeeId}
            onChange={setEmployeeId}
          />
          {!free && (
            <PickGroup
              label="Оплата"
              items={db.paymentMethods.map((p) => ({ id: p.id, label: p.name }))}
              value={paymentId}
              onChange={setPaymentId}
            />
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button onClick={handleSave} disabled={!service}>
            {free ? "Записать бесплатно" : `Записать · ${formatMoney(price)}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PickGroup({
  label,
  items,
  value,
  onChange,
}: {
  label: string
  items: { id: string; label: string; sub?: string }[]
  value: string
  onChange: (id: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">Сначала добавьте в соответствующем разделе.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {items.map((item) => {
            const active = value === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                  active
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-card text-card-foreground",
                )}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex h-5 w-5 items-center justify-center rounded-full border",
                      active ? "border-primary bg-primary text-primary-foreground" : "border-border",
                    )}
                  >
                    {active && <Check className="h-3 w-3" aria-hidden="true" />}
                  </span>
                  {item.label}
                </span>
                {item.sub && (
                  <span className="text-xs font-medium text-muted-foreground">{item.sub}</span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
