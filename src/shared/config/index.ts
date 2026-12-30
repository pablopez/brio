export { BRAND_NAME } from './brand'
export type Orientation = 'auto' | 'landscape' | 'portrait'

export type Preferences = {
  orientation: Orientation
  onOrientation: (orientation: Orientation) => void
  keepAwake: boolean
  onKeepAwake: (enabled: boolean) => void
  offlineReady: boolean
  installed: boolean
  install?: () => Promise<void>
  update?: () => Promise<void>
}
export const appVersion = __BRIO_VERSION__
