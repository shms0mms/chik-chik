import { useState } from "react"
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { colors } from "@/lib/theme"

export function BranchMenu({
  visible,
  onClose,
  onSwitchBranch,
  onLogout,
  onRefresh,
  showSwitchBranch = true,
}: {
  visible: boolean
  onClose: () => void
  onSwitchBranch: () => void
  onLogout: () => void
  onRefresh?: () => Promise<void>
  showSwitchBranch?: boolean
}) {
  const [refreshing, setRefreshing] = useState(false)

  async function handleRefresh() {
    if (!onRefresh || refreshing) return
    setRefreshing(true)
    try {
      await onRefresh()
      onClose()
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.menuHeader}>
            <Text style={styles.menuTitle}>Меню</Text>
            <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Закрыть">
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </View>
          {onRefresh ? (
            <Pressable
              style={[styles.menuItem, refreshing && styles.menuItemDisabled]}
              onPress={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Ionicons name="refresh-outline" size={18} color={colors.text} />
              )}
              <Text style={styles.menuText}>{refreshing ? "Обновление…" : "Обновить данные"}</Text>
            </Pressable>
          ) : null}
          {showSwitchBranch ? (
            <Pressable style={styles.menuItem} onPress={onSwitchBranch}>
              <Ionicons name="location-outline" size={18} color={colors.text} />
              <Text style={styles.menuText}>Сменить филиал</Text>
            </Pressable>
          ) : null}
          <Pressable style={[styles.menuItem, styles.menuDanger]} onPress={onLogout}>
            <Ionicons name="log-out-outline" size={18} color={colors.destructive} />
            <Text style={[styles.menuText, { color: colors.destructive }]}>Выйти</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.3)" },
  sheet: {
    position: "absolute",
    top: 56,
    right: 16,
    width: 240,
    backgroundColor: colors.card,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
  },
  menuTitle: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuItemDisabled: { opacity: 0.6 },
  menuDanger: { borderBottomWidth: 0 },
  menuText: { fontSize: 14, fontWeight: "500", color: colors.text },
})
