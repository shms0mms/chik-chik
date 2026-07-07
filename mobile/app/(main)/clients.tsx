import { useMemo, useState } from "react"
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { SafeAreaView } from "react-native-safe-area-context"
import {
  AppModal,
  ConfirmModal,
  ModalField,
  ModalFooterButtons,
  ModalInput,
} from "@/components/AppModal"
import { AppHeader } from "@/components/AppHeader"
import { ClientHistoryModal } from "@/components/ClientHistoryModal"
import { VisitModal } from "@/components/VisitModal"
import { useAuth } from "@/lib/auth"
import { canDeleteClient, canDeleteVisit } from "@/lib/permissions"
import { useStore } from "@/lib/store"
import type { Client } from "@/lib/types"
import { formatPhone, isTablet, normalizePhone } from "@/lib/utils"
import { colors } from "@/lib/theme"

export default function ClientsScreen() {
  const { branchId, user } = useAuth()
  const store = useStore()
  const canDelete = canDeleteClient(user)
  const canManageVisits = canDeleteVisit(user)
  const { width } = useWindowDimensions()
  const tablet = isTablet(width)
  const [query, setQuery] = useState("")
  const [addOpen, setAddOpen] = useState(false)
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [visitClient, setVisitClient] = useState<Client | null>(null)
  const [historyClient, setHistoryClient] = useState<Client | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null)

  const clients = useMemo(() => {
    const q = query.trim().toLowerCase()
    const qPhone = normalizePhone(query)
    return store.clients
      .map((c) => ({
        ...c,
        count: store.visits.filter((v) => v.clientId === c.id).length,
      }))
      .filter((c) => {
        if (!q) return true
        return c.name.toLowerCase().includes(q) || (qPhone.length > 0 && c.phone.includes(qPhone))
      })
      .sort((a, b) => b.createdAt - a.createdAt)
  }, [store.clients, store.visits, query])

  if (!branchId) return null

  async function handleAdd() {
    if (!phone.trim()) return
    await store.addClient(name.trim(), phone.trim())
    setName("")
    setPhone("")
    setAddOpen(false)
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader branchId={branchId} />

      {!store.ready ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, tablet && styles.contentTablet]}>
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={18} color={colors.textMuted} style={styles.searchIcon} />
            <TextInput
              style={styles.search}
              value={query}
              onChangeText={setQuery}
              placeholder="Поиск по имени или телефону"
              placeholderTextColor={colors.textMuted}
            />
          </View>

          <Pressable style={styles.addBtn} onPress={() => setAddOpen(true)}>
            <Ionicons name="person-add-outline" size={20} color={colors.white} />
            <Text style={styles.addBtnText}>Новый клиент</Text>
          </Pressable>

          {clients.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.muted}>
                {query ? "Клиенты не найдены." : "Список клиентов пуст."}
              </Text>
            </View>
          ) : (
            <View style={[styles.list, tablet && styles.listTablet]}>
              {clients.map((c) => (
                <View key={c.id} style={[styles.card, tablet && styles.cardTablet]}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{(c.name || "?").slice(0, 1).toUpperCase()}</Text>
                  </View>
                  <View style={styles.cardBody}>
                    <Text style={styles.clientName}>{c.name || "Без имени"}</Text>
                    <Text style={styles.muted}>{formatPhone(c.phone)}</Text>
                    <Text style={styles.count}>{c.count} услуг</Text>
                  </View>
                  <View style={styles.actions}>
                    <Pressable style={styles.visitBtn} onPress={() => setVisitClient(c)}>
                      <Ionicons name="add" size={16} color={colors.white} />
                      <Text style={styles.visitBtnText}>Услуга</Text>
                    </Pressable>
                    {canManageVisits ? (
                      <Pressable onPress={() => setHistoryClient(c)}>
                        <Text style={styles.historyText}>История</Text>
                      </Pressable>
                    ) : null}
                    {canDelete ? (
                      <Pressable onPress={() => setDeleteTarget(c)}>
                        <Text style={styles.deleteText}>Удалить</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      <AppModal
        visible={addOpen}
        title="Новый клиент"
        onClose={() => setAddOpen(false)}
        footer={
          <ModalFooterButtons
            onCancel={() => setAddOpen(false)}
            onConfirm={handleAdd}
            confirmLabel="Добавить"
            confirmDisabled={!phone.trim()}
          />
        }
      >
        <ModalField label="Телефон">
          <ModalInput
            value={phone}
            onChangeText={setPhone}
            placeholder="+7 (___) ___-__-__"
            keyboardType="phone-pad"
          />
        </ModalField>
        <ModalField label="Имя (необязательно)">
          <ModalInput value={name} onChangeText={setName} placeholder="Например: Сергей" />
        </ModalField>
      </AppModal>

      <VisitModal
        visible={visitClient !== null}
        client={visitClient}
        onClose={() => setVisitClient(null)}
      />

      <ClientHistoryModal
        visible={historyClient !== null}
        client={historyClient}
        canDelete={canManageVisits}
        onClose={() => setHistoryClient(null)}
      />

      {canDelete ? (
        <ConfirmModal
          visible={deleteTarget !== null}
          title="Удалить клиента?"
          message={
            deleteTarget
              ? `Клиент ${deleteTarget.name || formatPhone(deleteTarget.phone)} и все его услуги будут удалены.`
              : ""
          }
          onCancel={() => setDeleteTarget(null)}
          onConfirm={async () => {
            if (deleteTarget) await store.removeClient(deleteTarget.id)
            setDeleteTarget(null)
          }}
        />
      ) : null}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  contentTablet: { paddingHorizontal: 32, maxWidth: 900, alignSelf: "center", width: "100%" },
  searchWrap: { position: "relative" },
  searchIcon: { position: "absolute", left: 12, top: 14, zIndex: 1 },
  search: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingLeft: 38,
    paddingRight: 14,
    paddingVertical: 12,
    fontSize: 15,
    backgroundColor: colors.card,
    color: colors.text,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
  },
  addBtnText: { color: colors.white, fontWeight: "700", fontSize: 16 },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  list: { gap: 10 },
  listTablet: { flexDirection: "row", flexWrap: "wrap" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTablet: {
    width: "48%",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontWeight: "700", color: colors.primary },
  cardBody: { flex: 1 },
  clientName: { fontWeight: "700", color: colors.text },
  muted: { color: colors.textMuted, fontSize: 12 },
  count: { marginTop: 2, color: colors.primary, fontSize: 12, fontWeight: "600" },
  actions: { alignItems: "flex-end", gap: 6 },
  visitBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  visitBtnText: { color: colors.white, fontSize: 12, fontWeight: "600" },
  historyText: { color: colors.primary, fontSize: 11, fontWeight: "600" },
  deleteText: { color: colors.textMuted, fontSize: 11 },
})
