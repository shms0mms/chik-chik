module.exports = function (api) {
  api.cache(true)
  return {
    presets: ["babel-preset-expo"],
    // Must be last. Explicit in monorepo — babel-preset-expo may not resolve worklets on EAS.
    plugins: ["react-native-worklets/plugin"],
  }
}
