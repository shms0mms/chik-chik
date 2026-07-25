import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import {
  barberBranchForEmail,
  matchBuiltinAccount,
  type BranchId,
  type User,
} from "./types"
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
  const { role, name } = await fetchUserRole(session.user.id)
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    name,
    role,
  }
}

async function persistBranch(id: BranchId | null) {
  if (id) await storage.setItem(BRANCH_KEY, id)
  else await storage.removeItem(BRANCH_KEY)
}

async function bootstrapBuiltinAccount(
  supabase: ReturnType<typeof getSupabase>,
  email: string,
  password: string,
) {
  const signUp = await supabase.auth.signUp({ email, password })
  if (!signUp.error && signUp.data.session) {
    return { data: signUp.data, error: null as null }
  }
  if (!signUp.error && signUp.data.user) {
    return supabase.auth.signInWithPassword({ email, password })
  }
  if (
    signUp.error &&
    (signUp.error.message.includes("already registered") ||
      signUp.error.message.includes("already been registered"))
  ) {
    return {
      data: { session: null, user: null },
      error: {
        message:
          "Аккаунт есть, но пароль неверный. Запустите: pnpm run db:reset-password",
      },
    }
  }
  return { data: signUp.data, error: signUp.error }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [branchId, setBranchIdState] = useState<BranchId | null>(null)

  const applyBranchForUser = useCallback(async (nextUser: User, storedBranch: string | null) => {
    const fixedBranch = barberBranchForEmail(nextUser.email)
    if (fixedBranch) {
      await persistBranch(fixedBranch)
      setBranchIdState(fixedBranch)
      return
    }
    if (storedBranch === "vampilova" || storedBranch === "shelekhov") {
      setBranchIdState(storedBranch)
    }
  }, [])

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
          const nextUser = await loadUser(data.session)
          setUser(nextUser)
          await applyBranchForUser(nextUser, branch)
        } else if (branch === "vampilova" || branch === "shelekhov") {
          setBranchIdState(branch)
        }
      } catch {
        /* init errors surface on login */
      } finally {
        if (mounted) setReady(true)
      }
    })()

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return
      if (!session) {
        setUser(null)
        return
      }
      if (event === "INITIAL_SESSION") return
      void (async () => {
        try {
          const nextUser = await loadUser(session)
          if (!mounted) return
          setUser(nextUser)
          const branch = await storage.getItem(BRANCH_KEY)
          await applyBranchForUser(nextUser, branch)
        } catch {
          /* сессия ещё не готова на web */
        }
      })()
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [applyBranchForUser])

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
      matchBuiltinAccount(trimmed, password)
    ) {
      const boot = await bootstrapBuiltinAccount(supabase, trimmed, password)
      data = boot.data
      error = boot.error
    }

    if (error || !data?.session) {
      const msg = error?.message ?? ""
      if (msg.toLowerCase().includes("invalid login credentials")) {
        return { ok: false, error: "Неверная почта или пароль" }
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
      const nextUser = await loadUser(data.session)
      setUser(nextUser)
      await applyBranchForUser(nextUser, null)
    } catch (e) {
      return {
        ok: false,
        error: e instanceof Error ? e.message : "База данных не настроена",
      }
    }

    return { ok: true }
  }, [applyBranchForUser])

  const logout = useCallback(async () => {
    if (!supabaseConfigured) return
    const supabase = getSupabase()
    await supabase.auth.signOut()
    await storage.removeItem(BRANCH_KEY)
    setUser(null)
    setBranchIdState(null)
  }, [])

  const setBranch = useCallback(
    async (id: BranchId | null) => {
      if (user) {
        const fixedBranch = barberBranchForEmail(user.email)
        if (fixedBranch) {
          await persistBranch(fixedBranch)
          setBranchIdState(fixedBranch)
          return
        }
      }
      await persistBranch(id)
      setBranchIdState(id)
    },
    [user],
  )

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
