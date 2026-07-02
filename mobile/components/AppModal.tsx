import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ViewStyle } from "react-native"
import { colors } from "@/lib/theme"

type AppModalProps = {
  visible: boolean
  title: string
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  wide?: boolean
}

export function AppModal({ visible, title, onClose, children, footer, wide }: AppModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, wide && styles.sheetWide]}
          onPress={(e) => e.stopPropagation()}
        >
          <Text style={styles.title}>{title}</Text>
          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Pressable>
      </Pressable>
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
  return (
    <AppModal
      visible={visible}
      title={title}
      onClose={onCancel}
      footer={
        <View style={styles.footerRow}>
          <Pressable style={[styles.btn, styles.btnOutline]} onPress={onCancel}>
            <Text style={styles.btnOutlineText}>{cancelLabel}</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, destructive ? styles.btnDanger : styles.btnPrimary]}
            onPress={onConfirm}
          >
            <Text style={styles.btnPrimaryText}>{confirmLabel}</Text>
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
}: {
  onCancel: () => void
  onConfirm: () => void
  confirmLabel?: string
  cancelLabel?: string
  confirmDisabled?: boolean
}) {
  return (
    <View style={styles.footerRow}>
      <Pressable style={[styles.btn, styles.btnOutline]} onPress={onCancel}>
        <Text style={styles.btnOutlineText}>{cancelLabel}</Text>
      </Pressable>
      <Pressable
        style={[styles.btn, styles.btnPrimary, confirmDisabled && styles.btnDisabled]}
        onPress={onConfirm}
        disabled={confirmDisabled}
      >
        <Text style={styles.btnPrimaryText}>{confirmLabel}</Text>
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
  sheet: {
    width: "100%",
    maxWidth: 420,
    maxHeight: "85%",
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
  },
  sheetWide: {
    maxWidth: 520,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
  },
  body: {
    maxHeight: 360,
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
