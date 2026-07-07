import { Pressable, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { AppModal, ConfirmModal } from "@/components/AppModal"
import { useStore } from "@/lib/store"
import type { Client } from "@/lib/types"
import { formatDateShort, formatMoney, formatPhone } from "@/lib/utils"
import { colors } from "@/lib/theme"
import { useState } from "react"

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
  const [deleteVisitId, setDeleteVisitId] = useState<string | null>(null)

  if (!visible || !client) return null

  const visits = store.visits
    .filter((v) => v.clientId === client.id)
    .sort((a, b) => b.createdAt - a.createdAt)

  const visitToDelete = visits.find((v) => v.id === deleteVisitId)

  return (
    <>
      <AppModal visible={visible} title="История услуг" onClose={onClose} wide>
        <Text style={styles.subtitle}>
          {client.name || "Без имени"} · {formatPhone(client.phone)}
        </Text>
        {visits.length === 0 ? (
          <Text style={styles.muted}>Пока нет записей</Text>
        ) : (
          visits.map((v) => {
            const service = store.services.find((s) => s.id === v.serviceId)
            const employee = store.employees.find((e) => e.id === v.employeeId)
            const payment = store.paymentMethods.find((p) => p.id === v.paymentMethodId)
            return (
              <View key={v.id} style={styles.row}>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle}>{service?.name ?? "Услуга"}</Text>
                  <Text style={styles.muted}>
                    {formatDateShort(v.createdAt)}
                    {employee ? ` · ${employee.name}` : ""}
                  </Text>
                  <Text style={styles.rowPrice}>
                    {v.free ? "Бесплатно" : formatMoney(v.price)}
                    {!v.free && payment ? ` · ${payment.name}` : ""}
                  </Text>
                </View>
                {canDelete ? (
                  <Pressable style={styles.deleteBtn} onPress={() => setDeleteVisitId(v.id)}>
                    <Ionicons name="trash-outline" size={18} color={colors.destructive} />
                  </Pressable>
                ) : null}
              </View>
            )
          })
        )}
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
  subtitle: { color: colors.textMuted, fontSize: 13, marginBottom: 12 },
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
