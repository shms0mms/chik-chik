"use client"

import { useState } from "react"
import { Plus, Trash2, UserCog } from "lucide-react"
import type { useDatabase } from "@/lib/store"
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

export function EmployeesSection({ store }: { store: Store }) {
  const { db, addEmployee, removeEmployee } = store
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")

  function handleAdd() {
    if (!name.trim()) return
    addEmployee(name.trim())
    setName("")
    setOpen(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground">Мастера</h2>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Добавить
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {db.employees.length === 0 ? (
          <Card className="p-6 text-center text-sm text-muted-foreground">Нет мастеров.</Card>
        ) : (
          db.employees.map((e) => {
            const count = db.visits.filter((v) => v.employeeId === e.id).length
            return (
              <Card key={e.id} className="flex items-center justify-between gap-3 p-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                    <UserCog className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-sm font-semibold text-card-foreground">{e.name}</p>
                    <p className="text-xs text-muted-foreground">{count} стрижек</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Удалить мастера ${e.name}?`)) removeEmployee(e.id)
                  }}
                  className="p-2 text-muted-foreground transition-colors hover:text-destructive"
                  aria-label="Удалить мастера"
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
            <DialogTitle>Новый мастер</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2 py-2">
            <Label htmlFor="employee-name">Имя</Label>
            <Input
              id="employee-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Анна"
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
