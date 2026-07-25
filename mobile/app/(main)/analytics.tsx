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
import { Redirect } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context"
import { AppHeader } from "@/components/AppHeader"
import { DateRangeCalendar } from "@/components/DateRangeCalendar"
import { VisitBreakdownModal } from "@/components/VisitBreakdownModal"
import { ClientBreakdownModal } from "@/components/ClientBreakdownModal"
import {
  SimpleBarChart,
  SimpleBreakdownChart,
} from "@/components/charts"
import { useAuth } from "@/lib/auth"
import { canManageSettings } from "@/lib/permissions"
import { useStore } from "@/lib/store"
import {
  branchName,
  endOfDay,
  formatMoney,
  getBusinessWeekStart,
  isInDateRange,
  isTablet,
} from "@/lib/utils"
import { colors } from "@/lib/theme"

type BreakdownKind = "all" | "paid" | "free" | "clients" | null

export default function AnalyticsScreen() {
  const { branchId, user } = useAuth()
  const store = useStore()
  const { width } = useWindowDimensions()
  const tablet = isTablet(width)

  const [rangeFrom, setRangeFrom] = useState(() => getBusinessWeekStart())
  const [rangeTo, setRangeTo] = useState(() => endOfDay(new Date()))
  const [breakdown, setBreakdown] = useState<BreakdownKind>(null)

  const periodClients = useMemo(
    () => store.clients.filter((c) => isInDateRange(c.createdAt, rangeFrom, rangeTo)),
    [store.clients, rangeFrom, rangeTo],
  )

  const periodVisits = useMemo(
    () => store.visits.filter((v) => isInDateRange(v.createdAt, rangeFrom, rangeTo)),
    [store.visits, rangeFrom, rangeTo],
  )

  const analytics = useMemo(() => {
    const paidVisits = periodVisits.filter((v) => !v.free)
    const revenue = paidVisits.reduce((s, v) => s + v.price, 0)
    const freeCount = periodVisits.filter((v) => v.free).length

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
        count: periodVisits.filter((v) => v.employeeId === e.id).length,
        revenue: periodVisits
          .filter((v) => v.employeeId === e.id && !v.free)
          .reduce((s, v) => s + v.price, 0),
      }))
      .filter((e) => e.count > 0)
      .sort((a, b) => b.revenue - a.revenue)

    const pieColors = ["#2d6a4f", "#40916c", "#52b788", "#74c69d", "#95d5b2", "#b7e4c7"]

    return {
      revenue,
      freeCount,
      paidCount: paidVisits.length,
      totalCuts: periodVisits.length,
      newClients: periodClients.length,
      byPayment,
      byEmployee,
      pieColors,
    }
  }, [periodVisits, periodClients, store.paymentMethods, store.employees])

  const breakdownVisits = useMemo(() => {
    if (breakdown === "paid") return periodVisits.filter((v) => !v.free)
    if (breakdown === "free") return periodVisits.filter((v) => v.free)
    if (breakdown === "all") return periodVisits
    return []
  }, [breakdown, periodVisits])

  const breakdownTitle =
    breakdown === "all"
      ? "Все услуги за период"
      : breakdown === "paid"
        ? "Платные услуги за период"
        : breakdown === "free"
          ? "Бесплатные услуги за период"
          : breakdown === "clients"
            ? "Новые клиенты за период"
            : ""

  if (!canManageSettings(user)) return <Redirect href="/(main)/clients" />
  if (!branchId) return null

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

          <DateRangeCalendar
            from={rangeFrom}
            to={rangeTo}
            onChange={(from, to) => {
              setRangeFrom(from)
              setRangeTo(endOfDay(to))
            }}
          />

          <View style={[styles.statsRow, tablet && styles.statsRowTablet]}>
            <MiniStat label="Выручка" value={formatMoney(analytics.revenue)} />
            <MiniStat
              label="Услуг"
              value={String(analytics.totalCuts)}
              onPress={() => setBreakdown("all")}
            />
            <MiniStat
              label="Платных"
              value={String(analytics.paidCount)}
              onPress={() => setBreakdown("paid")}
            />
            <MiniStat
              label="Бесплатных"
              value={String(analytics.freeCount)}
              onPress={() => setBreakdown("free")}
            />
            <MiniStat
              label="Новых клиентов"
              value={String(analytics.newClients)}
              onPress={() => setBreakdown("clients")}
            />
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
                      <Text style={styles.muted}>{p.count} оплат</Text>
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
                  <Text style={[styles.muted, styles.emptyHint]}>Нет оплат за период</Text>
                )}
              </>
            )}
          </ChartCard>

          {analytics.byEmployee.length > 0 ? (
            <ChartCard title="Выручка по мастерам">
              <SimpleBarChart
                items={analytics.byEmployee.map((e) => ({
                  label: e.name.split(" ")[0],
                  value: e.revenue,
                }))}
              />
              {analytics.byEmployee.map((e) => (
                <View key={e.name} style={styles.empRow}>
                  <View style={styles.empInfo}>
                    <Text style={styles.empName}>{e.name}</Text>
                    <Text style={styles.muted}>{e.count} услуг</Text>
                  </View>
                  <Text style={styles.empRevenue}>{formatMoney(e.revenue)}</Text>
                </View>
              ))}
            </ChartCard>
          ) : (
            <ChartCard title="Мастера">
              <Text style={styles.muted}>Нет услуг за период</Text>
            </ChartCard>
          )}
        </ScrollView>
      )}

      <VisitBreakdownModal
        visible={breakdown === "all" || breakdown === "paid" || breakdown === "free"}
        title={breakdownTitle}
        visits={breakdownVisits}
        onClose={() => setBreakdown(null)}
      />

      <ClientBreakdownModal
        visible={breakdown === "clients"}
        title={breakdownTitle}
        clients={periodClients}
        onClose={() => setBreakdown(null)}
      />
    </SafeAreaView>
  )
}

function MiniStat({
  label,
  value,
  onPress,
}: {
  label: string
  value: string
  onPress?: () => void
}) {
  const content = (
    <>
      <Text style={styles.miniValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </>
  )

  if (!onPress) {
    return <View style={styles.miniStat}>{content}</View>
  }

  return (
    <Pressable style={styles.miniStat} onPress={onPress}>
      {content}
    </Pressable>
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
  statsRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statsRowTablet: { gap: 14 },
  miniStat: {
    flex: 1,
    minWidth: 100,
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
