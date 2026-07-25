import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { Redirect, router } from "expo-router"
import { useEffect } from "react"
import { useAuth } from "@/lib/auth"
import { BRANCHES, barberBranchForEmail } from "@/lib/types"
import { colors } from "@/lib/theme"

export default function BranchScreen() {
  const { user, branchId, setBranch, logout } = useAuth()

  useEffect(() => {
    if (!user) return
    const fixed = barberBranchForEmail(user.email)
    if (fixed) {
      void setBranch(fixed).then(() => router.replace("/(main)"))
    }
  }, [user, setBranch])

  if (!user) return <Redirect href="/login" />
  if (branchId) return <Redirect href="/(main)" />
  if (barberBranchForEmail(user.email)) return null

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.logo}>
          <Ionicons name="cut" size={36} color={colors.white} />
        </View>
        <Text style={styles.title}>Выберите филиал</Text>
        <Text style={styles.subtitle}>Где вы сегодня работаете?</Text>
      </View>

      <View style={styles.list}>
        {BRANCHES.map((b) => (
          <Pressable
            key={b.id}
            style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            onPress={async () => {
              await setBranch(b.id)
              router.replace("/(main)")
            }}
          >
            <View style={styles.iconWrap}>
              <Ionicons name="location" size={24} color={colors.primary} />
            </View>
            <Text style={styles.cardTitle}>{b.name}</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>

      <Pressable style={styles.logout} onPress={logout}>
        <Ionicons name="log-out-outline" size={18} color={colors.textMuted} />
        <Text style={styles.logoutText}>Выйти из аккаунта</Text>
      </Pressable>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    maxWidth: 560,
    width: "100%",
    alignSelf: "center",
  },
  header: { alignItems: "center", marginTop: 48, marginBottom: 36 },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: { fontSize: 24, fontWeight: "700", color: colors.text },
  subtitle: { marginTop: 6, fontSize: 14, color: colors.textMuted },
  list: { gap: 12 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  cardPressed: { backgroundColor: colors.accent, borderColor: colors.primary },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { flex: 1, fontSize: 18, fontWeight: "600", color: colors.text },
  logout: {
    marginTop: "auto",
    paddingTop: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logoutText: { color: colors.textMuted, fontSize: 14, fontWeight: "500" },
})
