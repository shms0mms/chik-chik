import { useState } from "react"
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { Redirect } from "expo-router"
import { SafeAreaView } from "react-native-safe-area-context"
import {
  AppModal,
  ConfirmModal,
  ModalField,
  ModalFooterButtons,
  ModalInput,
} from "@/components/AppModal"
import { AppHeader } from "@/components/AppHeader"
import { useAuth } from "@/lib/auth"
import { canManageSettings } from "@/lib/permissions"
import { useStore } from "@/lib/store"
import type { Employee, PaymentMethod, Service } from "@/lib/types"
import { BRANCHES, type BranchId } from "@/lib/types"
import { branchName, formatMoney, isTablet } from "@/lib/utils"
import { colors } from "@/lib/theme"

type Tab = "services" | "employees" | "payments"

export default function SettingsScreen() {
  const { branchId, user } = useAuth()
  const store = useStore()
  const { width } = useWindowDimensions()
  const tablet = isTablet(width)
  const [tab, setTab] = useState<Tab>("services")

  const [serviceModal, setServiceModal] = useState<{ mode: "add" | "edit"; item?: Service } | null>(null)
  const [serviceName, setServiceName] = useState("")
  const [servicePrice, setServicePrice] = useState("")
  const [serviceCountsTowardFree, setServiceCountsTowardFree] = useState(true)
  const [serviceAllowCustomPrice, setServiceAllowCustomPrice] = useState(false)

  const [employeeModal, setEmployeeModal] = useState<{ mode: "add" | "edit"; item?: Employee } | null>(null)
  const [employeeName, setEmployeeName] = useState("")
  const [employeeBranchId, setEmployeeBranchId] = useState<BranchId>("vampilova")

  const [paymentModal, setPaymentModal] = useState<{ mode: "add" | "edit"; item?: PaymentMethod } | null>(null)
  const [paymentName, setPaymentName] = useState("")

  const [deleteService, setDeleteService] = useState<Service | null>(null)
  const [deleteEmployee, setDeleteEmployee] = useState<Employee | null>(null)
  const [deletePayment, setDeletePayment] = useState<PaymentMethod | null>(null)

  if (!branchId) return null
  if (!canManageSettings(user)) return <Redirect href="/(main)/clients" />

  function openServiceAdd() {
    setServiceName("")
    setServicePrice("")
    setServiceCountsTowardFree(true)
    setServiceAllowCustomPrice(false)
    setServiceModal({ mode: "add" })
  }

  function openServiceEdit(item: Service) {
    setServiceName(item.name)
    setServicePrice(String(item.price))
    setServiceCountsTowardFree(item.countsTowardFree)
    setServiceAllowCustomPrice(item.allowCustomPrice)
    setServiceModal({ mode: "edit", item })
  }

  async function saveService() {
    const price = Number(servicePrice)
    if (!serviceName.trim() || Number.isNaN(price) || price < 0) return
    if (serviceModal?.mode === "edit" && serviceModal.item) {
      await store.updateService(
        serviceModal.item.id,
        serviceName.trim(),
        price,
        serviceCountsTowardFree,
        serviceAllowCustomPrice,
      )
    } else {
      await store.addService(
        serviceName.trim(),
        price,
        serviceCountsTowardFree,
        serviceAllowCustomPrice,
      )
    }
    setServiceModal(null)
  }

  function openEmployeeAdd() {
    setEmployeeName("")
    setEmployeeBranchId(branchId)
    setEmployeeModal({ mode: "add" })
  }

  function openEmployeeEdit(item: Employee) {
    setEmployeeName(item.name)
    setEmployeeBranchId(item.branchId)
    setEmployeeModal({ mode: "edit", item })
  }

  async function saveEmployee() {
    if (!employeeName.trim()) return
    if (employeeModal?.mode === "edit" && employeeModal.item) {
      await store.updateEmployee(employeeModal.item.id, employeeName.trim(), employeeBranchId)
    } else {
      await store.addEmployee(employeeName.trim(), employeeBranchId)
    }
    setEmployeeModal(null)
  }

  function openPaymentAdd() {
    setPaymentName("")
    setPaymentModal({ mode: "add" })
  }

  function openPaymentEdit(item: PaymentMethod) {
    setPaymentName(item.name)
    setPaymentModal({ mode: "edit", item })
  }

  async function savePayment() {
    if (!paymentName.trim()) return
    if (paymentModal?.mode === "edit" && paymentModal.item) {
      await store.updatePaymentMethod(paymentModal.item.id, paymentName.trim())
    } else {
      await store.addPaymentMethod(paymentName.trim())
    }
    setPaymentModal(null)
  }

  const tabs: { id: Tab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { id: "services", label: "Услуги", icon: "cut-outline" },
    { id: "employees", label: "Мастера", icon: "people-outline" },
    { id: "payments", label: "Оплата", icon: "card-outline" },
  ]

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader branchId={branchId} />

      {!store.ready ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, tablet && styles.contentTablet]}>
          <Text style={styles.pageTitle}>Управление</Text>
          <Text style={styles.pageSubtitle}>Услуги, мастера и виды оплаты</Text>

          <View style={[styles.tabRow, tablet && styles.tabRowTablet]}>
            {tabs.map((t) => (
              <Pressable
                key={t.id}
                style={[styles.tabBtn, tab === t.id && styles.tabBtnActive]}
                onPress={() => setTab(t.id)}
              >
                <Ionicons
                  name={t.icon}
                  size={16}
                  color={tab === t.id ? colors.primary : colors.textMuted}
                />
                <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>

          {tab === "services" && (
            <Section
              title="Услуги и стоимость"
              onAdd={openServiceAdd}
              addLabel="Добавить услугу"
              empty="Нет услуг."
              tablet={tablet}
            >
              {store.services.map((s) => (
                <ItemCard
                  key={s.id}
                  icon="cut-outline"
                  title={s.name}
                  subtitle={
                    formatMoney(s.price) +
                    (s.countsTowardFree ? " · в бонусной программе" : " · без бонуса") +
                    (s.allowCustomPrice ? " · произвольная цена" : "")
                  }
                  onEdit={() => openServiceEdit(s)}
                  onDelete={() => setDeleteService(s)}
                  tablet={tablet}
                />
              ))}
            </Section>
          )}

          {tab === "employees" && (
            <Section
              title="Мастера филиала"
              onAdd={openEmployeeAdd}
              addLabel="Добавить мастера"
              empty="Нет мастеров."
              tablet={tablet}
            >
              {store.employees.map((e) => {
                const count = store.visits.filter((v) => v.employeeId === e.id).length
                return (
                  <ItemCard
                    key={e.id}
                    icon="person-outline"
                    title={e.name}
                    subtitle={`${branchName(e.branchId)} · ${count} услуг`}
                    onEdit={() => openEmployeeEdit(e)}
                    onDelete={() => setDeleteEmployee(e)}
                    tablet={tablet}
                  />
                )
              })}
            </Section>
          )}

          {tab === "payments" && (
            <Section
              title="Виды оплаты"
              onAdd={openPaymentAdd}
              addLabel="Добавить оплату"
              empty="Нет видов оплаты."
              tablet={tablet}
            >
              {store.paymentMethods.map((p) => {
                const sum = store.visits
                  .filter((v) => v.paymentMethodId === p.id && !v.free)
                  .reduce((acc, v) => acc + v.price, 0)
                return (
                  <ItemCard
                    key={p.id}
                    icon="card-outline"
                    title={p.name}
                    subtitle={`Получено: ${formatMoney(sum)}`}
                    onEdit={() => openPaymentEdit(p)}
                    onDelete={() => setDeletePayment(p)}
                    tablet={tablet}
                  />
                )
              })}
            </Section>
          )}
        </ScrollView>
      )}

      <AppModal
        visible={serviceModal !== null}
        title={serviceModal?.mode === "edit" ? "Редактировать услугу" : "Новая услуга"}
        onClose={() => setServiceModal(null)}
        footer={
          <ModalFooterButtons
            onCancel={() => setServiceModal(null)}
            onConfirm={saveService}
            confirmLabel={serviceModal?.mode === "edit" ? "Сохранить" : "Добавить"}
          />
        }
      >
        <ModalField label="Название">
          <ModalInput
            value={serviceName}
            onChangeText={setServiceName}
            placeholder="Например: Стрижка"
          />
        </ModalField>
        <ModalField label="Стоимость, ₽">
          <ModalInput
            value={servicePrice}
            onChangeText={setServicePrice}
            placeholder="800"
            keyboardType="numeric"
          />
        </ModalField>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchLabel}>Произвольная цена</Text>
            <Text style={styles.switchHint}>
              При записи можно вручную указать любую сумму (только цифры).
            </Text>
          </View>
          <Switch
            value={serviceAllowCustomPrice}
            onValueChange={setServiceAllowCustomPrice}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>
        <View style={styles.switchRow}>
          <View style={styles.switchText}>
            <Text style={styles.switchLabel}>Считать в бонусную программу</Text>
            <Text style={styles.switchHint}>
              Если включено, услуга участвует в «каждая 6-я бесплатная» (обычно стрижки).
            </Text>
          </View>
          <Switch
            value={serviceCountsTowardFree}
            onValueChange={setServiceCountsTowardFree}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>
      </AppModal>

      <AppModal
        visible={employeeModal !== null}
        title={employeeModal?.mode === "edit" ? "Редактировать мастера" : "Новый мастер"}
        onClose={() => setEmployeeModal(null)}
        footer={
          <ModalFooterButtons
            onCancel={() => setEmployeeModal(null)}
            onConfirm={saveEmployee}
            confirmLabel={employeeModal?.mode === "edit" ? "Сохранить" : "Добавить"}
          />
        }
      >
        <ModalField label="Имя">
          <ModalInput value={employeeName} onChangeText={setEmployeeName} placeholder="Например: Анна" />
        </ModalField>
        <ModalField label="Филиал">
          <View style={styles.branchRow}>
            {BRANCHES.map((b) => (
              <Pressable
                key={b.id}
                style={[styles.branchChip, employeeBranchId === b.id && styles.branchChipActive]}
                onPress={() => setEmployeeBranchId(b.id)}
              >
                <Text
                  style={[
                    styles.branchChipText,
                    employeeBranchId === b.id && styles.branchChipTextActive,
                  ]}
                >
                  {b.name}
                </Text>
              </Pressable>
            ))}
          </View>
        </ModalField>
      </AppModal>

      <AppModal
        visible={paymentModal !== null}
        title={paymentModal?.mode === "edit" ? "Редактировать оплату" : "Новый вид оплаты"}
        onClose={() => setPaymentModal(null)}
        footer={
          <ModalFooterButtons
            onCancel={() => setPaymentModal(null)}
            onConfirm={savePayment}
            confirmLabel={paymentModal?.mode === "edit" ? "Сохранить" : "Добавить"}
          />
        }
      >
        <ModalField label="Название">
          <ModalInput value={paymentName} onChangeText={setPaymentName} placeholder="Например: Карта" />
        </ModalField>
      </AppModal>

      <ConfirmModal
        visible={deleteService !== null}
        title="Удалить услугу?"
        message={deleteService ? `Услуга «${deleteService.name}» будет удалена.` : ""}
        onCancel={() => setDeleteService(null)}
        onConfirm={async () => {
          if (deleteService) await store.removeService(deleteService.id)
          setDeleteService(null)
        }}
      />
      <ConfirmModal
        visible={deleteEmployee !== null}
        title="Удалить мастера?"
        message={deleteEmployee ? `Мастер ${deleteEmployee.name} будет удалён.` : ""}
        onCancel={() => setDeleteEmployee(null)}
        onConfirm={async () => {
          if (deleteEmployee) await store.removeEmployee(deleteEmployee.id)
          setDeleteEmployee(null)
        }}
      />
      <ConfirmModal
        visible={deletePayment !== null}
        title="Удалить вид оплаты?"
        message={deletePayment ? `Вид оплаты «${deletePayment.name}» будет удалён.` : ""}
        onCancel={() => setDeletePayment(null)}
        onConfirm={async () => {
          if (deletePayment) await store.removePaymentMethod(deletePayment.id)
          setDeletePayment(null)
        }}
      />
    </SafeAreaView>
  )
}

function Section({
  title,
  onAdd,
  addLabel,
  empty,
  children,
  tablet,
}: {
  title: string
  onAdd: () => void
  addLabel: string
  empty: string
  children: React.ReactNode
  tablet: boolean
}) {
  const childArray = Array.isArray(children) ? children : [children]
  const hasItems = childArray.some(Boolean) && childArray.length > 0 && childArray[0] !== false

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Pressable style={styles.addSmall} onPress={onAdd}>
          <Ionicons name="add" size={16} color={colors.white} />
          <Text style={styles.addSmallText}>{addLabel}</Text>
        </Pressable>
      </View>
      <View style={[styles.items, tablet && styles.itemsTablet]}>
        {!hasItems ? (
          <View style={styles.emptyCard}>
            <Text style={styles.muted}>{empty}</Text>
          </View>
        ) : (
          children
        )}
      </View>
    </View>
  )
}

function ItemCard({
  icon,
  title,
  subtitle,
  onEdit,
  onDelete,
  tablet,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  subtitle: string
  onEdit: () => void
  onDelete: () => void
  tablet: boolean
}) {
  return (
    <View style={[styles.itemCard, tablet && styles.itemCardTablet]}>
      <View style={styles.itemIcon}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.itemBody}>
        <Text style={styles.itemTitle}>{title}</Text>
        <Text style={styles.itemSub}>{subtitle}</Text>
      </View>
      <View style={styles.itemActions}>
        <Pressable style={styles.iconBtn} onPress={onEdit}>
          <Ionicons name="create-outline" size={18} color={colors.primary} />
        </Pressable>
        <Pressable style={styles.iconBtn} onPress={onDelete}>
          <Ionicons name="trash-outline" size={18} color={colors.destructive} />
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  contentTablet: { paddingHorizontal: 32, maxWidth: 900, alignSelf: "center", width: "100%" },
  pageTitle: { fontSize: 22, fontWeight: "700", color: colors.text },
  pageSubtitle: { fontSize: 14, color: colors.textMuted },
  tabRow: { flexDirection: "row", gap: 8 },
  tabRowTablet: { gap: 12 },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtnActive: { backgroundColor: colors.accent, borderColor: colors.primary },
  tabText: { fontSize: 12, fontWeight: "600", color: colors.textMuted },
  tabTextActive: { color: colors.primary },
  section: { gap: 10 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: colors.textMuted },
  addSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addSmallText: { color: colors.white, fontSize: 12, fontWeight: "600" },
  items: { gap: 8 },
  itemsTablet: { flexDirection: "row", flexWrap: "wrap" },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemCardTablet: { width: "48%" },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  itemBody: { flex: 1 },
  itemTitle: { fontWeight: "700", color: colors.text },
  itemSub: { color: colors.primary, fontSize: 13, fontWeight: "600", marginTop: 2 },
  itemActions: { flexDirection: "row", gap: 4 },
  iconBtn: { padding: 8 },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    width: "100%",
  },
  muted: { color: colors.textMuted, fontSize: 13 },
  branchRow: { flexDirection: "row", gap: 8 },
  branchChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  branchChipActive: { backgroundColor: colors.accent, borderColor: colors.primary },
  branchChipText: { fontSize: 14, fontWeight: "600", color: colors.textMuted },
  branchChipTextActive: { color: colors.primary },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  switchText: { flex: 1, gap: 4 },
  switchLabel: { fontSize: 14, fontWeight: "600", color: colors.text },
  switchHint: { fontSize: 12, color: colors.textMuted, lineHeight: 16 },
})
