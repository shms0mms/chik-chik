import { Modal, Pressable, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { colors } from "@/lib/theme"

export function BranchMenu({
  visible,
  onClose,
  onSwitchBranch,
  onLogout,
  onLock,
}: {
  visible: boolean
  onClose: () => void
  onSwitchBranch: () => void
  onLogout: () => void
  onLock: () => void
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <Pressable style={styles.menuItem} onPress={onSwitchBranch}>
            <Ionicons name="location-outline" size={18} color={colors.text} />
            <Text style={styles.menuText}>Сменить филиал</Text>
          </Pressable>
          <Pressable style={styles.menuItem} onPress={onLock}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.text} />
            <Text style={styles.menuText}>Заблокировать</Text>
          </Pressable>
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
    width: 220,
    backgroundColor: colors.card,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuDanger: { borderBottomWidth: 0 },
  menuText: { fontSize: 14, fontWeight: "500", color: colors.text },
})
