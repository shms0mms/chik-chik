import { useCallback, useEffect, useState } from "react"
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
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
import { canManageUsers, roleLabel } from "@/lib/permissions"
import { colors } from "@/lib/theme"
import type { AppRole, AppUser } from "@/lib/types"
import { isBuiltinUser } from "@/lib/types"
import { createAppUser, deleteAppUser, listAppUsers, updateAppUser } from "@/lib/users"
import { isTablet } from "@/lib/utils"

export default function UsersScreen() {
  const { branchId, user } = useAuth()
  const { width } = useWindowDimensions()
  const tablet = isTablet(width)

  const [users, setUsers] = useState<AppUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [modal, setModal] = useState<{ mode: "add" | "edit"; item?: AppUser } | null>(null)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<AppRole>("barber")
  const [deleteTarget, setDeleteTarget] = useState<AppUser | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setError("")
    setLoading(true)
    try {
      setUsers(await listAppUsers())
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить пользователей")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (canManageUsers(user)) void load()
  }, [user, load])

  if (!branchId) return null
  if (!canManageUsers(user)) return <Redirect href="/(main)/clients" />

  function openAdd() {
    setName("")
    setEmail("")
    setPassword("")
    setRole("barber")
    setModal({ mode: "add" })
  }

  function openEdit(item: AppUser) {
    setName(item.name)
    setEmail(item.email)
    setPassword("")
    setRole(item.role)
    setModal({ mode: "edit", item })
  }

  async function saveUser() {
    if (!email.trim()) return
    if (modal?.mode === "add" && !password.trim()) return

    setSaving(true)
    setError("")
    try {
      if (modal?.mode === "edit" && modal.item) {
        await updateAppUser({
          id: modal.item.id,
          email: email.trim(),
          name: name.trim(),
          role,
          password: password.trim() || undefined,
        })
      } else {
        await createAppUser({
          email: email.trim(),
          password: password.trim(),
          name: name.trim(),
          role,
        })
      }
      setModal(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка сохранения")
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    setSaving(true)
    setError("")
    try {
      await deleteAppUser(deleteTarget.id)
      setDeleteTarget(null)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка удаления")
    } finally {
      setSaving(false)
    }
  }

  const canSave =
    email.trim().length > 0 && (modal?.mode === "edit" || password.trim().length > 0)

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader branchId={branchId} />

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.content, tablet && styles.contentTablet]}>
          <Text style={styles.pageTitle}>Пользователи</Text>
          <Text style={styles.hint}>
            Администратор управляет всем. Парикмахер — клиенты и услуги без удаления. Встроенные
            учётные записи (админ и парикмахер по умолчанию) нельзя удалить.
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable style={styles.addBtn} onPress={openAdd}>
            <Ionicons name="person-add-outline" size={20} color={colors.white} />
            <Text style={styles.addBtnText}>Новый пользователь</Text>
          </Pressable>

          <View style={styles.list}>
            {users.map((item) => (
              <View key={item.id} style={styles.card}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(item.name || item.email || "?").slice(0, 1).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.userName}>{item.name || "Без имени"}</Text>
                  <Text style={styles.muted}>{item.email}</Text>
                  <Text style={styles.roleBadge}>{roleLabel(item.role)}</Text>
                </View>
                <View style={styles.actions}>
                  <Pressable style={styles.editBtn} onPress={() => openEdit(item)}>
                    <Ionicons name="create-outline" size={16} color={colors.primary} />
                  </Pressable>
                  {item.id !== user?.id && !isBuiltinUser(item.email) ? (
                    <Pressable style={styles.deleteBtn} onPress={() => setDeleteTarget(item)}>
                      <Ionicons name="trash-outline" size={16} color={colors.destructive} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      <AppModal
        visible={modal !== null}
        title={modal?.mode === "edit" ? "Редактировать" : "Новый пользователь"}
        onClose={() => setModal(null)}
        footer={
          <ModalFooterButtons
            onCancel={() => setModal(null)}
            onConfirm={saveUser}
            confirmLabel={saving ? "..." : "Сохранить"}
            confirmDisabled={!canSave || saving}
          />
        }
      >
        <ModalField label="Имя">
          <ModalInput value={name} onChangeText={setName} placeholder="Иван" />
        </ModalField>
        <ModalField label="Email">
          <ModalInput
            value={email}
            onChangeText={setEmail}
            placeholder="user@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </ModalField>
        <ModalField label={modal?.mode === "edit" ? "Новый пароль (необязательно)" : "Пароль"}>
          <ModalInput
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
          />
        </ModalField>
        <ModalField label="Роль">
          <View style={styles.roleRow}>
            {(["admin", "barber"] as AppRole[]).map((r) => (
              <Pressable
                key={r}
                style={[styles.roleChip, role === r && styles.roleChipActive]}
                onPress={() => setRole(r)}
              >
                <Text style={[styles.roleChipText, role === r && styles.roleChipTextActive]}>
                  {roleLabel(r)}
                </Text>
              </Pressable>
            ))}
          </View>
        </ModalField>
      </AppModal>

      <ConfirmModal
        visible={deleteTarget !== null}
        title="Удалить пользователя?"
        message={
          deleteTarget
            ? `${deleteTarget.name || deleteTarget.email} больше не сможет войти в приложение.`
            : ""
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, paddingBottom: 32, gap: 12 },
  contentTablet: { paddingHorizontal: 32, maxWidth: 900, alignSelf: "center", width: "100%" },
  pageTitle: { fontSize: 22, fontWeight: "700", color: colors.text },
  hint: { fontSize: 14, color: colors.textMuted },
  errorBox: {
    backgroundColor: "#fdecea",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#f5c2c0",
  },
  errorText: { color: colors.destructive, fontSize: 13 },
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
  list: { gap: 10 },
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
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontWeight: "700", color: colors.primary },
  cardBody: { flex: 1, gap: 2 },
  userName: { fontWeight: "700", color: colors.text, fontSize: 15 },
  muted: { color: colors.textMuted, fontSize: 12 },
  roleBadge: { marginTop: 2, color: colors.primary, fontSize: 12, fontWeight: "600" },
  actions: { flexDirection: "row", gap: 8 },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#fdecea",
    alignItems: "center",
    justifyContent: "center",
  },
  roleRow: { flexDirection: "row", gap: 8 },
  roleChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.secondary,
    alignItems: "center",
  },
  roleChipActive: { backgroundColor: colors.primary },
  roleChipText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  roleChipTextActive: { color: colors.white },
})
