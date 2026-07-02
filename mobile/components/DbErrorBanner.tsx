import { Pressable, StyleSheet, Text, View } from "react-native"
import { useStore } from "@/lib/store"
import { colors } from "@/lib/theme"

export function DbErrorBanner() {
  const { loadError, refresh } = useStore()
  if (!loadError) return null

  const isSchema = loadError.includes("schema cache") || loadError.includes("does not exist")

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Ошибка базы данных</Text>
      <Text style={styles.text}>{loadError}</Text>
      {isSchema ? (
        <Text style={styles.hint}>
          Supabase → SQL Editor → выполните файл supabase/migrations/20260702120000_initial_schema.sql
          {"\n"}Затем в том же редакторе: NOTIFY pgrst, 'reload schema';
        </Text>
      ) : null}
      <Pressable style={styles.btn} onPress={() => refresh()}>
        <Text style={styles.btnText}>Повторить</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  box: {
    margin: 16,
    padding: 16,
    backgroundColor: "#fef2f2",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
    gap: 8,
  },
  title: { fontWeight: "700", color: colors.destructive },
  text: { fontSize: 13, color: colors.text },
  hint: { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  btn: {
    alignSelf: "flex-start",
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  btnText: { color: colors.white, fontWeight: "600" },
})
