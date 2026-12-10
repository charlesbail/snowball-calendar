/** Served by vite/settingsPlugin.ts from src/settings/. */
declare module 'virtual:panel-settings' {
  /** src/settings/panel.json: the app's settings, keyed by Leva path. */
  export const panel: Record<string, unknown>
  /** src/settings/presets/<name>.json, by name. */
  export const presets: Record<string, Record<string, unknown>>
  /** True on the dev server (Save writes files), false in a build. */
  export const canWrite: boolean
}
