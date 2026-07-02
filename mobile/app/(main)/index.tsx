import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context"
import { AppHeader } from "@/components/AppHeader"
import { useAuth } from "@/lib/auth"
import { useStore } from "@/lib/store"
import { formatMoney, formatPhone, isSameDay, isTablet } from "@/lib/utils"
import { colors } from "@/lib/theme"

export default function HomeScreen() {
  const { branchId } = useAuth()
  const store = useStore()
  const { width } = useWindowDimensions()
  const tablet = isTablet(width)

  if (!branchId) return null

  const todayVisits = store.visits.filter((v) => isSameDay(v.createdAt))
  const todayRevenue = todayVisits.filter((v) => !v.free).reduce((s, v) => s + v.price, 0)
  const freeToday = todayVisits.filter((v) => v.free).length

  const perEmployee = store.employees
    .map((e) => ({
      name: e.name,
      count: store.visits.filter((v) => v.employeeId === e.id).length,
    }))
    .sort((a, b) => b.count - a.count)
  const maxEmp = Math.max(1, ...perEmployee.map((e) => e.count))

  const topClients = store.clients
    .map((c) => ({
      ...c,
      count: store.visits.filter((v) => v.clientId === c.id).length,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader branchId={branchId} />

      {!store.ready ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, tablet && styles.contentTablet]}>
          <Text style={styles.section}>Сегодня</Text>
          <View style={[styles.statsRow, tablet && styles.statsRowTablet]}>
            <StatCard icon="cut-outline" label="Стрижек" value={String(todayVisits.length)} />
            <StatCard icon="wallet-outline" label="Выручка" value={formatMoney(todayRevenue)} />
            <StatCard icon="gift-outline" label="Бесплатных" value={String(freeToday)} />
          </View>

          <Text style={styles.section}>Стрижки по мастерам</Text>
          <View style={styles.card}>
            {perEmployee.length === 0 ? (
              <Text style={styles.muted}>Нет мастеров</Text>
            ) : (
              perEmployee.map((e) => (
                <View key={e.name} style={styles.barRow}>
                  <View style={styles.barHeader}>
                    <Text style={styles.barName}>{e.name}</Text>
                    <Text style={styles.muted}>{e.count}</Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${(e.count / maxEmp) * 100}%` }]} />
                  </View>
                </View>
              ))
            )}
          </View>

          <Text style={styles.section}>Постоянные клиенты</Text>
          <View style={styles.card}>
            {topClients.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="people-outline" size={32} color={colors.textMuted} />
                <Text style={styles.muted}>Пока нет стрижек</Text>
                <Pressable style={styles.linkBtn} onPress={() => router.push("/(main)/clients")}>
                  <Text style={styles.linkText}>Перейти к клиентам</Text>
                </Pressable>
              </View>
            ) : (
              topClients.map((c, i) => (
                <View key={c.id} style={styles.clientRow}>
                  <View style={styles.rank}>
                    <Text style={styles.rankText}>{i + 1}</Text>
                  </View>
                  <View style={styles.clientInfo}>
                    <Text style={styles.clientName}>{c.name || "Без имени"}</Text>
                    <Text style={styles.muted}>{formatPhone(c.phone)}</Text>
                  </View>
                  <View style={styles.countBadge}>
                    <Ionicons name="cut-outline" size={14} color={colors.primary} />
                    <Text style={styles.countText}>{c.count}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      )}

    </SafeAreaView>
  )
}

function StatCard({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statIcon}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  contentTablet: { paddingHorizontal: 32, maxWidth: 900, alignSelf: "center", width: "100%" },
  section: { fontSize: 13, fontWeight: "700", color: colors.textMuted, marginTop: 4 },
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statsRowTablet: { gap: 14 },
  statCard: {
    flex: 1,
    minWidth: 100,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  statValue: { fontSize: 22, fontWeight: "700", color: colors.text },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  muted: { color: colors.textMuted, fontSize: 13 },
  barRow: { gap: 6 },
  barHeader: { flexDirection: "row", justifyContent: "space-between" },
  barName: { fontWeight: "600", color: colors.text },
  barTrack: { height: 8, backgroundColor: colors.secondary, borderRadius: 4, overflow: "hidden" },
  barFill: { height: "100%", backgroundColor: colors.primary, borderRadius: 4 },
  empty: { alignItems: "center", gap: 8, paddingVertical: 16 },
  linkBtn: { marginTop: 4, padding: 8 },
  linkText: { color: colors.primary, fontWeight: "600" },
  clientRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rank: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: { fontSize: 12, fontWeight: "700", color: colors.primary },
  clientInfo: { flex: 1 },
  clientName: { fontWeight: "600", color: colors.text },
  countBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  countText: { fontWeight: "700", color: colors.primary },
})
