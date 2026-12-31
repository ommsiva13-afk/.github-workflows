// Capacitor Android APK configuration (used when running `npx cap add android`)
const config = {
  appId: 'com.smaudio.lightsimulator',
  appName: 'SM AUDIO',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#070b14',
    allowMixedContent: false,
  },
};

export default config;
