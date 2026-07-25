import { useMemo, useState } from "react"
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
import { SafeAreaView } from "react-native-safe-area-context"
import { AppHeader } from "@/components/AppHeader"
import { VisitBreakdownModal } from "@/components/VisitBreakdownModal"
import { RevenueBreakdownModal } from "@/components/RevenueBreakdownModal"
import { useAuth } from "@/lib/auth"
import { useStore } from "@/lib/store"
import { computeEmployeeStats, computePaymentTotals } from "@/lib/visit-stats"
import { formatMoney, isSameDay, isTablet } from "@/lib/utils"
import { colors } from "@/lib/theme"

type BreakdownKind = "all" | "free" | null

export default function HomeScreen() {
  const { branchId } = useAuth()
  const store = useStore()
  const { width } = useWindowDimensions()
  const tablet = isTablet(width)
  const [breakdown, setBreakdown] = useState<BreakdownKind>(null)
  const [revenueOpen, setRevenueOpen] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<{ id: string; name: string } | null>(
    null,
  )

  const todayVisits = store.visits.filter((v) => isSameDay(v.createdAt))
  const paidToday = todayVisits.filter((v) => !v.free)
  const todayRevenue = paidToday.reduce((s, v) => s + v.price, 0)
  const freeToday = todayVisits.filter((v) => v.free)

  const todayPaymentTotals = computePaymentTotals(
    store.visits,
    store.paymentMethods,
    (v) => isSameDay(v.createdAt),
  )

  const breakdownVisits = useMemo(() => {
    if (breakdown === "free") return freeToday
    if (breakdown === "all") return todayVisits
    return []
  }, [breakdown, todayVisits, freeToday])

  const employeeVisits = useMemo(() => {
    if (!selectedEmployee) return []
    return todayVisits.filter((v) => v.employeeId === selectedEmployee.id)
  }, [selectedEmployee, todayVisits])

  if (!branchId) return null

  const perEmployee = computeEmployeeStats(
    store.visits,
    store.employees,
    store.paymentMethods,
    (v) => isSameDay(v.createdAt),
  )
  const maxEmp = Math.max(1, ...perEmployee.map((e) => e.totalCount))

  const breakdownTitle =
    breakdown === "all"
      ? "Все услуги за сегодня"
      : breakdown === "free"
        ? "Бесплатные услуги за сегодня"
        : ""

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
            <StatCard
              icon="cut-outline"
              label="Услуг"
              value={String(todayVisits.length)}
              onPress={() => setBreakdown("all")}
            />
            <StatCard
              icon="wallet-outline"
              label="Выручка"
              value={formatMoney(todayRevenue)}
              onPress={() => setRevenueOpen(true)}
            />
            <StatCard
              icon="gift-outline"
              label="Бесплатных"
              value={String(freeToday.length)}
              onPress={() => setBreakdown("free")}
            />
          </View>

          <Text style={styles.section}>Услуги по мастерам · сегодня</Text>
          <View style={styles.card}>
            {perEmployee.length === 0 ? (
              <Text style={styles.muted}>Нет мастеров</Text>
            ) : (
              perEmployee.map((e) => (
                <Pressable
                  key={e.id}
                  style={styles.barRow}
                  onPress={() => setSelectedEmployee({ id: e.id, name: e.name })}
                >
                  <View style={styles.barHeader}>
                    <Text style={styles.barName}>{e.name}</Text>
                    <Text style={styles.muted}>{e.totalCount}</Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View
                      style={[styles.barFill, { width: `${(e.totalCount / maxEmp) * 100}%` }]}
                    />
                  </View>
                  <Text style={styles.empDetail}>
                    Платных: {e.paidCount} · Бесплатных: {e.freeCount}
                  </Text>
                  <Text style={styles.empDetail}>
                    Наличка: {formatMoney(e.cashRevenue)} · Карта: {formatMoney(e.cardRevenue)}
                  </Text>
                </Pressable>
              ))
            )}
          </View>
        </ScrollView>
      )}

      <VisitBreakdownModal
        visible={breakdown !== null}
        title={breakdownTitle}
        visits={breakdownVisits}
        onClose={() => setBreakdown(null)}
      />

      <RevenueBreakdownModal
        visible={revenueOpen}
        cashRevenue={todayPaymentTotals.cashRevenue}
        cardRevenue={todayPaymentTotals.cardRevenue}
        onClose={() => setRevenueOpen(false)}
      />

      <VisitBreakdownModal
        visible={selectedEmployee !== null}
        title={selectedEmployee ? `Услуги · ${selectedEmployee.name} · сегодня` : ""}
        visits={employeeVisits}
        onClose={() => setSelectedEmployee(null)}
      />
    </SafeAreaView>
  )
}

function StatCard({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
  onPress?: () => void
}) {
  const content = (
    <>
      <View style={styles.statIcon}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </>
  )

  if (!onPress) {
    return <View style={styles.statCard}>{content}</View>
  }

  return (
    <Pressable style={styles.statCard} onPress={onPress}>
      {content}
    </Pressable>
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
  empDetail: { fontSize: 12, color: colors.textMuted },
})
