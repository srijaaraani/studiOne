// Settings for turning the web code into an Android app.
import type { CapacitorConfig } from '@capacitor/cli'

// Where the app loads its screens from. When this is set, the installed app
// shows whatever is live on Vercel, so screen changes appear without a reinstall.
// If the phone is offline, it falls back to the screens built into the app.
// Leave it empty to use only the built-in screens.
const LIVE_URL = 'https://studio-won.vercel.app'

const config: CapacitorConfig = {
  appId: 'app.studione',
  appName: 'studiOne',
  webDir: 'dist',
  ...(LIVE_URL && {
    server: {
      url: LIVE_URL,
      errorPath: 'index.html',
    },
  }),
}

export default config
