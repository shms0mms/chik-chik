import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { ADMIN_EMAIL, ADMIN_PASSWORD, type BranchId, type User } from "./types"
import { fetchUserRole, initDatabase } from "./db"
import { getSupabase, supabaseConfigured } from "./supabase"
import * as storage from "./storage"

const BRANCH_KEY = "chik-chik-branch"

type AuthContextValue = {
  ready: boolean
  user: User | null
  branchId: BranchId | null
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>
  logout: () => Promise<void>
  setBranch: (id: BranchId | null) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function loadUser(session: { user: { id: string; email?: string | null } }): Promise<User> {
  const { role, name } = await fetchUserRole()
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    name,
    role,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [branchId, setBranchIdState] = useState<BranchId | null>(null)

  useEffect(() => {
    if (!supabaseConfigured) {
      setReady(true)
      return
    }

    let mounted = true
    const supabase = getSupabase()

    ;(async () => {
      try {
        const { data } = await supabase.auth.getSession()
        const branch = await storage.getItem(BRANCH_KEY)
        if (!mounted) return
        if (data.session) {
          await initDatabase()
          setUser(await loadUser(data.session))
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
      if (!session) {
        setUser(null)
        return
      }
      void loadUser(session).then((next) => {
        if (mounted) setUser(next)
      })
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    if (!supabaseConfigured) {
      return { ok: false, error: "Supabase не настроен" }
    }
    const supabase = getSupabase()
    const trimmed = email.trim().toLowerCase()

    let { data, error } = await supabase.auth.signInWithPassword({
      email: trimmed,
      password,
    })

    if (
      error?.message.toLowerCase().includes("invalid login credentials") &&
      trimmed === ADMIN_EMAIL &&
      password === ADMIN_PASSWORD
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
      setUser(await loadUser(data.session))
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : "База данных не настроена",
      }
    }

    return { ok: true }
  }, [])

  const logout = useCallback(async () => {
    if (!supabaseConfigured) return
    const supabase = getSupabase()
    await supabase.auth.signOut()
    await storage.removeItem(BRANCH_KEY)
    setUser(null)
    setBranchIdState(null)
  }, [])

  const setBranch = useCallback(async (id: BranchId | null) => {
    if (id) await storage.setItem(BRANCH_KEY, id)
    else await storage.removeItem(BRANCH_KEY)
    setBranchIdState(id)
  }, [])

  const value = useMemo(
    () => ({ ready, user, branchId, login, logout, setBranch }),
    [ready, user, branchId, login, logout, setBranch],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
