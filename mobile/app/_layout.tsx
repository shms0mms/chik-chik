import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { AuthProvider } from "@/lib/auth"
import { ConfigErrorScreen } from "@/components/ConfigErrorScreen"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { supabaseConfigured } from "@/lib/supabase"
import { colors } from "@/lib/theme"

export default function RootLayout() {
  if (!supabaseConfigured) {
    return (
      <>
        <StatusBar style="light" />
        <ConfigErrorScreen />
      </>
    )
  }

  return (
    <ErrorBoundary>
      <AuthProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="branch" />
          <Stack.Screen name="(main)" />
        </Stack>
      </AuthProvider>
    </ErrorBoundary>
  )
}
