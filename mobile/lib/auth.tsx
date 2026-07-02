import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { AppState, type AppStateStatus } from "react-native"
import { APP_LOCK_PIN, DEFAULT_EMAIL, DEFAULT_PASSWORD, type BranchId, type User } from "./types"
import { initDatabase } from "./db"
import { supabase } from "./supabase"
import * as storage from "./storage"

const BRANCH_KEY = "chik-chik-branch"

type AuthContextValue = {
  ready: boolean
  user: User | null
  branchId: BranchId | null
  locked: boolean
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>
  logout: () => Promise<void>
  setBranch: (id: BranchId | null) => Promise<void>
  unlock: (pin: string) => boolean
  lock: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function mapUser(session: { user: { id: string; email?: string | null } }): User {
  return {
    id: session.user.id,
    email: session.user.email ?? "",
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [branchId, setBranchIdState] = useState<BranchId | null>(null)
  const [locked, setLocked] = useState(false)

  useEffect(() => {
    let mounted = true

    ;(async () => {
      try {
        const { data } = await supabase.auth.getSession()
        const branch = await storage.getItem(BRANCH_KEY)
        if (!mounted) return
        if (data.session) {
          await initDatabase()
          setUser(mapUser(data.session))
        }
        if (branch === "vampilova" || branch === "shelekhov") {
          setBranchIdState(branch)
        }
      } catch {
        /* init errors surface on login */
      } finally {
        if (mounted) setReady(true)
      }
    })()

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session ? mapUser(session) : null)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!user) return
    const onChange = (state: AppStateStatus) => {
      if (state === "background" || state === "inactive") {
        setLocked(true)
      }
    }
    const sub = AppState.addEventListener("change", onChange)
    return () => sub.remove()
  }, [user])

  const login = useCallback(async (email: string, password: string) => {
    const trimmed = email.trim().toLowerCase()

    let { data, error } = await supabase.auth.signInWithPassword({
      email: trimmed,
      password,
    })

    // Первый вход: создаём admin, если пользователя ещё нет
    if (
      error?.message.toLowerCase().includes("invalid login credentials") &&
      trimmed === DEFAULT_EMAIL &&
      password === DEFAULT_PASSWORD
    ) {
      const signUp = await supabase.auth.signUp({ email: trimmed, password })
      if (!signUp.error && signUp.data.session) {
        data = signUp.data
        error = null
      } else if (!signUp.error && signUp.data.user) {
        const retry = await supabase.auth.signInWithPassword({ email: trimmed, password })
        data = retry.data
        error = retry.error
      } else if (signUp.error) {
        return {
          ok: false,
          error:
            signUp.error.message.includes("already registered") ||
            signUp.error.message.includes("already been registered")
              ? "Аккаунт есть, но пароль неверный. Сбросьте пароль в Supabase → Authentication → Users."
              : signUp.error.message,
        }
      }
    }

    if (error || !data?.session) {
      const msg = error?.message ?? ""
      if (msg.toLowerCase().includes("invalid login credentials")) {
        return {
          ok: false,
          error:
            "Пользователь не найден. Запустите pnpm run db:setup или отключите Confirm email в Supabase.",
        }
      }
      if (msg.toLowerCase().includes("email not confirmed")) {
        return {
          ok: false,
          error: "Подтвердите email или отключите Confirm email в Supabase → Authentication.",
        }
      }
      return { ok: false, error: msg || "Неверная почта или пароль" }
    }

    try {
      await initDatabase()
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : "База данных не настроена",
      }
    }

    setUser(mapUser(data.session))
    setLocked(false)
    return { ok: true }
  }, [])

  const logout = useCallback(async () => {
    await supabase.auth.signOut()
    await storage.removeItem(BRANCH_KEY)
    setUser(null)
    setBranchIdState(null)
    setLocked(false)
  }, [])

  const setBranch = useCallback(async (id: BranchId | null) => {
    if (id) await storage.setItem(BRANCH_KEY, id)
    else await storage.removeItem(BRANCH_KEY)
    setBranchIdState(id)
  }, [])

  const unlock = useCallback((pin: string) => {
    if (pin === APP_LOCK_PIN) {
      setLocked(false)
      return true
    }
    return false
  }, [])

  const lock = useCallback(() => setLocked(true), [])

  const value = useMemo(
    () => ({ ready, user, branchId, locked, login, logout, setBranch, unlock, lock }),
    [ready, user, branchId, locked, login, logout, setBranch, unlock, lock],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
