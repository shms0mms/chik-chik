import { Redirect } from "expo-router"
import { ActivityIndicator, StyleSheet, View } from "react-native"
import { useAuth } from "@/lib/auth"
import { colors } from "@/lib/theme"

export default function Index() {
  const { ready, user, branchId } = useAuth()

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  if (!user) return <Redirect href="/login" />
  if (!branchId) return <Redirect href="/branch" />
  return <Redirect href="/(main)" />
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
})
