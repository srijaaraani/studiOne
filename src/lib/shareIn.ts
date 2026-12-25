// The bridge to the Android side: it hands over links that were shared
// to studiOne from other apps. The Android half is ShareInPlugin.java.
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'

export type SharedData = { text?: string; subject?: string }

interface ShareInPlugin {
  getShared(): Promise<SharedData>
  finish(): Promise<void>
  addListener(event: 'shared', cb: (data: SharedData) => void): Promise<PluginListenerHandle>
}

export const ShareIn = registerPlugin<ShareInPlugin>('ShareIn')
