import { useState } from "react"
import { Modal, StyleSheet, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { PinPad } from "./PinPad"
import { useAuth } from "@/lib/auth"
import { colors } from "@/lib/theme"

export function AppLockOverlay() {
  const { locked, user, unlock } = useAuth()
  const [error, setError] = useState("")

  if (!user || !locked) return null

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen">
      <View style={styles.screen}>
        <View style={styles.logo}>
          <Ionicons name="cut" size={36} color={colors.white} />
        </View>
        <PinPad
          title="Введите PIN"
          subtitle="Для доступа к приложению"
          length={5}
          error={error}
          onClearError={() => setError("")}
          onComplete={(pin) => {
            if (!unlock(pin)) setError("Неверный PIN")
          }}
        />
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
})
