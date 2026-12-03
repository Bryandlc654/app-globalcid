export default ({ config }) => ({
  ...config,
  name: "app-reservas",
  slug: "app-reservas",
  scheme: "com.fflorescuba.appreservas",
  version: "1.4.0",
  jsEngine: "hermes",
  newArchEnabled: true,
  android: {
    package: "com.fflorescuba.appreservas",
  },
  experiments: {
    typedRoutes: true,
  },
  extra: {
    router: {},
    eas: {
      projectId: "a2c0005a-dade-4c32-ab41-15cd5b2ba2c9",
    },
  },
  owner: "bdlc654",
  updates: {
    enabled: true,
  },
  // CORRECCIÓN 1: Cambiado de "expo" a "plugins" para que Expo los reconozca
  plugins: [
    "expo-font",
    "expo-router",
    "expo-sharing",
    "expo-splash-screen",
    "expo-sqlite",
    "expo-status-bar",
    "expo-secure-store",
    "expo-web-browser",
    "./plugins/withHomeShortcuts",
    "./plugins/withNotifeeMaven",
    [
      "expo-build-properties",
      {
        android: {
          usesCleartextTraffic: true,
        },
      },
    ],
  ]
});
