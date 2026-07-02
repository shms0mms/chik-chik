import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { AuthProvider } from "@/lib/auth"
import { AppLockOverlay } from "@/components/AppLockOverlay"
import { colors } from "@/lib/theme"

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="branch" />
        <Stack.Screen name="(main)" />
      </Stack>
      <AppLockOverlay />
    </AuthProvider>
  )
}
