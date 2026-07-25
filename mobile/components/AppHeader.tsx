import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { BranchMenu } from "@/components/BranchMenu"
import { useAuth } from "@/lib/auth"
import { useStore } from "@/lib/store"
import { barberBranchForEmail } from "@/lib/types"
import { branchName } from "@/lib/utils"
import type { BranchId } from "@/lib/types"
import { colors } from "@/lib/theme"

export function AppHeader({ branchId }: { branchId: BranchId }) {
  const { user, setBranch, logout } = useAuth()
  const store = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const barberLocked = Boolean(user && barberBranchForEmail(user.email))

  return (
    <>
      <View style={styles.header}>
        <View style={styles.logo}>
          <Ionicons name="cut" size={20} color={colors.white} />
        </View>
        <View style={styles.titles}>
          <Text style={styles.title}>Чик Чик</Text>
          <Text style={styles.subtitle}>Учёт клиентов и услуг</Text>
        </View>
        {barberLocked ? (
          <Pressable style={styles.branchStatic} onPress={() => setMenuOpen(true)}>
            <Ionicons name="location-outline" size={16} color={colors.white} />
            <Text style={styles.branchText}>{branchName(branchId)}</Text>
          </Pressable>
        ) : (
          <Pressable style={styles.branchBtn} onPress={() => setMenuOpen(true)}>
            <Ionicons name="location-outline" size={16} color={colors.white} />
            <Text style={styles.branchText}>{branchName(branchId)}</Text>
            <Ionicons name="chevron-down" size={16} color={colors.white} />
          </Pressable>
        )}
      </View>

      <BranchMenu
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        onRefresh={store.refresh}
        showSwitchBranch={!barberLocked}
        onSwitchBranch={async () => {
          setMenuOpen(false)
          await setBranch(null)
          router.replace("/branch")
        }}
        onLogout={async () => {
          setMenuOpen(false)
          await logout()
          router.replace("/login")
        }}
      />
    </>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  titles: {
    flex: 1,
  },
  title: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "700",
  },
  subtitle: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
  },
  branchBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  branchStatic: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  branchText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "600",
  },
})
