import { StyleSheet, Text, useWindowDimensions, View } from "react-native"
import { FlatList } from "react-native-gesture-handler"
import { AppModal } from "@/components/AppModal"
import type { Client } from "@/lib/types"
import { formatDateShort, formatPhone } from "@/lib/utils"
import { colors } from "@/lib/theme"

export function ClientBreakdownModal({
  visible,
  title,
  clients,
  onClose,
}: {
  visible: boolean
  title: string
  clients: Client[]
  onClose: () => void
}) {
  const { height: windowHeight } = useWindowDimensions()
  const listHeight = Math.round(windowHeight * 0.55)
  const sorted = [...clients].sort((a, b) => b.createdAt - a.createdAt)

  const renderClient = ({ item: client }: { item: Client }) => (
    <View style={styles.row}>
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle}>{client.name || "Без имени"}</Text>
        <Text style={styles.muted}>{formatPhone(client.phone)}</Text>
        <Text style={styles.regDate}>Зарегистрирован: {formatDateShort(client.createdAt)}</Text>
      </View>
    </View>
  )

  return (
    <AppModal visible={visible} title={title} onClose={onClose} wide scroll={false}>
      <FlatList
        data={sorted}
        keyExtractor={(c) => c.id}
        renderItem={renderClient}
        style={{ height: listHeight }}
        nestedScrollEnabled
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.muted}>Нет клиентов за период</Text>}
      />
    </AppModal>
  )
}

const styles = StyleSheet.create({
  muted: { color: colors.textMuted, fontSize: 13 },
  row: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowBody: { gap: 2 },
  rowTitle: { fontWeight: "600", color: colors.text },
  regDate: { fontSize: 13, fontWeight: "600", color: colors.primary },
})
