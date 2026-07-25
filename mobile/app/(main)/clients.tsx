import { useCallback, useMemo, useState } from "react"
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
import { useFocusEffect } from "expo-router"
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
import { canDeleteClient, canDeleteVisit, isBarber } from "@/lib/permissions"
import { useStore } from "@/lib/store"
import type { Client } from "@/lib/types"
import { formatClientPhone, formatPhone, formatPhoneInput, isServiceClient, isTablet, isValidPhone, normalizePhone } from "@/lib/utils"
import { colors } from "@/lib/theme"

const PHONE_HINT = "Формат: 8 (XXX) XXX-XX-XX — 11 цифр, начинается с 8"

export default function ClientsScreen() {
  const { branchId, user } = useAuth()
  const store = useStore()
  const kioskMode = isBarber(user)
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

  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  const guestClient = useMemo(
    () => store.clients.find((c) => isServiceClient(c)) ?? null,
    [store.clients],
  )

  const qPhone = normalizePhone(query)
  const phoneSearchReady = isValidPhone(qPhone)
  const addPhoneValid = isValidPhone(phone)

  const clients = useMemo(() => {
    const q = query.trim().toLowerCase()
    return store.clients
      .map((c) => ({
        ...c,
        count: store.visits.filter((v) => v.clientId === c.id).length,
      }))
      .filter((c) => !isServiceClient(c))
      .filter((c) => {
        if (kioskMode) {
          return phoneSearchReady && normalizePhone(c.phone) === qPhone
        }
        if (!q) return true
        return (
          c.name.toLowerCase().includes(q) ||
          (qPhone.length > 0 && normalizePhone(c.phone).includes(qPhone))
        )
      })
      .sort((a, b) => b.createdAt - a.createdAt)
  }, [store.clients, store.visits, query, kioskMode, phoneSearchReady, qPhone])

  const resetAddForm = useCallback(() => {
    setName("")
    setPhone("")
    setPhoneError(null)
  }, [])

  const closeAddClient = useCallback(() => {
    setAddOpen(false)
    resetAddForm()
  }, [resetAddForm])

  useFocusEffect(
    useCallback(() => {
      return () => {
        setQuery("")
        setAddOpen(false)
        resetAddForm()
        setVisitClient(null)
      }
    }, [resetAddForm]),
  )

  if (!branchId) return null

  async function handleAdd() {
    if (!branchId) return
    if (!isValidPhone(phone)) {
      setPhoneError(PHONE_HINT)
      return
    }
    const trimmedName = name.trim()
    const trimmedPhone = normalizePhone(phone)
    const duplicate = store.clients.some((c) => normalizePhone(c.phone) === trimmedPhone)
    if (duplicate) {
      setPhoneError("Клиент с таким номером уже зарегистрирован")
      return
    }
    try {
      setAdding(true)
      const id = await store.addClient(trimmedName, trimmedPhone)
      closeAddClient()
      if (kioskMode) {
        setVisitClient({
          id,
          name: trimmedName,
          phone: trimmedPhone,
          branchId,
          createdAt: Date.now(),
          participatesInBonus: true,
        })
      }
    } catch (err) {
      setPhoneError(err instanceof Error ? err.message : "Не удалось добавить клиента")
    } finally {
      setAdding(false)
    }
  }

  function handlePhoneChange(value: string) {
    setPhone(formatPhoneInput(value))
    setPhoneError(null)
  }

  function handleQueryChange(value: string) {
    if (kioskMode) {
      setQuery(formatPhoneInput(value))
    } else {
      setQuery(value)
    }
  }

  function openAddClient(prefillPhone = "") {
    resetAddForm()
    if (prefillPhone) {
      setPhone(formatPhoneInput(prefillPhone))
    }
    setAddOpen(true)
  }

  function openGuestVisit() {
    if (guestClient) setVisitClient(guestClient)
  }

  function closeVisitModal() {
    setVisitClient(null)
    if (kioskMode) setQuery("")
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
          {kioskMode ? (
            <Text style={styles.kioskHint}>
              Введите свой номер телефона, чтобы записать услугу. Список других клиентов скрыт.
            </Text>
          ) : null}

          <View style={styles.searchWrap}>
            <Ionicons name="search" size={18} color={colors.textMuted} style={styles.searchIcon} />
            <TextInput
              style={styles.search}
              value={query}
              onChangeText={handleQueryChange}
              placeholder={kioskMode ? "8 (___) ___-__-__" : "Поиск по имени или телефону"}
              placeholderTextColor={colors.textMuted}
              keyboardType={kioskMode ? "phone-pad" : "default"}
            />
          </View>

          <Pressable style={styles.addBtn} onPress={() => openAddClient()}>
            <Ionicons name="person-add-outline" size={20} color={colors.white} />
            <Text style={styles.addBtnText}>Я новый клиент</Text>
          </Pressable>

          <Pressable style={styles.guestBtn} onPress={openGuestVisit}>
            <Ionicons name="walk-outline" size={20} color={colors.primary} />
            <Text style={styles.guestBtnText}>Гость без регистрации</Text>
          </Pressable>

          {kioskMode ? (
            <>
              {!phoneSearchReady ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.muted}>{PHONE_HINT}</Text>
                </View>
              ) : clients.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.muted}>Клиент с таким номером не найден.</Text>
                  <Pressable style={styles.secondaryBtn} onPress={() => openAddClient(qPhone)}>
                    <Text style={styles.secondaryBtnText}>Завести и записать услугу</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.kioskCard}>
                  <Text style={styles.clientName}>{clients[0].name || "Без имени"}</Text>
                  <Text style={styles.muted}>{formatPhone(clients[0].phone)}</Text>
                  <Pressable style={styles.visitBtnLarge} onPress={() => setVisitClient(clients[0])}>
                    <Ionicons name="add" size={18} color={colors.white} />
                    <Text style={styles.visitBtnText}>Записать услугу</Text>
                  </Pressable>
                </View>
              )}
            </>
          ) : clients.length === 0 ? (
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
                    <Text style={styles.muted}>{formatClientPhone(c)}</Text>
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
                    {canDelete && !isServiceClient(c) ? (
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
        onClose={closeAddClient}
        footer={
          <ModalFooterButtons
            onCancel={closeAddClient}
            onConfirm={handleAdd}
            confirmLabel="Добавить"
            confirmDisabled={!addPhoneValid || adding}
            loading={adding}
          />
        }
      >
        <ModalField label="Телефон *">
          <ModalInput
            value={phone}
            onChangeText={handlePhoneChange}
            placeholder="8 (___) ___-__-__"
            keyboardType="phone-pad"
          />
          {phoneError ? <Text style={styles.phoneError}>{phoneError}</Text> : null}
          {!phoneError && phone.length > 0 && !addPhoneValid ? (
            <Text style={styles.phoneHint}>{PHONE_HINT}</Text>
          ) : null}
        </ModalField>
        <ModalField label="Имя (необязательно)">
          <ModalInput value={name} onChangeText={setName} placeholder="Например: Сергей" />
        </ModalField>
      </AppModal>

      <VisitModal
        visible={visitClient !== null}
        client={visitClient}
        kioskMode={kioskMode}
        onClose={closeVisitModal}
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
  kioskHint: {
    fontSize: 13,
    color: colors.textMuted,
    backgroundColor: colors.secondary,
    borderRadius: 12,
    padding: 12,
  },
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
  guestBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  guestBtnText: { color: colors.primary, fontWeight: "700", fontSize: 16 },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 24,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  kioskCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  secondaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  secondaryBtnText: { color: colors.white, fontWeight: "600" },
  visitBtnLarge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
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
  clientName: { fontWeight: "700", color: colors.text, fontSize: 16 },
  muted: { color: colors.textMuted, fontSize: 12, textAlign: "center" },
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
  visitBtnText: { color: colors.white, fontSize: 14, fontWeight: "600" },
  historyText: { color: colors.primary, fontSize: 11, fontWeight: "600" },
  deleteText: { color: colors.textMuted, fontSize: 11 },
  phoneError: { color: colors.destructive, fontSize: 12, marginTop: 6 },
  phoneHint: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
})
