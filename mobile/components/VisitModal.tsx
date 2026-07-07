import { useEffect, useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import {
  AppModal,
  ModalFooterButtons,
} from "@/components/AppModal"
import { useStore } from "@/lib/store"
import type { Client } from "@/lib/types"
import { FREE_EVERY } from "@/lib/types"
import { countQualifyingVisits, formatMoney, formatPhone, nextIsFree } from "@/lib/utils"
import { colors } from "@/lib/theme"

export function VisitModal({
  visible,
  client,
  onClose,
}: {
  visible: boolean
  client: Client | null
  onClose: () => void
}) {
  const store = useStore()
  const [serviceId, setServiceId] = useState("")
  const [employeeId, setEmployeeId] = useState("")
  const [paymentId, setPaymentId] = useState("")

  useEffect(() => {
    if (visible) {
      setServiceId(store.services[0]?.id ?? "")
      setEmployeeId(store.employees[0]?.id ?? "")
      setPaymentId(store.paymentMethods[0]?.id ?? "")
    }
  }, [visible, store.services, store.employees, store.paymentMethods])

  if (!visible || !client) return null

  const currentClient = client
  const service = store.services.find((s) => s.id === serviceId)
  const totalVisits = store.visits.filter((v) => v.clientId === currentClient.id).length
  const qualifyingCount = countQualifyingVisits(
    store.visits,
    currentClient.id,
    store.services,
  )
  const countsThisVisit = service?.countsTowardFree ?? false
  const free = countsThisVisit && nextIsFree(qualifyingCount)
  const price = free ? 0 : (service?.price ?? 0)
  const nextTotal = totalVisits + 1
  const nextQualifying = qualifyingCount + (countsThisVisit ? 1 : 0)

  async function handleSave() {
    if (!service) return
    await store.addVisit({
      clientId: currentClient.id,
      serviceId,
      employeeId,
      paymentMethodId: free ? "" : paymentId,
      price,
      free,
    })
    onClose()
  }

  return (
    <AppModal
      visible={visible}
      title="Отметить услугу"
      onClose={onClose}
      wide
      footer={
        <ModalFooterButtons
          onCancel={onClose}
          onConfirm={handleSave}
          confirmLabel={free ? "Записать бесплатно" : `Записать · ${formatMoney(price)}`}
          confirmDisabled={!service}
        />
      }
    >
      <Text style={styles.subtitle}>
        {currentClient.name || "Без имени"} · {formatPhone(currentClient.phone)} · {nextTotal}-я услуга
        {countsThisVisit ? ` (${nextQualifying}-я в бонусной программе)` : ""}
      </Text>

      {free ? (
        <View style={styles.freeBanner}>
          <Ionicons name="gift-outline" size={20} color={colors.primary} />
          <Text style={styles.freeText}>
            Каждая {FREE_EVERY}-я услуга из бонусной программы бесплатная — эта в подарок!
          </Text>
        </View>
      ) : service && !countsThisVisit ? (
        <View style={styles.hintBanner}>
          <Text style={styles.hintText}>
            Эта услуга не участвует в программе «6-я бесплатная».
          </Text>
        </View>
      ) : null}

      <PickGroup
        label="Услуга"
        items={store.services.map((s) => ({
          id: s.id,
          label: s.name,
          sub: formatMoney(s.price) + (s.countsTowardFree ? "" : " · без бонуса"),
        }))}
        value={serviceId}
        onChange={setServiceId}
      />
      <PickGroup
        label="Мастер"
        items={store.employees.map((e) => ({ id: e.id, label: e.name }))}
        value={employeeId}
        onChange={setEmployeeId}
      />
      {!free ? (
        <PickGroup
          label="Оплата"
          items={store.paymentMethods.map((p) => ({ id: p.id, label: p.name }))}
          value={paymentId}
          onChange={setPaymentId}
        />
      ) : null}
    </AppModal>
  )
}

function PickGroup({
  label,
  items,
  value,
  onChange,
}: {
  label: string
  items: { id: string; label: string; sub?: string }[]
  value: string
  onChange: (id: string) => void
}) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupLabel}>{label}</Text>
      {items.length === 0 ? (
        <Text style={styles.emptyHint}>Сначала добавьте в разделе «Управление».</Text>
      ) : (
        items.map((item) => {
          const active = value === item.id
          return (
            <Pressable
              key={item.id}
              style={[styles.pickItem, active && styles.pickItemActive]}
              onPress={() => onChange(item.id)}
            >
              <View style={[styles.radio, active && styles.radioActive]}>
                {active ? <Ionicons name="checkmark" size={12} color={colors.white} /> : null}
              </View>
              <Text style={[styles.pickLabel, active && styles.pickLabelActive]}>{item.label}</Text>
              {item.sub ? <Text style={styles.pickSub}>{item.sub}</Text> : null}
            </Pressable>
          )
        })
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  subtitle: { color: colors.textMuted, fontSize: 13, marginBottom: 12 },
  freeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  freeText: { flex: 1, fontSize: 13, fontWeight: "500", color: colors.primary },
  hintBanner: {
    backgroundColor: colors.secondary,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  hintText: { fontSize: 13, color: colors.textMuted },
  group: { marginBottom: 12 },
  groupLabel: { fontSize: 13, fontWeight: "700", color: colors.textMuted, marginBottom: 8 },
  emptyHint: { fontSize: 12, color: colors.textMuted },
  pickItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
    backgroundColor: colors.background,
  },
  pickItemActive: { borderColor: colors.primary, backgroundColor: colors.accent },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickLabel: { flex: 1, fontSize: 14, color: colors.text },
  pickLabelActive: { fontWeight: "600" },
  pickSub: { fontSize: 12, color: colors.textMuted, fontWeight: "600" },
})
