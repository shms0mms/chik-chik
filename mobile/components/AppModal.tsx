import { useState } from "react"
import { Modal, Pressable, StyleSheet, Text, TextInput, View, ActivityIndicator, type ViewStyle } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { ScrollView } from "react-native-gesture-handler"
import { colors } from "@/lib/theme"

type AppModalProps = {
  visible: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  wide?: boolean
  /** false — дочерний компонент сам скроллит (FlatList и т.п.) */
  scroll?: boolean
}

export function AppModal({
  visible,
  title,
  onClose,
  children,
  footer,
  wide,
  scroll = true,
}: AppModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropPress} onPress={onClose} accessibilityRole="button" />
        <View style={[styles.sheet, wide && styles.sheetWide]}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{title}</Text>
            <Pressable
              style={styles.closeBtn}
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Закрыть"
            >
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>
          {scroll ? (
            <ScrollView
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
              showsVerticalScrollIndicator
            >
              {children}
            </ScrollView>
          ) : (
            <View style={styles.body}>{children}</View>
          )}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  )
}

type ConfirmModalProps = {
  visible: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel = "Удалить",
  cancelLabel = "Отмена",
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    if (loading) return
    setLoading(true)
    try {
      await onConfirm()
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppModal
      visible={visible}
      title={title}
      onClose={onCancel}
      footer={
        <View style={styles.footerRow}>
          <Pressable
            style={[styles.btn, styles.btnOutline, loading && styles.btnDisabled]}
            onPress={onCancel}
            disabled={loading}
          >
            <Text style={styles.btnOutlineText}>{cancelLabel}</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, destructive ? styles.btnDanger : styles.btnPrimary, loading && styles.btnDisabled]}
            onPress={handleConfirm}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} size="small" />
            ) : (
              <Text style={styles.btnPrimaryText}>{confirmLabel}</Text>
            )}
          </Pressable>
        </View>
      }
    >
      <Text style={styles.message}>{message}</Text>
    </AppModal>
  )
}

export function ModalField({
  label,
  children,
  style,
}: {
  label: string
  children: React.ReactNode
  style?: ViewStyle
}) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  )
}

export function ModalInput(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput {...props} style={[styles.input, props.style]} placeholderTextColor={colors.textMuted} />
}

export function ModalFooterButtons({
  onCancel,
  onConfirm,
  confirmLabel = "Сохранить",
  cancelLabel = "Отмена",
  confirmDisabled,
  loading = false,
}: {
  onCancel: () => void
  onConfirm: () => void
  confirmLabel?: string
  cancelLabel?: string
  confirmDisabled?: boolean
  loading?: boolean
}) {
  const disabled = confirmDisabled || loading
  return (
    <View style={styles.footerRow}>
      <Pressable
        style={[styles.btn, styles.btnOutline, loading && styles.btnDisabled]}
        onPress={onCancel}
        disabled={loading}
      >
        <Text style={styles.btnOutlineText}>{cancelLabel}</Text>
      </Pressable>
      <Pressable
        style={[styles.btn, styles.btnPrimary, disabled && styles.btnDisabled]}
        onPress={onConfirm}
        disabled={disabled}
      >
        {loading ? (
          <ActivityIndicator color={colors.white} size="small" />
        ) : (
          <Text style={styles.btnPrimaryText}>{confirmLabel}</Text>
        )}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  backdropPress: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "85%",
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    flexDirection: "column",
    zIndex: 1,
  },
  sheetWide: {
    maxWidth: 520,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
    flexShrink: 0,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.secondary,
  },
  body: {
    flexShrink: 1,
    minHeight: 0,
  },
  bodyContent: {
    paddingBottom: 4,
  },
  message: {
    fontSize: 15,
    color: colors.textMuted,
    lineHeight: 22,
  },
  footer: {
    marginTop: 16,
  },
  footerRow: {
    flexDirection: "row",
    gap: 10,
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  btnPrimary: {
    backgroundColor: colors.primary,
  },
  btnDanger: {
    backgroundColor: colors.destructive,
  },
  btnOutline: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnPrimaryText: {
    color: colors.white,
    fontWeight: "600",
    fontSize: 15,
  },
  btnOutlineText: {
    color: colors.text,
    fontWeight: "600",
    fontSize: 15,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textMuted,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
  },
})
