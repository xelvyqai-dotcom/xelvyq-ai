import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "live.xelvyqai.app",
  appName: "XELVYQ AI",
  webDir: "www",
  server: {
    url: "https://xelvyqai.live",
    cleartext: false,
    allowNavigation: ["xelvyqai.live"],
  },
  ios: {
    contentInset: "automatic",
    backgroundColor: "#09090d",
  },
  android: {
    backgroundColor: "#09090d",
  },
};

export default config;
