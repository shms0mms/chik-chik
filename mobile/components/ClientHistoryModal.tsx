import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { FlatList } from "react-native-gesture-handler"
import { Ionicons } from "@expo/vector-icons"
import { AppModal, ConfirmModal } from "@/components/AppModal"
import { useStore } from "@/lib/store"
import type { Client, Visit } from "@/lib/types"
import { paymentLabel } from "@/lib/payments"
import { formatClientPhone, formatDateShort, formatMoney } from "@/lib/utils"
import { colors } from "@/lib/theme"
import { useMemo, useState } from "react"

export function ClientHistoryModal({
  visible,
  client,
  canDelete,
  onClose,
}: {
  visible: boolean
  client: Client | null
  canDelete: boolean
  onClose: () => void
}) {
  const store = useStore()
  const { height: windowHeight } = useWindowDimensions()
  const [deleteVisitId, setDeleteVisitId] = useState<string | null>(null)

  const visits = useMemo(
    () =>
      client
        ? store.visits
            .filter((v) => v.clientId === client.id)
            .sort((a, b) => b.createdAt - a.createdAt)
        : [],
    [client, store.visits],
  )

  const listHeight = Math.round(windowHeight * 0.55)
  const visitToDelete = visits.find((v) => v.id === deleteVisitId)

  if (!visible || !client) return null

  const renderVisit = ({ item: v }: { item: Visit }) => {
    const service = store.services.find((s) => s.id === v.serviceId)
    const employee = store.employees.find((e) => e.id === v.employeeId)
    const paymentName = paymentLabel(store.paymentMethods, v.paymentMethodId)

    return (
      <View style={styles.row}>
        <View style={styles.rowBody}>
          <Text style={styles.rowTitle}>{service?.name ?? "Услуга"}</Text>
          <Text style={styles.muted}>
            {formatDateShort(v.createdAt)}
            {employee ? ` · ${employee.name}` : ""}
          </Text>
          <Text style={styles.rowPrice}>
            {v.free ? "Бесплатно" : formatMoney(v.price)}
            {!v.free && paymentName ? ` · ${paymentName}` : ""}
          </Text>
        </View>
        {canDelete ? (
          <Pressable style={styles.deleteBtn} onPress={() => setDeleteVisitId(v.id)}>
            <Ionicons name="trash-outline" size={18} color={colors.destructive} />
          </Pressable>
        ) : null}
      </View>
    )
  }

  return (
    <>
      <AppModal visible={visible} title="История услуг" onClose={onClose} wide scroll={false}>
        <FlatList
          data={visits}
          keyExtractor={(v) => v.id}
          renderItem={renderVisit}
          style={{ height: listHeight }}
          nestedScrollEnabled
          showsVerticalScrollIndicator
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.header}>
              <Text style={styles.subtitle}>
                {client.name || "Без имени"} · {formatClientPhone(client)}
              </Text>
              <Text style={styles.regDate}>
                Дата регистрации: {formatDateShort(client.createdAt)}
              </Text>
            </View>
          }
          ListEmptyComponent={<Text style={styles.muted}>Пока нет записей</Text>}
        />
      </AppModal>

      <ConfirmModal
        visible={deleteVisitId !== null}
        title="Удалить запись?"
        message={
          visitToDelete
            ? `Услуга «${store.services.find((s) => s.id === visitToDelete.serviceId)?.name ?? ""}» от ${formatDateShort(visitToDelete.createdAt)} будет удалена.`
            : ""
        }
        onCancel={() => setDeleteVisitId(null)}
        onConfirm={async () => {
          if (deleteVisitId) await store.removeVisit(deleteVisitId)
          setDeleteVisitId(null)
        }}
      />
    </>
  )
}

const styles = StyleSheet.create({
  header: { marginBottom: 12, gap: 4 },
  subtitle: { color: colors.textMuted, fontSize: 13 },
  regDate: { color: colors.primary, fontSize: 13, fontWeight: "600" },
  muted: { color: colors.textMuted, fontSize: 13 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { fontWeight: "600", color: colors.text },
  rowPrice: { fontSize: 13, fontWeight: "600", color: colors.primary },
  deleteBtn: { padding: 8 },
})
