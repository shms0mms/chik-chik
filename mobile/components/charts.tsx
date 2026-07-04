import { ScrollView, StyleSheet, Text, View } from "react-native"
import { colors } from "@/lib/theme"
import { formatMoney } from "@/lib/utils"

const CHART_HEIGHT = 160

export function SimpleBarChart({
  items,
}: {
  items: { label: string; value: number }[]
}) {
  const max = Math.max(1, ...items.map((i) => i.value))

  return (
    <View style={styles.barChart}>
      <View style={styles.barRow}>
        {items.map((item) => {
          const height = Math.max(4, (item.value / max) * CHART_HEIGHT)
          return (
            <View key={item.label} style={styles.barCol}>
              <Text style={styles.barValue} numberOfLines={1}>
                {item.value > 0 ? formatMoney(item.value).replace(" ₽", "") : ""}
              </Text>
              <View style={[styles.bar, { height }]} />
              <Text style={styles.barLabel} numberOfLines={1}>
                {item.label}
              </Text>
            </View>
          )
        })}
      </View>
    </View>
  )
}

export function SimpleDailyChart({
  values,
  labels,
}: {
  values: number[]
  labels?: string[]
}) {
  const max = Math.max(1, ...values)
  const barWidth = values.length > 20 ? 8 : 10
  const gap = 4
  const totalWidth = values.length * (barWidth + gap)

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={[styles.dailyChart, { width: Math.max(totalWidth, 280) }]}>
        <View style={styles.dailyBars}>
          {values.map((value, i) => {
            const height = Math.max(2, (value / max) * CHART_HEIGHT)
            const label = labels?.[i] ?? (i === 0 || (i + 1) % 5 === 0 ? String(i + 1) : "")
            return (
              <View key={i} style={[styles.dailyCol, { width: barWidth, marginRight: gap }]}>
                <View style={[styles.bar, { height, width: barWidth }]} />
                <Text style={styles.dailyLabel} numberOfLines={1}>
                  {label}
                </Text>
              </View>
            )
          })}
        </View>
      </View>
    </ScrollView>
  )
}

export function SimpleBreakdownChart({
  items,
  palette,
}: {
  items: { label: string; value: number }[]
  palette: string[]
}) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1

  return (
    <View style={styles.breakdown}>
      {items.map((item, i) => {
        const pct = (item.value / total) * 100
        const color = palette[i % palette.length]
        return (
          <View key={item.label} style={styles.breakdownRow}>
            <View style={styles.breakdownHeader}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Text style={styles.breakdownLabel}>{item.label}</Text>
              <Text style={styles.breakdownAmount}>{formatMoney(item.value)}</Text>
            </View>
            <View style={styles.breakdownTrack}>
              <View style={[styles.breakdownFill, { width: `${pct}%`, backgroundColor: color }]} />
            </View>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  barChart: { paddingTop: 8 },
  barRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    height: CHART_HEIGHT + 44,
    gap: 6,
  },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  bar: {
    width: "75%",
    maxWidth: 48,
    backgroundColor: colors.primary,
    borderRadius: 6,
    minHeight: 4,
  },
  barValue: {
    fontSize: 9,
    color: colors.textMuted,
    marginBottom: 4,
    textAlign: "center",
  },
  barLabel: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 6,
    textAlign: "center",
  },
  dailyChart: { paddingTop: 8 },
  dailyBars: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: CHART_HEIGHT + 24,
  },
  dailyCol: { alignItems: "center", justifyContent: "flex-end" },
  dailyLabel: { fontSize: 9, color: colors.textMuted, marginTop: 4, height: 14 },
  breakdown: { gap: 12 },
  breakdownRow: { gap: 6 },
  breakdownHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  breakdownLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: colors.text },
  breakdownAmount: { fontSize: 13, fontWeight: "700", color: colors.primary },
  breakdownTrack: {
    height: 8,
    backgroundColor: colors.secondary,
    borderRadius: 4,
    overflow: "hidden",
  },
  breakdownFill: { height: "100%", borderRadius: 4 },
})
