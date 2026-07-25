import { StyleSheet, Text, View } from "react-native"
import { AppModal } from "@/components/AppModal"
import { formatMoney } from "@/lib/utils"
import { colors } from "@/lib/theme"

export function RevenueBreakdownModal({
  visible,
  cashRevenue,
  cardRevenue,
  onClose,
}: {
  visible: boolean
  cashRevenue: number
  cardRevenue: number
  onClose: () => void
}) {
  const total = cashRevenue + cardRevenue

  return (
    <AppModal visible={visible} title="Выручка за сегодня" onClose={onClose}>
      <View style={styles.rows}>
        <View style={styles.row}>
          <Text style={styles.label}>Наличка</Text>
          <Text style={styles.value}>{formatMoney(cashRevenue)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Карта</Text>
          <Text style={styles.value}>{formatMoney(cardRevenue)}</Text>
        </View>
        <View style={[styles.row, styles.totalRow]}>
          <Text style={styles.totalLabel}>Итого</Text>
          <Text style={styles.totalValue}>{formatMoney(total)}</Text>
        </View>
      </View>
      {/* <Text style={styles.hint}>Сверьте наличку с деньгами в кассе.</Text> */}
    </AppModal>
  )
}

const styles = StyleSheet.create({
  rows: { gap: 0 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  label: { fontSize: 16, color: colors.text },
  value: { fontSize: 18, fontWeight: "700", color: colors.primary },
  totalRow: { borderBottomWidth: 0, paddingTop: 16 },
  totalLabel: { fontSize: 16, fontWeight: "700", color: colors.text },
  totalValue: { fontSize: 22, fontWeight: "700", color: colors.primary },
  hint: { marginTop: 12, fontSize: 13, color: colors.textMuted, textAlign: "center" },
})
