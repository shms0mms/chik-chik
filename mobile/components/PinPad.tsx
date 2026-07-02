import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { Ionicons } from "@expo/vector-icons"
import { colors } from "@/lib/theme"

type PinPadProps = {
  length?: number
  title: string
  subtitle?: string
  onComplete: (pin: string) => void
  error?: string
  onClearError?: () => void
}

export function PinPad({
  length = 5,
  title,
  subtitle,
  onComplete,
  error,
  onClearError,
}: PinPadProps) {
  const [pin, setPin] = useState("")

  function press(d: string) {
    onClearError?.()
    if (pin.length >= length) return
    const next = pin + d
    setPin(next)
    if (next.length === length) onComplete(next)
  }

  function back() {
    onClearError?.()
    setPin(pin.slice(0, -1))
  }

  function reset() {
    setPin("")
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      <View style={styles.dots}>
        {Array.from({ length }).map((_, i) => (
          <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled]} />
        ))}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : <View style={styles.errorSpacer} />}
      <View style={styles.grid}>
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <Key key={d} onPress={() => press(d)}>
            {d}
          </Key>
        ))}
        <View style={styles.keyEmpty} />
        <Key onPress={() => press("0")}>0</Key>
        <Key onPress={back} ariaLabel="Стереть">
          <Ionicons name="backspace-outline" size={26} color={colors.text} />
        </Key>
      </View>
      {pin.length > 0 ? (
        <Pressable onPress={reset} style={styles.resetBtn}>
          <Text style={styles.resetText}>Очистить</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

function Key({
  children,
  onPress,
  ariaLabel,
}: {
  children: React.ReactNode
  onPress: () => void
  ariaLabel?: string
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
      onPress={onPress}
      accessibilityLabel={ariaLabel}
    >
      {typeof children === "string" ? <Text style={styles.keyText}>{children}</Text> : children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: "center",
  },
  dots: {
    flexDirection: "row",
    gap: 14,
    marginTop: 28,
    marginBottom: 8,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  dotFilled: {
    backgroundColor: colors.primary,
  },
  error: {
    height: 24,
    color: colors.destructive,
    fontSize: 14,
    fontWeight: "500",
  },
  errorSpacer: {
    height: 24,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: 264,
    justifyContent: "center",
    gap: 12,
    marginTop: 8,
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  keyEmpty: {
    width: 72,
    height: 72,
  },
  keyPressed: {
    backgroundColor: colors.secondary,
  },
  keyText: {
    fontSize: 28,
    fontWeight: "600",
    color: colors.text,
  },
  resetBtn: {
    marginTop: 16,
    padding: 8,
  },
  resetText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "600",
  },
})
