import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.arrowescape.ultimate',
  appName: 'Arrow Escape Ultimate',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0B1021',
    allowMixedContent: false,
  },
};

export default config;
