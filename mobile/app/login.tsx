import { useState } from "react"
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { Redirect, router } from "expo-router"
import { useAuth } from "@/lib/auth"
import { DEFAULT_EMAIL } from "@/lib/types"
import { colors } from "@/lib/theme"

export default function LoginScreen() {
  const { ready, user, login } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  if (user) return <Redirect href="/" />

  async function handleLogin() {
    setError("")
    setLoading(true)
    const result = await login(email.trim(), password)
    setLoading(false)
    if (result.ok) router.replace("/")
    else setError(result.error ?? "Неверная почта или пароль")
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.logoWrap}>
          <View style={styles.logo}>
            <Ionicons name="cut" size={36} color={colors.white} />
          </View>
          <Text style={styles.title}>Чик Чик</Text>
          <Text style={styles.subtitle}>Вход для сотрудников</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Электронная почта</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="Введите почту"
            placeholderTextColor={colors.textMuted}
          />
          <Text style={styles.label}>Пароль</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Введите пароль"
            placeholderTextColor={colors.textMuted}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={loading || !password}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.btnText}>Войти</Text>
            )}
          </Pressable>
        </View>

        <Text style={styles.hint}>
          {/* admin@chikchik.ru / admin123 · PIN: 56131{"\n\n"}
          Если «неверный пароль» — в Supabase откройте Authentication → Providers → Email и
          отключите «Confirm email», затем войдите снова. */}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
  logoWrap: { alignItems: "center", marginBottom: 36 },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: { fontSize: 28, fontWeight: "700", color: colors.text },
  subtitle: { marginTop: 6, fontSize: 14, color: colors.textMuted },
  form: { gap: 8 },
  label: { fontSize: 13, fontWeight: "600", color: colors.textMuted, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: colors.card,
    color: colors.text,
  },
  error: { color: colors.destructive, fontSize: 14, marginTop: 4 },
  btn: {
    marginTop: 16,
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: colors.white, fontSize: 16, fontWeight: "700" },
  hint: {
    marginTop: 32,
    textAlign: "center",
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
  },
})
