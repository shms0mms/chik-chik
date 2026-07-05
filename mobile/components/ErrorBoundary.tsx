import { Component, type ErrorInfo, type ReactNode } from "react"
import { ScrollView, StyleSheet, Text, View } from "react-native"
import { colors } from "@/lib/theme"

type Props = { children: ReactNode }
type State = { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App crash:", error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.screen}>
          <Text style={styles.title}>Ошибка приложения</Text>
          <ScrollView style={styles.scroll}>
            <Text style={styles.message}>{this.state.error.message}</Text>
          </ScrollView>
        </View>
      )
    }
    return this.props.children
  }
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 24,
    paddingTop: 48,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: "700", color: colors.destructive },
  scroll: { flex: 1 },
  message: { fontSize: 14, color: colors.text, lineHeight: 20 },
})
