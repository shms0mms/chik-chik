"use client"

import { useState } from "react"
import { Scissors, Delete } from "lucide-react"
import type { useAuth } from "@/lib/auth-local"
import { cn } from "@/lib/utils"

type Auth = ReturnType<typeof useAuth>

export function LoginScreen({ auth }: { auth: Auth }) {
  const firstRun = !auth.hasPin
  const [pin, setPin] = useState("")
  const [confirm, setConfirm] = useState<string | null>(null)
  const [error, setError] = useState("")

  const target = firstRun && confirm !== null ? confirm : pin

  function press(d: string) {
    setError("")
    if (target.length >= 4) return
    const next = target + d
    if (firstRun && confirm !== null) {
      setConfirm(next)
      if (next.length === 4) finishCreate(next)
    } else {
      setPin(next)
      if (next.length === 4) {
        if (firstRun) {
          // переходим к подтверждению
          setConfirm("")
        } else {
          finishLogin(next)
        }
      }
    }
  }

  function back() {
    setError("")
    if (firstRun && confirm !== null) setConfirm(confirm.slice(0, -1))
    else setPin(pin.slice(0, -1))
  }

  function finishLogin(value: string) {
    if (!auth.login(value)) {
      setError("Неверный PIN")
      setPin("")
    }
  }

  function finishCreate(confirmValue: string) {
    if (confirmValue === pin) {
      auth.createPin(pin)
    } else {
      setError("PIN не совпадает, попробуйте снова")
      setPin("")
      setConfirm(null)
    }
  }

  const title = firstRun
    ? confirm !== null
      ? "Повторите PIN"
      : "Придумайте PIN администратора"
    : "Введите PIN"

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-8 bg-background px-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Scissors className="h-8 w-8" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Чик Чик</h1>
          <p className="text-sm text-muted-foreground">{title}</p>
        </div>
      </div>

      <div className="flex items-center gap-3" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "h-4 w-4 rounded-full border-2 border-primary transition-colors",
              i < target.length ? "bg-primary" : "bg-transparent",
            )}
          />
        ))}
      </div>

      <div className="h-5 text-sm font-medium text-destructive" role="alert">
        {error}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <KeypadButton key={d} onClick={() => press(d)}>
            {d}
          </KeypadButton>
        ))}
        <span />
        <KeypadButton onClick={() => press("0")}>0</KeypadButton>
        <KeypadButton onClick={back} aria-label="Стереть">
          <Delete className="h-6 w-6" aria-hidden="true" />
        </KeypadButton>
      </div>
    </div>
  )
}

function KeypadButton({
  children,
  onClick,
  ...rest
}: {
  children: React.ReactNode
  onClick: () => void
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-16 w-16 items-center justify-center rounded-full bg-card text-2xl font-semibold text-card-foreground shadow-sm transition-colors hover:bg-accent active:bg-secondary"
      {...rest}
    >
      {children}
    </button>
  )
}
