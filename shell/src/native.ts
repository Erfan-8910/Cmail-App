// The bridge to the Android side (MainActivity.AppBridge). In a desktop browser a mock answers.
export type AppState = {
  url: string
  notify: boolean
  interval: number
  instant?: boolean
  theme: 'dark' | 'light' | 'system'
  /** the phone's own night mode, from Android's uiMode (WebView's prefers-color-scheme follows the app theme instead) */
  sysDark?: boolean
  lang: '' | 'fa' | 'en' | 'zh'
  introDone: boolean
  version: string
  batteryOk?: boolean
  lowEnd?: boolean
  notifGranted: boolean
  onPanelHost: boolean
  hash?: string
}

export type Probe = {
  ok: boolean
  error?: string
  url?: string
  setup?: {
    ready: boolean
    checks?: { id: string; ok: boolean; optional?: boolean }[]
    app_name?: string
    version?: string
    sending_ready?: boolean
    tables?: boolean
    admin_created?: boolean
    domains_configured?: boolean
  }
}

declare global {
  interface Window {
    Native?: any
    __nativeCb?: (id: string, json: string) => void
    __onNative?: (event: string, data?: string) => void
  }
}

const mock: AppState = { url: '', notify: true, interval: 15, theme: 'dark', lang: '', introDone: false, version: 'dev', notifGranted: false, onPanelHost: false }
const pending = new Map<string, (v: any) => void>()
window.__nativeCb = (id, json) => {
  const f = pending.get(id)
  pending.delete(id)
  try { f?.(JSON.parse(json)) } catch { f?.({ ok: false, error: 'parse' }) }
}

const N = () => window.Native
const ask = <T,>(fn: (id: string) => void, timeout = 20000, fallback: any = { ok: false, error: 'timeout' }): Promise<T> => {
  const id = Math.random().toString(36).slice(2)
  return new Promise((resolve) => {
    pending.set(id, resolve)
    fn(id)
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); resolve(fallback) } }, timeout)
  })
}

export const native = {
  state(): AppState {
    try { return { ...mock, ...JSON.parse(N()?.getState() ?? '{}') } } catch { return mock }
  },
  set(key: keyof AppState, value: unknown) {
    ;(mock as any)[key] = value
    N()?.set(String(key), JSON.stringify(value))
  },
  probe(url: string): Promise<Probe> {
    if (!N()) return new Promise((r) => setTimeout(() => r({ ok: url.includes('.'), url, setup: { ready: false, tables: true, admin_created: false, checks: [{ id: 'database', ok: true }, { id: 'admin', ok: false }, { id: 'domain', ok: false }, { id: 'sending', ok: false, optional: true }] } }), 900))
    return ask((id) => N().probe(url, id))
  },
  askNotify(): Promise<boolean> {
    if (!N()) return Promise.resolve(true)
    return ask<any>((id) => N().askNotify(id), 60000, { granted: false }).then((v) => !!v?.granted)
  },
  /** Move the app onto the panel's own host (same origin as its API). */
  enterPanel(hash = '') { if (N()) N().enterPanel(hash); else location.hash = hash },
  /** Back to the connect screens, off the panel's host. */
  leavePanel() { N()?.leavePanel() },
  classic(path = '') { if (N()) N().classic(path); else window.open(native.state().url + '/' + path, '_blank') },
  external(url: string) { if (N()) N().external(url); else window.open(url, '_blank') },
  download(url: string, name: string) { if (N()) N().download(url, name); else window.open(url, '_blank') },
  print(html: string) { if (N()) N().print(html); else { const w = window.open(''); w?.document.write(html); w?.print() } },
  notify(title: string, body: string, hash: string) { N()?.notify(title, body, hash) },
  /** A letter that arrived while the app is open but not in front: the native, rich notification (sender, subject, actions). */
  notifyMail(m: { id: string; from_name?: string | null; from_addr?: string; subject?: string | null; received_at?: number; preview?: string | null; address?: string }) {
    const n = N(); if (!n) return
    try { if (n.notifyMail) n.notifyMail(JSON.stringify(m)); else n.notify(m.from_name || m.from_addr || 'Cmail', m.subject || '', '#/mail/m/' + m.id) } catch { /* */ }
  },
  test() { N()?.testNotify() },
  askBattery() { N()?.askBattery?.() },
  haptic(kind: 'tick' | 'ok' | 'heavy' = 'tick') { N()?.haptic(kind) },
  copy(text: string) { if (N()) N().copy(text); else navigator.clipboard?.writeText(text) },
  clearData() { N()?.clearData() },
  exit() { N()?.exit() },
  setLastSeen(ms: number) { N()?.setLastSeen(String(ms)) },
}

export function normalizeUrl(raw: string): string {
  let s = raw.trim().replace(/\s+/g, '')
  if (!s) return ''
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s
  try { return new URL(s).origin } catch { return '' }
}
