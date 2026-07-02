import { useMemo } from "react"
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { AppHeader } from "@/components/AppHeader"
import { SimpleBarChart, SimpleBreakdownChart, SimpleDailyChart } from "@/components/charts"
import { useAuth } from "@/lib/auth"
import { useStore } from "@/lib/store"
import { formatMoney, isSameMonth, isTablet, monthLabel } from "@/lib/utils"
import { colors } from "@/lib/theme"

export default function AnalyticsScreen() {
  const { branchId } = useAuth()
  const store = useStore()
  const { width } = useWindowDimensions()
  const tablet = isTablet(width)

  const analytics = useMemo(() => {
    const now = new Date()
    const monthVisits = store.visits.filter((v) => isSameMonth(v.createdAt, now))
    const monthRevenue = monthVisits.filter((v) => !v.free).reduce((s, v) => s + v.price, 0)
    const monthFree = monthVisits.filter((v) => v.free).length
    const monthPaid = monthVisits.filter((v) => !v.free).length

    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    const dailyRevenue = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1
      return store.visits
        .filter((v) => {
          const d = new Date(v.createdAt)
          return (
            !v.free &&
            d.getDate() === day &&
            d.getMonth() === now.getMonth() &&
            d.getFullYear() === now.getFullYear()
          )
        })
        .reduce((s, v) => s + v.price, 0)
    })

    const last6Months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1)
      const revenue = store.visits
        .filter((v) => {
          const vd = new Date(v.createdAt)
          return !v.free && vd.getMonth() === d.getMonth() && vd.getFullYear() === d.getFullYear()
        })
        .reduce((s, v) => s + v.price, 0)
      return { label: monthLabel(d.getFullYear(), d.getMonth()), revenue }
    })

    const byPayment = store.paymentMethods
      .map((p) => ({
        name: p.name,
        amount: store.visits
          .filter((v) => v.paymentMethodId === p.id && !v.free)
          .reduce((s, v) => s + v.price, 0),
      }))
      .filter((p) => p.amount > 0)

    const byEmployee = store.employees.map((e) => ({
      name: e.name,
      count: store.visits.filter((v) => v.employeeId === e.id).length,
      revenue: store.visits
        .filter((v) => v.employeeId === e.id && !v.free)
        .reduce((s, v) => s + v.price, 0),
    }))

    const pieColors = ["#2d6a4f", "#40916c", "#52b788", "#74c69d", "#95d5b2", "#b7e4c7"]

    return {
      monthRevenue,
      monthFree,
      monthPaid,
      dailyRevenue,
      last6Months,
      byPayment,
      byEmployee,
      pieColors,
    }
  }, [store.visits, store.paymentMethods, store.employees])

  if (!branchId) return null

  const monthName = new Date().toLocaleDateString("ru-RU", { month: "long", year: "numeric" })
  const showDailyChart = analytics.dailyRevenue.some((v) => v > 0)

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
          <Text style={styles.pageSubtitle}>{monthName}</Text>

          <View style={[styles.statsRow, tablet && styles.statsRowTablet]}>
            <MiniStat label="Выручка за месяц" value={formatMoney(analytics.monthRevenue)} />
            <MiniStat label="Платных стрижек" value={String(analytics.monthPaid)} />
            <MiniStat label="Бесплатных" value={String(analytics.monthFree)} />
          </View>

          <ChartCard title="Выручка по месяцам">
            <SimpleBarChart
              items={analytics.last6Months.map((m) => ({ label: m.label, value: m.revenue }))}
            />
          </ChartCard>

          {showDailyChart ? (
            <ChartCard title="Выручка по дням (текущий месяц)">
              <SimpleDailyChart values={analytics.dailyRevenue} />
            </ChartCard>
          ) : null}

          {analytics.byPayment.length > 0 ? (
            <ChartCard title="Оплата по способам">
              <SimpleBreakdownChart
                items={analytics.byPayment.map((p) => ({ label: p.name, value: p.amount }))}
                palette={analytics.pieColors}
              />
            </ChartCard>
          ) : null}

          <ChartCard title="Мастера: выручка и стрижки">
            {analytics.byEmployee.length === 0 ? (
              <Text style={styles.muted}>Нет данных</Text>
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
  pageSubtitle: { fontSize: 14, color: colors.textMuted, textTransform: "capitalize" },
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
