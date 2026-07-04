import { useMemo, useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import {
  endOfDay,
  formatDateRange,
  getBusinessWeekEnd,
  getBusinessWeekStart,
  startOfDay,
} from "@/lib/utils"
import { colors } from "@/lib/theme"

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]

type PickMode = "day" | "range"

type Props = {
  from: number
  to: number
  onChange: (from: number, to: number) => void
}

export function DateRangeCalendar({ from, to, onChange }: Props) {
  const [viewMonth, setViewMonth] = useState(() => new Date(to))
  const [mode, setMode] = useState<PickMode>("range")
  const [picking, setPicking] = useState<"from" | "to">("from")

  const monthLabel = viewMonth.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })
  const singleDay = startOfDay(from) === startOfDay(to)

  const cells = useMemo(() => {
    const year = viewMonth.getFullYear()
    const month = viewMonth.getMonth()
    const first = new Date(year, month, 1)
    const startPad = (first.getDay() + 6) % 7
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const result: { day: number | null; ts: number | null }[] = []

    for (let i = 0; i < startPad; i++) result.push({ day: null, ts: null })
    for (let d = 1; d <= daysInMonth; d++) {
      const ts = startOfDay(new Date(year, month, d))
      result.push({ day: d, ts })
    }
    return result
  }, [viewMonth])

  function selectDay(ts: number) {
    onChange(ts, ts)
    setPicking("from")
  }

  function onDayPress(ts: number) {
    if (mode === "day") {
      selectDay(ts)
      return
    }
    if (picking === "from") {
      onChange(ts, Math.max(ts, to))
      setPicking("to")
    } else {
      if (ts < from) onChange(ts, from)
      else onChange(from, ts)
      setPicking("from")
    }
  }

  function isInRange(ts: number) {
    return ts >= startOfDay(from) && ts <= startOfDay(to)
  }

  function isEdge(ts: number) {
    if (mode === "day" || singleDay) return ts === startOfDay(from)
    return ts === startOfDay(from) || ts === startOfDay(to)
  }

  function setPreset(type: "today" | "week" | "month" | "7days") {
    const now = new Date()
    if (type === "today") {
      selectDay(startOfDay(now))
      setMode("day")
    } else if (type === "week") {
      const start = getBusinessWeekStart(now)
      onChange(start, getBusinessWeekEnd(start))
      setMode("range")
    } else if (type === "month") {
      const start = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1))
      const end = endOfDay(new Date(now.getFullYear(), now.getMonth() + 1, 0))
      onChange(start, end)
      setMode("range")
    } else {
      const end = endOfDay(now)
      const start = new Date(now)
      start.setDate(start.getDate() - 6)
      onChange(startOfDay(start), end)
      setMode("range")
    }
    setPicking("from")
  }

  function switchMode(next: PickMode) {
    setMode(next)
    setPicking("from")
    if (next === "day") selectDay(startOfDay(to))
  }

  const hintText =
    mode === "day"
      ? "Нажмите на день"
      : picking === "from"
        ? "Выберите дату начала"
        : "Выберите дату конца"

  return (
    <View style={styles.wrap}>
      <Text style={styles.rangeLabel}>{formatDateRange(from, to)}</Text>

      <View style={styles.modeRow}>
        <ModeChip label="День" active={mode === "day"} onPress={() => switchMode("day")} />
        <ModeChip label="Период" active={mode === "range"} onPress={() => switchMode("range")} />
      </View>

      <View style={styles.presets}>
        <PresetChip label="Сегодня" onPress={() => setPreset("today")} />
        <PresetChip label="Неделя сб–пт" onPress={() => setPreset("week")} />
        <PresetChip label="Месяц" onPress={() => setPreset("month")} />
        <PresetChip label="7 дней" onPress={() => setPreset("7days")} />
      </View>

      <View style={styles.pickHint}>
        <Text style={styles.hintText}>{hintText}</Text>
      </View>

      <View style={styles.monthNav}>
        <Pressable
          style={styles.navBtn}
          onPress={() =>
            setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
          }
        >
          <Ionicons name="chevron-back" size={20} color={colors.primary} />
        </Pressable>
        <Text style={styles.monthTitle}>{monthLabel}</Text>
        <Pressable
          style={styles.navBtn}
          onPress={() =>
            setViewMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
          }
        >
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((w) => (
          <Text key={w} style={styles.weekDay}>
            {w}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((cell, i) => {
          if (!cell.day || cell.ts === null) {
            return <View key={`e-${i}`} style={styles.cell} />
          }
          const inRange = isInRange(cell.ts)
          const edge = isEdge(cell.ts)
          return (
            <Pressable
              key={cell.ts}
              style={[styles.cell, inRange && styles.cellInRange, edge && styles.cellEdge]}
              onPress={() => onDayPress(cell.ts!)}
            >
              <Text style={[styles.cellText, edge && styles.cellTextEdge]}>{cell.day}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

function ModeChip({
  label,
  active,
  onPress,
}: {
  label: string
  active: boolean
  onPress: () => void
}) {
  return (
    <Pressable style={[styles.modeChip, active && styles.modeChipActive]} onPress={onPress}>
      <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>{label}</Text>
    </Pressable>
  )
}

function PresetChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={styles.preset} onPress={onPress}>
      <Text style={styles.presetText}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  rangeLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "center",
    textTransform: "capitalize",
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: colors.secondary,
    borderRadius: 10,
    padding: 4,
  },
  modeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  modeChipActive: { backgroundColor: colors.card },
  modeChipText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  modeChipTextActive: { color: colors.primary },
  presets: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center" },
  preset: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.secondary,
  },
  presetText: { fontSize: 12, fontWeight: "600", color: colors.primary },
  pickHint: { alignItems: "center" },
  hintText: { fontSize: 12, color: colors.textMuted },
  monthNav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  monthTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    textTransform: "capitalize",
  },
  weekRow: { flexDirection: "row" },
  weekDay: {
    flex: 1,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "600",
    color: colors.textMuted,
  },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 2,
  },
  cellInRange: { backgroundColor: colors.accent },
  cellEdge: { backgroundColor: colors.primary, borderRadius: 8 },
  cellText: { fontSize: 14, fontWeight: "500", color: colors.text },
  cellTextEdge: { color: colors.white, fontWeight: "700" },
})
