import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.novaesweb.contasemdia',
  appName: 'Contas em Dia',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#f6f7fb',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_contas',
      iconColor: '#6332ec',
    },
  },
};

export default config;
