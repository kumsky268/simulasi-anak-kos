import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.simulasianakkos.app',
  appName: 'Simulasi Anak Kos',
  webDir: 'dist',
  android: {
    backgroundColor: '#231914',
    allowMixedContent: true,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
