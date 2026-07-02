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
import { SimpleBreakdownChart } from "@/components/charts"
import { useAuth } from "@/lib/auth"
import { useStore } from "@/lib/store"
import {
  branchName,
  formatMoney,
  formatWeekRange,
  getBusinessWeekStart,
  isInBusinessWeek,
  isTablet,
  shiftBusinessWeek,
} from "@/lib/utils"
import { colors } from "@/lib/theme"

export default function AnalyticsScreen() {
  const { branchId } = useAuth()
  const store = useStore()
  const { width } = useWindowDimensions()
  const tablet = isTablet(width)
  const [weekStart, setWeekStart] = useState(() => getBusinessWeekStart())

  const analytics = useMemo(() => {
    const weekVisits = store.visits.filter((v) => isInBusinessWeek(v.createdAt, weekStart))
    const paidVisits = weekVisits.filter((v) => !v.free)
    const weekRevenue = paidVisits.reduce((s, v) => s + v.price, 0)
    const weekFree = weekVisits.filter((v) => v.free).length

    const byPayment = store.paymentMethods.map((p) => ({
      name: p.name,
      amount: paidVisits
        .filter((v) => v.paymentMethodId === p.id)
        .reduce((s, v) => s + v.price, 0),
      count: paidVisits.filter((v) => v.paymentMethodId === p.id).length,
    }))

    const byEmployee = store.employees
      .map((e) => ({
        name: e.name,
        count: weekVisits.filter((v) => v.employeeId === e.id).length,
        revenue: weekVisits
          .filter((v) => v.employeeId === e.id && !v.free)
          .reduce((s, v) => s + v.price, 0),
      }))
      .filter((e) => e.count > 0)

    const pieColors = ["#2d6a4f", "#40916c", "#52b788", "#74c69d", "#95d5b2", "#b7e4c7"]

    return { weekRevenue, weekFree, weekPaid: paidVisits.length, byPayment, byEmployee, pieColors }
  }, [store.visits, store.paymentMethods, store.employees, weekStart])

  if (!branchId) return null

  const isCurrentWeek = weekStart === getBusinessWeekStart()

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader branchId={branchId} />

      {!store.ready ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, tablet && styles.contentTablet]}>
          <Text style={styles.pageTitle}>Аналитика</Text>
          <Text style={styles.branchLabel}>Филиал: {branchName(branchId)}</Text>

          <View style={styles.weekPicker}>
            <Pressable
              style={styles.weekBtn}
              onPress={() => setWeekStart((w) => shiftBusinessWeek(w, -1))}
            >
              <Ionicons name="chevron-back" size={20} color={colors.primary} />
            </Pressable>
            <View style={styles.weekInfo}>
              <Text style={styles.weekTitle}>
                {isCurrentWeek ? "Текущая неделя" : "Неделя"}
              </Text>
              <Text style={styles.weekRange}>{formatWeekRange(weekStart)}</Text>
              <Text style={styles.weekHint}>сб – пт</Text>
            </View>
            <Pressable
              style={[styles.weekBtn, isCurrentWeek && styles.weekBtnDisabled]}
              onPress={() => setWeekStart((w) => shiftBusinessWeek(w, 1))}
              disabled={isCurrentWeek}
            >
              <Ionicons
                name="chevron-forward"
                size={20}
                color={isCurrentWeek ? colors.textMuted : colors.primary}
              />
            </Pressable>
          </View>

          <View style={[styles.statsRow, tablet && styles.statsRowTablet]}>
            <MiniStat label="Выручка" value={formatMoney(analytics.weekRevenue)} />
            <MiniStat label="Платных" value={String(analytics.weekPaid)} />
            <MiniStat label="Бесплатных" value={String(analytics.weekFree)} />
          </View>

          <ChartCard title="Оплата по способам">
            {store.paymentMethods.length === 0 ? (
              <Text style={styles.muted}>Добавьте виды оплаты в «Управление»</Text>
            ) : (
              <>
                {analytics.byPayment.map((p) => (
                  <View key={p.name} style={styles.payRow}>
                    <View style={styles.payInfo}>
                      <Text style={styles.payName}>{p.name}</Text>
                      <Text style={styles.muted}>{p.count} стрижек</Text>
                    </View>
                    <Text style={styles.payAmount}>{formatMoney(p.amount)}</Text>
                  </View>
                ))}
                {analytics.byPayment.some((p) => p.amount > 0) ? (
                  <View style={styles.chartWrap}>
                    <SimpleBreakdownChart
                      items={analytics.byPayment
                        .filter((p) => p.amount > 0)
                        .map((p) => ({ label: p.name, value: p.amount }))}
                      palette={analytics.pieColors}
                    />
                  </View>
                ) : (
                  <Text style={[styles.muted, styles.emptyHint]}>За эту неделю нет оплат</Text>
                )}
              </>
            )}
          </ChartCard>

          <ChartCard title="Мастера за неделю">
            {analytics.byEmployee.length === 0 ? (
              <Text style={styles.muted}>Нет стрижек за период</Text>
            ) : (
              analytics.byEmployee.map((e) => (
                <View key={e.name} style={styles.empRow}>
                  <View style={styles.empInfo}>
                    <Text style={styles.empName}>{e.name}</Text>
                    <Text style={styles.muted}>{e.count} стрижек</Text>
                  </View>
                  <Text style={styles.empRevenue}>{formatMoney(e.revenue)}</Text>
                </View>
              ))
            )}
          </ChartCard>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  )
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.chartCard}>
      <Text style={styles.chartTitle}>{title}</Text>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  contentTablet: { paddingHorizontal: 32, maxWidth: 900, alignSelf: "center", width: "100%" },
  pageTitle: { fontSize: 22, fontWeight: "700", color: colors.text },
  branchLabel: { fontSize: 14, color: colors.primary, fontWeight: "600" },
  weekPicker: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  weekBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  weekBtnDisabled: { opacity: 0.4 },
  weekInfo: { flex: 1, alignItems: "center" },
  weekTitle: { fontSize: 13, fontWeight: "700", color: colors.text },
  weekRange: { fontSize: 15, fontWeight: "600", color: colors.primary, marginTop: 2 },
  weekHint: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statsRowTablet: { gap: 14 },
  miniStat: {
    flex: 1,
    minWidth: 110,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  miniValue: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 4 },
  muted: { color: colors.textMuted, fontSize: 13 },
  chartCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  chartTitle: { fontSize: 14, fontWeight: "700", color: colors.text, marginBottom: 10 },
  payRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  payInfo: { gap: 2 },
  payName: { fontWeight: "600", color: colors.text, fontSize: 15 },
  payAmount: { fontWeight: "700", color: colors.primary, fontSize: 16 },
  chartWrap: { marginTop: 12 },
  emptyHint: { marginTop: 8, textAlign: "center" },
  empRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  empInfo: { gap: 2 },
  empName: { fontWeight: "600", color: colors.text },
  empRevenue: { fontWeight: "700", color: colors.primary },
})
