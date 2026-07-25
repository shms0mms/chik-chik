import { useEffect, useMemo, useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import {
  AppModal,
  ModalField,
  ModalInput,
  ModalFooterButtons,
} from "@/components/AppModal"
import { useStore } from "@/lib/store"
import type { Client, Service } from "@/lib/types"
import { FREE_EVERY } from "@/lib/types"
import { countQualifyingVisits, formatClientPhone, formatMoney, isServiceClient, nextIsFree } from "@/lib/utils"
import { colors } from "@/lib/theme"

type ServiceLine = {
  service: Service
  price: number
  free: boolean
  customPriceInvalid: boolean
}

function computeServiceLines(
  selectedIds: string[],
  services: Service[],
  customPrices: Record<string, string>,
  qualifyingCount: number,
): ServiceLine[] {
  let qc = qualifyingCount
  const lines: ServiceLine[] = []

  for (const serviceId of selectedIds) {
    const service = services.find((s) => s.id === serviceId)
    if (!service) continue

    if (service.countsTowardFree && nextIsFree(qc)) {
      lines.push({ service, price: 0, free: true, customPriceInvalid: false })
      qc++
      continue
    }

    const customPriceNum = Number(customPrices[serviceId] ?? "")
    const hasCustom = service.allowCustomPrice
    const customPriceInvalid =
      hasCustom && (!customPrices[serviceId] || Number.isNaN(customPriceNum) || customPriceNum < 0)
    const price = hasCustom ? customPriceNum : service.price

    lines.push({ service, price, free: false, customPriceInvalid })
    if (service.countsTowardFree) qc++
  }

  return lines
}

export function VisitModal({
  visible,
  client,
  kioskMode = false,
  onClose,
}: {
  visible: boolean
  client: Client | null
  kioskMode?: boolean
  onClose: () => void
}) {
  const store = useStore()
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [customPrices, setCustomPrices] = useState<Record<string, string>>({})
  const [employeeId, setEmployeeId] = useState("")
  const [paymentId, setPaymentId] = useState("")
  const [saving, setSaving] = useState(false)

  const guestClient = client ? isServiceClient(client) : false

  const qualifyingCount = useMemo(() => {
    if (!client) return 0
    return countQualifyingVisits(store.visits, client.id, store.services, client)
  }, [client, store.visits, store.services])

  const bonusSlot = !guestClient && nextIsFree(qualifyingCount)
  const bonusServices = useMemo(
    () => store.services.filter((s) => s.countsTowardFree),
    [store.services],
  )

  useEffect(() => {
    if (!visible || !client) return

    let initialIds: string[] = []
    const initialCustom: Record<string, string> = {}

    if (kioskMode) {
      if (bonusSlot && bonusServices.length > 0) {
        initialIds = [bonusServices[0].id]
      }
      setEmployeeId("")
    } else {
      const first = store.services[0]
      if (first) {
        initialIds = [first.id]
        if (first.allowCustomPrice) initialCustom[first.id] = String(first.price)
      }
      setEmployeeId(store.employees[0]?.id ?? "")
    }

    for (const id of initialIds) {
      const service = store.services.find((s) => s.id === id)
      if (service?.allowCustomPrice && !initialCustom[id]) {
        initialCustom[id] = String(service.price)
      }
    }

    setSelectedIds(initialIds)
    setCustomPrices(initialCustom)
    setPaymentId(store.paymentMethods[0]?.id ?? "")
    setSaving(false)
  }, [
    visible,
    client?.id,
    kioskMode,
    bonusSlot,
    bonusServices,
    store.services,
    store.employees,
    store.paymentMethods,
  ])

  if (!visible || !client) return null

  const currentClient = client
  const totalVisits = store.visits.filter((v) => v.clientId === currentClient.id).length
  const serviceLines = computeServiceLines(
    selectedIds,
    store.services,
    customPrices,
    qualifyingCount,
  )
  const totalPaid = serviceLines.filter((l) => !l.free).reduce((sum, l) => sum + l.price, 0)
  const allFree = serviceLines.length > 0 && serviceLines.every((l) => l.free)
  const anyCustomInvalid = serviceLines.some((l) => l.customPriceInvalid)
  const hasQualifyingSelected = serviceLines.some((l) => l.service.countsTowardFree)
  const nextTotal = totalVisits + selectedIds.length
  const qualifyingInBatch = serviceLines.filter((l) => l.service.countsTowardFree).length
  const nextQualifying = qualifyingCount + qualifyingInBatch

  function toggleService(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        setCustomPrices((cp) => {
          const next = { ...cp }
          delete next[id]
          return next
        })
        return prev.filter((x) => x !== id)
      }
      const service = store.services.find((s) => s.id === id)
      if (service?.allowCustomPrice) {
        setCustomPrices((cp) => ({ ...cp, [id]: String(service.price) }))
      }
      return [...prev, id]
    })
  }

  async function handleSave() {
    if (saving) return
    if (!employeeId || selectedIds.length === 0) return
    if (!allFree && !paymentId) return
    if (anyCustomInvalid) return

    setSaving(true)
    try {
      await store.addVisits(
        serviceLines.map((line) => ({
          clientId: currentClient.id,
          serviceId: line.service.id,
          employeeId,
          paymentMethodId: line.free ? "" : paymentId,
          price: line.price,
          free: line.free,
        })),
      )
      onClose()
    } catch {
      setSaving(false)
    }
  }

  const confirmLabel =
    serviceLines.length === 0
      ? "Записать"
      : allFree
        ? "Записать бесплатно"
        : `Записать · ${formatMoney(totalPaid)}`

  return (
    <AppModal
      visible={visible}
      title="Отметить услуги"
      onClose={onClose}
      wide
      footer={
        <ModalFooterButtons
          onCancel={onClose}
          onConfirm={handleSave}
          confirmLabel={confirmLabel}
          confirmDisabled={
            selectedIds.length === 0 ||
            !employeeId ||
            (!allFree && !paymentId) ||
            anyCustomInvalid
          }
          loading={saving}
        />
      }
    >
      <Text style={styles.subtitle}>
        {currentClient.name || "Без имени"} · {formatClientPhone(currentClient)}
        {selectedIds.length > 0
          ? ` · ${nextTotal - selectedIds.length + 1}–${nextTotal}-я услуга`
          : ` · ${totalVisits + 1}-я услуга`}
        {qualifyingInBatch > 0 ? ` (${nextQualifying - qualifyingInBatch + 1}–${nextQualifying}-я в бонусной программе)` : ""}
      </Text>

      {guestClient ? (
        <View style={styles.hintBanner}>
          <Text style={styles.hintText}>
            Гость без регистрации — бонусная программа «6-я бесплатная» не действует.
          </Text>
        </View>
      ) : null}

      {bonusSlot && selectedIds.length === 0 ? (
        <View style={styles.freeBanner}>
          <Ionicons name="gift-outline" size={20} color={colors.primary} />
          <Text style={styles.freeText}>
            Клиенту положена бесплатная услуга! Выберите услугу из бонусной программы.
          </Text>
        </View>
      ) : null}

      {bonusSlot && selectedIds.length > 0 && !hasQualifyingSelected ? (
        <View style={styles.hintBanner}>
          <Text style={styles.hintText}>
            Выбранные услуги не участвуют в бонусной программе — визит будет платным. Добавьте
            услугу из программы для бесплатной записи.
          </Text>
        </View>
      ) : null}

      {serviceLines.some((l) => l.free) ? (
        <View style={styles.freeBanner}>
          <Ionicons name="gift-outline" size={20} color={colors.primary} />
          <Text style={styles.freeText}>
            Каждая {FREE_EVERY}-я услуга из бонусной программы бесплатная — одна из выбранных в
            подарок!
          </Text>
        </View>
      ) : null}

      <MultiPickGroup
        label={kioskMode ? "Услуги *" : "Услуги"}
        hint="Можно выбрать несколько"
        items={store.services.map((s) => ({
          id: s.id,
          label: s.name,
          sub:
            (s.allowCustomPrice ? "произвольная цена" : formatMoney(s.price)) +
            (s.countsTowardFree ? "" : " · без бонуса"),
        }))}
        selected={selectedIds}
        onToggle={toggleService}
      />

      {serviceLines
        .filter((line) => line.service.allowCustomPrice && !line.free)
        .map((line) => (
          <ModalField key={line.service.id} label={`${line.service.name} — сумма, ₽`}>
            <ModalInput
              value={customPrices[line.service.id] ?? ""}
              onChangeText={(value) =>
                setCustomPrices((cp) => ({
                  ...cp,
                  [line.service.id]: value.replace(/\D/g, ""),
                }))
              }
              placeholder="0"
              keyboardType="numeric"
            />
          </ModalField>
        ))}

      <PickGroup
        label={kioskMode ? "Мастер *" : "Мастер"}
        items={store.employees.map((e) => ({ id: e.id, label: e.name }))}
        value={employeeId}
        onChange={setEmployeeId}
      />
      {!allFree && selectedIds.length > 0 ? (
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

function MultiPickGroup({
  label,
  hint,
  items,
  selected,
  onToggle,
}: {
  label: string
  hint?: string
  items: { id: string; label: string; sub?: string }[]
  selected: string[]
  onToggle: (id: string) => void
}) {
  return (
    <View style={styles.group}>
      <View style={styles.groupHeader}>
        <Text style={styles.groupLabel}>{label}</Text>
        {hint ? <Text style={styles.groupHint}>{hint}</Text> : null}
      </View>
      {items.length === 0 ? (
        <Text style={styles.emptyHint}>Сначала добавьте в разделе «Управление».</Text>
      ) : (
        items.map((item) => {
          const active = selected.includes(item.id)
          return (
            <Pressable
              key={item.id}
              style={[styles.pickItem, active && styles.pickItemActive]}
              onPress={() => onToggle(item.id)}
            >
              <View style={[styles.checkbox, active && styles.checkboxActive]}>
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
  groupHeader: { flexDirection: "row", alignItems: "baseline", gap: 8, marginBottom: 8 },
  groupLabel: { fontSize: 13, fontWeight: "700", color: colors.textMuted },
  groupHint: { fontSize: 12, color: colors.textMuted },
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
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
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
