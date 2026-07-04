import { StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { colors } from "@/lib/theme"

export function ConfigErrorScreen() {
  return (
    <View style={styles.screen}>
      <Ionicons name="warning-outline" size={48} color={colors.destructive} />
      <Text style={styles.title}>Ошибка конфигурации</Text>
      <Text style={styles.text}>
        В сборке нет ключей Supabase. Пересоберите APK с переменными EXPO_PUBLIC_SUPABASE_URL и
        EXPO_PUBLIC_SUPABASE_ANON_KEY в eas.json.
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: "700", color: colors.text },
  text: { fontSize: 14, color: colors.textMuted, textAlign: "center", lineHeight: 20 },
})
