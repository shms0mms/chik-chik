import { Redirect, Tabs } from "expo-router"
import { Ionicons } from "@expo/vector-icons"
import { View } from "react-native"
import { useWindowDimensions } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { DbErrorBanner } from "@/components/DbErrorBanner"
import { useAuth } from "@/lib/auth"
import { canManageSettings, canManageUsers } from "@/lib/permissions"
import { StoreProvider } from "@/lib/store"
import { isTablet } from "@/lib/utils"
import { colors } from "@/lib/theme"

export default function MainLayout() {
  const { user, branchId } = useAuth()
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const tablet = isTablet(width)
  const admin = canManageSettings(user)
  const manageUsers = canManageUsers(user)
  const tabBarHeight = (tablet ? 64 : 58) + insets.bottom
  const tabBarPaddingBottom = (tablet ? 8 : 6) + insets.bottom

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
            height: tabBarHeight,
            paddingBottom: tabBarPaddingBottom,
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
            href: admin ? undefined : null,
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
          name="users"
          options={{
            title: "Пользователи",
            href: manageUsers ? undefined : null,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person-circle-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: "Управление",
            href: admin ? undefined : null,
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
