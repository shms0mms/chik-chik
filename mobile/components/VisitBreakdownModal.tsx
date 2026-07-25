import { StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { FlatList } from "react-native-gesture-handler"
import { AppModal } from "@/components/AppModal"
import { useStore } from "@/lib/store"
import type { Visit } from "@/lib/types"
import { paymentLabel } from "@/lib/payments"
import { formatDateShort, formatMoney, formatPhone } from "@/lib/utils"
import { colors } from "@/lib/theme"

export function VisitBreakdownModal({
  visible,
  title,
  visits,
  onClose,
}: {
  visible: boolean
  title: string
  visits: Visit[]
  onClose: () => void
}) {
  const store = useStore()
  const { height: windowHeight } = useWindowDimensions()
  const listHeight = Math.round(windowHeight * 0.55)

  const sorted = [...visits].sort((a, b) => b.createdAt - a.createdAt)

  const renderVisit = ({ item: visit }: { item: Visit }) => {
    const service = store.services.find((s) => s.id === visit.serviceId)
    const employee = store.employees.find((e) => e.id === visit.employeeId)
    const client = store.clients.find((c) => c.id === visit.clientId)
    const paymentName = paymentLabel(store.paymentMethods, visit.paymentMethodId)

    return (
      <View style={styles.row}>
        <View style={styles.rowBody}>
          <Text style={styles.rowTitle}>{service?.name ?? "Услуга"}</Text>
          <Text style={styles.muted}>
            {formatDateShort(visit.createdAt)}
            {employee ? ` · ${employee.name}` : ""}
          </Text>
          {client ? (
            <Text style={styles.muted}>
              {client.name || "Без имени"} · {formatPhone(client.phone)}
            </Text>
          ) : null}
          <Text style={styles.rowPrice}>
            {visit.free ? "Бесплатно" : formatMoney(visit.price)}
            {!visit.free && paymentName ? ` · ${paymentName}` : ""}
          </Text>
        </View>
      </View>
    )
  }

  return (
    <AppModal visible={visible} title={title} onClose={onClose} wide scroll={false}>
      <FlatList
        data={sorted}
        keyExtractor={(v) => v.id}
        renderItem={renderVisit}
        style={{ height: listHeight }}
        nestedScrollEnabled
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.muted}>Нет записей</Text>}
      />
    </AppModal>
  )
}

const styles = StyleSheet.create({
  muted: { color: colors.textMuted, fontSize: 13 },
  row: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowBody: { gap: 2 },
  rowTitle: { fontWeight: "600", color: colors.text },
  rowPrice: { fontSize: 13, fontWeight: "600", color: colors.primary },
})
