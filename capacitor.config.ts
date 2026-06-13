import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.clannai.jujitsu',
  appName: 'Clann',
  webDir: 'public', // Capacitor loads from server.url, so webDir is not used
  server: {
    // Production backend URL for mobile app
    url: 'https://jj.clannai.com',
    cleartext: false
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#000000',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#000080'
    },
    // Camera plugin available for future use
    // Currently only using photo library for uploads
  },
  ios: {
    contentInset: 'always',
    scheme: 'clannbjj'
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: true
  }
};

export default config;
