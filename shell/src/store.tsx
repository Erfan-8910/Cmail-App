import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, type Address, type Folder, type User } from './api'

export type Page = 'mail' | 'addresses' | 'vault' | 'about' | 'settings' | 'domains' | 'help'
export type Box = 'inbox' | 'unread' | 'sent' | 'starred' | 'noted' | 'att' | `f:${string}`
type Store = {
  user: User
  setUser: (u: User) => void
  isAdmin: boolean
  isShare: boolean
  can: (p: string, addressId?: string) => boolean
  addresses: Address[]
  reloadAddresses: () => Promise<void>
  cur: string
  setCur: (id: string) => void
  current: Address | undefined
  sendReady: boolean
  setSendReady: (v: boolean) => void
  version: string
  appName: string
  codes: Record<string, number>
  page: Page
  go: (p: Page, sub?: string) => void
  sub: string
  openMail: (id: string) => void
  compose: (d?: Draft) => void
  signOut: () => void
  tick: number
  bump: () => void
  box: Box
  setBox: (b: Box) => void
  folders: Folder[]
  reloadFolders: () => void
  openDrawer: () => void
  openSwitcher: () => void
}
export type Draft = { id?: string; to?: string; bcc?: string; cc?: string; subject?: string; body?: string; from?: string; reply?: boolean }

const Ctx = createContext<Store>(null as any)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ user: u0, status, children, onSignedOut, nav }: {
  user: User; status: any; children: ReactNode; onSignedOut: () => void
  nav: { page: Page; sub: string; go: (p: Page, sub?: string) => void; openMail: (id: string) => void; compose: (d?: Draft) => void; openDrawer: () => void; openSwitcher: () => void }
}) {
  const [user, setUser] = useState(u0)
  const [addresses, setAddresses] = useState<Address[]>([])
  const [cur, setCurS] = useState(() => localStorage.getItem('cmail_acct') || '')
  const [sendReady, setSendReady] = useState(status?.sending_ready !== false && !!status?.admin_created)
  const [codes, setCodes] = useState<Record<string, number>>({})
  const [tick, setTick] = useState(0)
  const loaded = useRef(false)
  const [box, setBoxRaw] = useState<Box>(() => { try { const P = JSON.parse(localStorage.getItem('cmail_prefs') || '{}'); if (P.startBox === 'unread') return 'unread'; if (P.startBox === 'last') return (localStorage.getItem('cmail_lastbox') as Box) || 'inbox' } catch { /* */ } return 'inbox' })
  const setBox = (b: Box) => { setBoxRaw(b); try { localStorage.setItem('cmail_lastbox', b) } catch { /* */ } }
  const [folders, setFolders] = useState<Folder[]>([])
  const isShare = user.role === 'share'
  const isAdmin = user.role === 'admin'

  const reloadAddresses = useCallback(async () => {
    try {
      const r = await api.get('/api/addresses')
      const list: Address[] = r.addresses ?? []
      setAddresses(list)
      setCurS((c) => {
        const ok = list.find((a) => a.id === c)
        const next = ok ? c : list[0]?.id || ''
        if (next) localStorage.setItem('cmail_acct', next)
        return next
      })
      loaded.current = true
    } catch { /* quiet */ }
  }, [])
  const reloadCodes = useCallback(async () => {
    try {
      const r = await api.get('/api/totp')
      const m: Record<string, number> = {}
      for (const e of r.entries ?? []) if (e.address_id) m[e.address_id] = (m[e.address_id] || 0) + 1
      setCodes(m)
    } catch { /* */ }
  }, [])
  useEffect(() => { reloadAddresses(); reloadCodes() }, [])
  const reloadFolders = useCallback(() => {
    if (!cur) { setFolders([]); return }
    api.get('/api/mail-folders?address_id=' + encodeURIComponent(cur)).then((r) => setFolders(r.folders ?? [])).catch(() => {})
  }, [cur])
  useEffect(() => { reloadFolders(); setBox('inbox') }, [cur])

  const setCur = useCallback((id: string) => { localStorage.setItem('cmail_acct', id); setCurS(id) }, [])
  // a guest's powers: the credential's own list, narrowed per mailbox when the admin set a finer hand (addr_perms)
  const can = useCallback((p: string, addressId?: string) => {
    if (!isShare) return true
    const sh = user.share ?? {}
    const aid = addressId ?? (localStorage.getItem('cmail_acct') || '')
    const fine = aid && sh.addr_perms?.[aid]
    const list: string[] = fine?.length ? fine : Array.isArray(sh.perms) ? sh.perms : String(sh.perms ?? 'read').split(',')
    return list.map((x: string) => x.trim()).includes(p)
  }, [isShare, user])
  const signOut = useCallback(async () => { try { await api.post('/api/auth/logout') } catch { /* */ } try { localStorage.removeItem('cmail_list_cache_v1'); localStorage.removeItem('cmail_locked') } catch { /* */ } onSignedOut() }, [onSignedOut])

  const value = useMemo<Store>(() => ({
    user, setUser, isAdmin, isShare, can, addresses, reloadAddresses, cur, setCur,
    current: addresses.find((a) => a.id === cur), sendReady, setSendReady,
    version: status?.version || '', appName: status?.app_name || 'Cmail', codes,
    page: nav.page, go: nav.go, sub: nav.sub, openMail: nav.openMail, compose: nav.compose, signOut,
    tick, bump: () => setTick((x) => x + 1), box, setBox, folders, reloadFolders, openDrawer: nav.openDrawer, openSwitcher: nav.openSwitcher,
  }), [user, isAdmin, isShare, can, addresses, cur, sendReady, codes, nav.page, nav.sub, tick, status, box, folders, reloadFolders])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** Debounce a value-saving function. */
export function useDebounced<A extends any[]>(fn: (...a: A) => void, ms: number) {
  const t = useRef<number>(0)
  const f = useRef(fn); f.current = fn
  useEffect(() => () => clearTimeout(t.current), [])
  return useCallback((...a: A) => { clearTimeout(t.current); t.current = window.setTimeout(() => f.current(...a), ms) }, [ms])
}
