import type { CapacitorConfig } from '@capacitor/cli'

/** TRACKICH для Android: всё хранится на телефоне, сеть не нужна */
const config: CapacitorConfig = {
  appId: 'app.timich',
  appName: 'TRACKICH',
  webDir: 'dist',
  android: {
    // фон до загрузки интерфейса — как у темы Nothing, без белой вспышки
    backgroundColor: '#000000',
  },
}

export default config
