import "react-native-url-polyfill/auto"
import AsyncStorage from "@react-native-async-storage/async-storage"
import Constants from "expo-constants"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { Platform } from "react-native"

function readConfig() {
  const extra = Constants.expoConfig?.extra as
    | { supabaseUrl?: string; supabaseAnonKey?: string }
    | undefined

  return {
    url: process.env.EXPO_PUBLIC_SUPABASE_URL ?? extra?.supabaseUrl,
    anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? extra?.supabaseAnonKey,
  }
}

export const supabaseConfig = readConfig()
export const supabaseConfigured = Boolean(supabaseConfig.url && supabaseConfig.anonKey)

function createSupabase(): SupabaseClient {
  const { url, anonKey } = supabaseConfig
  if (!url || !anonKey) {
    throw new Error(
      "Supabase не настроен. Добавьте EXPO_PUBLIC_SUPABASE_URL и EXPO_PUBLIC_SUPABASE_ANON_KEY в eas.json (env) или mobile/.env",
    )
  }
  return createClient(url, anonKey, {
    auth: {
      storage: Platform.OS === "web" ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  })
}

let client: SupabaseClient | null = null

export function getSupabase() {
  if (!client) client = createSupabase()
  return client
}

/** @deprecated use getSupabase() — kept for existing imports */
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    return (getSupabase() as unknown as Record<string | symbol, unknown>)[prop]
  },
})
