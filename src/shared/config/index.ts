export type Preferences = {
  keepAwake: boolean
  onKeepAwake: (enabled: boolean) => void
  offlineReady: boolean
  installed: boolean
  install?: () => Promise<void>
  update?: () => Promise<void>
}
export const appVersion = __BRIO_VERSION__
