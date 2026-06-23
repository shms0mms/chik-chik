"use client"

import { useCallback, useEffect, useState } from "react"
import type { BranchId } from "@/lib/store"

// Локальная авторизация одного администратора на общем планшете.
// Это не серверная защита — PIN хранится на устройстве. Для облачной
// авторизации между устройствами нужно подключить базу данных (Neon).

const PIN_KEY = "chik-chik-pin"
const SESSION_KEY = "chik-chik-authed"
const BRANCH_KEY = "chik-chik-branch"

export function useAuth() {
  const [ready, setReady] = useState(false)
  const [hasPin, setHasPin] = useState(false)
  const [authed, setAuthed] = useState(false)
  const [branchId, setBranchIdState] = useState<BranchId | null>(null)

  useEffect(() => {
    setHasPin(Boolean(window.localStorage.getItem(PIN_KEY)))
    setAuthed(window.sessionStorage.getItem(SESSION_KEY) === "1")
    const b = window.sessionStorage.getItem(BRANCH_KEY)
    setBranchIdState(b === "vampilova" || b === "shelekhov" ? b : null)
    setReady(true)
  }, [])

  const createPin = useCallback((pin: string) => {
    window.localStorage.setItem(PIN_KEY, pin)
    window.sessionStorage.setItem(SESSION_KEY, "1")
    setHasPin(true)
    setAuthed(true)
  }, [])

  const login = useCallback((pin: string) => {
    if (window.localStorage.getItem(PIN_KEY) === pin) {
      window.sessionStorage.setItem(SESSION_KEY, "1")
      setAuthed(true)
      return true
    }
    return false
  }, [])

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(BRANCH_KEY)
    setAuthed(false)
    setBranchIdState(null)
  }, [])

  const setBranch = useCallback((id: BranchId | null) => {
    if (id) window.sessionStorage.setItem(BRANCH_KEY, id)
    else window.sessionStorage.removeItem(BRANCH_KEY)
    setBranchIdState(id)
  }, [])

  return { ready, hasPin, authed, branchId, createPin, login, logout, setBranch }
}
