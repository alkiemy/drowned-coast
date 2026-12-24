import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.alkiemy.drownedcoast',
  appName: 'Drowned Coast',
  webDir: 'dist',
  backgroundColor: '#102932',
  plugins: {
    SystemBars: { hidden: true, insetsHandling: 'native' },
  },
}

export default config
