import { Redirect, Tabs } from "expo-router"
import { Ionicons } from "@expo/vector-icons"
import { View } from "react-native"
import { useWindowDimensions } from "react-native"
import { DbErrorBanner } from "@/components/DbErrorBanner"
import { useAuth } from "@/lib/auth"
import { StoreProvider } from "@/lib/store"
import { isTablet } from "@/lib/utils"
import { colors } from "@/lib/theme"

export default function MainLayout() {
  const { user, branchId } = useAuth()
  const { width } = useWindowDimensions()
  const tablet = isTablet(width)

  if (!user) return <Redirect href="/login" />
  if (!branchId) return <Redirect href="/branch" />

  return (
    <StoreProvider branchId={branchId}>
      <View style={{ flex: 1 }}>
        <DbErrorBanner />
        <View style={{ flex: 1 }}>
          <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            height: tablet ? 64 : 58,
            paddingBottom: tablet ? 8 : 6,
          },
          tabBarLabelStyle: { fontSize: tablet ? 12 : 10, fontWeight: "600" },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Главная",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="analytics"
          options={{
            title: "Аналитика",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="bar-chart-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="clients"
          options={{
            title: "Клиенты",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="people-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Управление",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="settings-outline" size={size} color={color} />
            ),
          }}
        />
          </Tabs>
        </View>
      </View>
    </StoreProvider>
  )
}
