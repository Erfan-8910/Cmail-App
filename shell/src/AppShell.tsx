import { useCallback, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import {
  InboxIcon, Mail01Icon, SentIcon, StarIcon, StickyNote01Icon, Folder01Icon, Attachment01Icon, Key01Icon, AtIcon, Settings02Icon,
  Globe02Icon, InformationCircleIcon, BookOpen01Icon, ComputerIcon, Logout01Icon, LockIcon, PlusSignIcon, Tick02Icon, PencilEdit02Icon, Clock01Icon,
} from '@hugeicons/core-free-icons'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { api, type User } from './api'
import { t } from './i18n'
import { native } from './native'
import { StoreProvider, useStore, type Draft, type Page } from './store'
import { Avatar, Confirm, Icon, Sheet, num, toast, lang, countdown, ThemeSwitch } from './ui'
import { MailPage, FOLDER_COLORS } from './mail/MailPage'
import { Reader } from './mail/Reader'
import { Composer } from './mail/Composer'
import { PlayerHost } from './mail/Player'
import { usePrefs } from './prefs'
import { LockScreen, autolockMin } from './mail/LockScreen'
import { FolderManager } from './mail/FolderManager'
import { AccountPanel, CreateAddress, AddrMenu } from './mail/AccountPanel'
import { ShareIsland, FrozenRoom } from './mail/Guest'
import { VaultPage } from './pages/Vault'
import { AddressesPage } from './pages/Addresses'
import { DomainsPage } from './pages/Domains'
import { SettingsPage } from './pages/Settings'
import { AboutPage } from './pages/About'
import { HelpPage } from './pages/Help'
import logo from './img/logo-sm.png'

export function Main({ user, status, onSignedOut, frozen }: { user: User; status: any; onSignedOut: () => void; frozen?: boolean }) {
  const [page, setPage] = useState<Page>('mail')
  const [sub, setSub] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [drawer, setDrawer] = useState(false)
  const [switcher, setSwitcher] = useState(false)
  const seen = useRef<Set<Page>>(new Set(['mail']))
  const go = useCallback((p: Page, s = '') => { seen.current.add(p); setPage(p); setSub(s); setOpen(null); setDrawer(false); native.haptic('tick') }, [])
  const nav = { page, sub, go, openMail: (id: string) => setOpen(id), compose: (d?: Draft) => setDraft(d ?? {}), openDrawer: () => setDrawer(true), openSwitcher: () => setSwitcher(true) }
  useEffect(() => { document.body.dataset.work = '1'; return () => { delete document.body.dataset.work } }, [])
  return (
    <StoreProvider user={user} status={status} onSignedOut={onSignedOut} nav={nav}>
      <Shell frozen0={!!frozen} page={page} sub={sub} setSub={setSub} seen={seen.current} open={open} setOpen={setOpen} draft={draft} setDraft={setDraft}
        drawer={drawer} setDrawer={setDrawer} switcher={switcher} setSwitcher={setSwitcher} />
    </StoreProvider>
  )
}

function Shell({ frozen0, page, sub, setSub, seen, open, setOpen, draft, setDraft, drawer, setDrawer, switcher, setSwitcher }: {
  frozen0: boolean; page: Page; sub: string; setSub: (s: string) => void; seen: Set<Page>; open: string | null; setOpen: (v: string | null) => void
  draft: Draft | null; setDraft: (d: Draft | null) => void; drawer: boolean; setDrawer: (v: boolean) => void; switcher: boolean; setSwitcher: (v: boolean) => void
}) {
  const S = useStore()
  const [logout, setLogout] = useState(false)
  const [fm, setFm] = useState(false)
  const [create, setCreate] = useState(false)
  const [acct, setAcct] = useState(false)
  const [locked, setLocked] = useState(false)
  if ((import.meta as any).env?.DEV) (window as any).__S = { ...S, setSub, setDrawer, setSwitcher, setOpen, setDraft }
  const Sref = useRef(S); Sref.current = S
  ;(window as any).__cmailGuest = S.isShare
  const [frozen, setFrozen] = useState(frozen0 && S.isShare)
  const [addrMenu, setAddrMenu] = useState<string | null>(null)
  const [acctId, setAcctId] = useState<string | undefined>(undefined)
  // a guest's share can be suspended by the admin at any second: the worker says so and the winter room rises
  useEffect(() => {
    const fz = () => { if (S.isShare) setFrozen(true) }
    window.addEventListener('cmail:share-frozen', fz)
    return () => window.removeEventListener('cmail:share-frozen', fz)
  }, [S.isShare])
  const guestOut = useCallback((ended?: boolean) => { if (ended) toast(t('shareEnded')); S.signOut() }, [S.signOut])
  // Android 13+: notifications need the user's yes — asked once, the first time the inbox opens
  useEffect(() => {
    const st = native.state()
    if (st.notify && !st.notifGranted && !localStorage.getItem('cmail_asked_notif')) {
      localStorage.setItem('cmail_asked_notif', '1')
      setTimeout(() => native.askNotify(), 1800)
    }
  }, [])
  const lockMode = useRef<'totp' | 'password'>('password')
  const lockedRef = useRef(false); lockedRef.current = locked
  // once: ask Android to let the closed app keep checking mail (the system shows its own yes/no)
  useEffect(() => { const s = native.state(); if (s.batteryOk === false && s.notify && !localStorage.getItem('cmail_bat_asked')) { const tm = setTimeout(() => { localStorage.setItem('cmail_bat_asked', '1'); native.askBattery() }, 6000); return () => clearTimeout(tm) } }, [])
  // the app locks itself after the time you chose in the background, and whenever the panel says the session is locked
  useEffect(() => {
    let hiddenAt = Number(localStorage.getItem('cmail_bg_at') || 0)
    const lockNow = () => { api.post('/api/auth/lock').catch(() => {}); setLocked(true) }
    const away = () => { if (!hiddenAt) { hiddenAt = Date.now(); localStorage.setItem('cmail_bg_at', String(hiddenAt)) } }
    const back = () => {
      const m = autolockMin()
      if (hiddenAt && m >= 0 && Date.now() - hiddenAt >= m * 60000) lockNow()
      hiddenAt = 0; localStorage.removeItem('cmail_bg_at')
    }
    back() // a cold start after a long absence locks too
    const vis = () => (document.hidden ? away() : back())
    document.addEventListener('visibilitychange', vis)
    // the WebView stays "visible" while the app sits in the background, so the phone itself says when we leave and return
    window.addEventListener('cmail:pause', away)
    window.addEventListener('cmail:resume', back)
    const ask = () => lockNow()
    window.addEventListener('cmail:lock', ask)
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('cmail:lock', ask); window.removeEventListener('cmail:pause', away); window.removeEventListener('cmail:resume', back) }
  }, [])

  // a new letter while the app is open is told at once, and the phone is told too
  useEffect(() => {
    let last = 0
    const tick = async () => {
      try {
        const me = await api.get('/api/auth/me')
        if (me.user?.role === 'share') {
          const cu = Sref.current.user
          if (me.user.share && JSON.stringify(me.user.share) !== JSON.stringify(cu.share)) Sref.current.setUser({ ...cu, ...me.user })
          if (me.suspended === true) setFrozen(true)
        }
        if (me.lock_mode) lockMode.current = me.lock_mode === 'totp' && (me.user?.totp_enabled || S.user.totp_enabled) ? 'totp' : me.lock_mode === 'totp' ? 'password' : me.lock_mode
        if (me.session_locked) setLocked(true)
        const m = me.last_email
        if (m?.received_at) {
          if (last && m.received_at > last) {
            const who = m.from_name || m.from_addr
            // the phone decides: in front it stays quiet (the toast says it), behind another app it rings
            native.notifyMail({ ...m, address: m.address || '' })
            if (!lockedRef.current) toast(who, { description: m.subject || '(no subject)', action: { label: t('openMail'), onAction: () => setOpen(m.id) } } as any)
            native.haptic('ok'); Sref.current.bump(); Sref.current.reloadAddresses()
          }
          last = Math.max(last, m.received_at); native.setLastSeen(last)
        }
      } catch { /* quiet */ }
    }
    tick(); const iv = setInterval(tick, 10000)
    const vis = () => { if (!document.hidden) tick() }
    document.addEventListener('visibilitychange', vis)
    const res = () => tick(); window.addEventListener('cmail:resume', res)
    return () => { clearInterval(iv); window.removeEventListener('cmail:resume', res); document.removeEventListener('visibilitychange', vis) }
  }, [])

  // a tapped notification opens its letter
  useEffect(() => {
    const h = native.state().hash || location.hash
    const m = /#\/mail\/m\/([^/?]+)/.exec(h || ''); if (m) setOpen(m[1]); else if (/#\/mail\/compose/.test(h || '')) setDraft({}); else if (/#\/vault/.test(h || '')) setTimeout(() => S.go('vault'), 50)
    const prev = window.__onNative
    window.__onNative = (event, data) => {
      if (event === 'open' && data) { const mm = /#\/mail\/m\/([^/?]+)/.exec(data); if (mm) setOpen(mm[1]); else if (/#\/mail\/compose/.test(data)) setDraft({}); else if (/#\/vault/.test(data)) S.go('vault'); else if (/#\/mail/.test(data)) S.go('mail'); return }
      if (event === 'resume') { window.dispatchEvent(new CustomEvent('cmail:resume')); return }
      prev?.(event, data)
    }
    const dr = () => setDrawer(true)
    const lo = () => setLogout(true)
    window.addEventListener('cmail:drawer', dr); window.addEventListener('cmail:ask-logout', lo)
    return () => { window.__onNative = prev; window.removeEventListener('cmail:drawer', dr); window.removeEventListener('cmail:ask-logout', lo) }
  }, [])

  // the back gesture walks back: sheet → composer → letter → drawer → sub page → mail → leave
  const st = useRef({ open, draft, page, drawer, sub, switcher }); st.current = { open, draft, page, drawer, sub, switcher }
  useEffect(() => {
    const onBack = () => {
      const s = st.current
      if (document.querySelector('[data-sheet-open]')) { window.dispatchEvent(new CustomEvent('cmail:close-sheet')); return }
      if (s.switcher) return setSwitcher(false)
      if (s.draft) return setDraft(null)
      if (s.open) return setOpen(null)
      if (s.drawer) return setDrawer(false)
      if (s.sub) return setSub('')
      if (s.page !== 'mail') return S.go('mail')
      if (S.box !== 'inbox') return S.setBox('inbox')
      native.exit()
    }
    window.addEventListener('cmail:back-main', onBack)
    return () => window.removeEventListener('cmail:back-main', onBack)
  }, [S.box])

  const tabs = S.isShare
    ? [['mail', InboxIcon, t('navMail')], ['vault', Key01Icon, lang() === 'fa' ? 'کدها' : 'Codes'], ['help', BookOpen01Icon, t('navHelp')], ['about', InformationCircleIcon, t('navAbout')]] as const
    : [['mail', InboxIcon, t('navMail')], ['addresses', AtIcon, t('navAddresses')], ['vault', Key01Icon, lang() === 'fa' ? 'کدها' : 'Codes'], ['settings', Settings02Icon, t('navSettings')]] as const
  const tabVal = tabs.some((x) => x[0] === page) ? page : 'mail'
  const P = usePrefs()
  const unread = S.addresses.reduce((n, a) => n + (a.unread || 0), 0)
  const overlay = !!open || !!draft

  // pages stay mounted once visited: switching back keeps their scroll and data, nothing reloads or jumps
  const pages: [Page, any][] = [
    ['mail', <MailPage active={page === 'mail' && !overlay} />], ['vault', <VaultPage />], ['addresses', <AddressesPage />], ['domains', <DomainsPage />],
    ['settings', <SettingsPage sub={sub} setSub={setSub} />], ['about', <AboutPage />], ['help', <HelpPage />],
  ]
  const stage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = stage.current?.querySelector(`[data-page="${page}"]`)
    if (el) gsap.fromTo(el, { opacity: 0.4, y: 8 }, { opacity: 1, y: 0, duration: 0.2, ease: 'power2.out', clearProps: 'transform,opacity' })
  }, [page])

  return (
    <div className="work fixed inset-0 bg-[var(--bg)] text-[var(--on)]">
      <div ref={stage} className="absolute inset-0" aria-hidden={overlay}>
        {pages.map(([k, el]) => (seen.has(k) || k === page) && (
          <section key={k} data-page={k} className="absolute inset-0" style={k === page ? undefined : { visibility: 'hidden', pointerEvents: 'none', contentVisibility: 'hidden' } as any}>{el}</section>
        ))}
      </div>

      {/* the bottom bar: Liquid Glass tabs on a quiet surface */}
      {!overlay && (
        <nav className="g-nav safe-bottom fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pt-2 pb-2">
          <div className="relative">
            <GlassTabs aria-label="nav" size="lg" value={tabVal} highlightClassName="bg-[var(--accent-soft)]"
              onValueChange={(v) => S.go(v as Page)}
              options={tabs.map(([k, ic, l]) => ({ value: k, label: <span className="flex items-center gap-1.5 px-1"><Icon i={ic} className="size-[20px]" /><span className={tabVal === k ? 'text-[13px] font-bold' : 'hidden'}>{l}</span></span>, 'aria-label': l }))} />
            {unread > 0 && P.unreadBadge && <span className="pointer-events-none absolute -top-1 rounded-full bg-[var(--danger)] px-1.5 text-[10px] leading-[17px] font-bold text-white" style={{ insetInlineStart: 34 }}>{num(unread > 99 ? '99+' : unread)}</span>}
          </div>
        </nav>
      )}

      {open && <Reader id={open} ids={(window as any).__cmailIds ?? []} close={() => setOpen(null)} open={setOpen} />}
      {draft && <Composer draft={draft} close={() => setDraft(null)} />}
      <PlayerHost />

      <Drawer open={drawer} onClose={() => setDrawer(false)} page={page} onFolders={() => { setDrawer(false); setFm(true) }} onCompose={() => { setDrawer(false); if (!S.sendReady) toast(t('sendLockedToast')); else setDraft({}) }} />

      {/* the account switcher, Gmail's avatar menu */}
      <Sheet open={switcher} onClose={() => setSwitcher(false)}>
        <div className="flex items-center gap-3">
          <Avatar name={S.user.display_name || S.user.username} size={44} />
          <div className="min-w-0 flex-1"><b className="block truncate">{S.user.display_name || S.user.username}</b><span className="text-[12px] text-[var(--muted)]">{S.isAdmin ? t('roleAdmin') : S.isShare ? t('guestRole') : t('roleMember')}</span></div>
          {S.current && <button className="g-chip" onClick={() => setAddrMenu(S.cur)}>{t('acctProfile')}</button>}
        </div>
        <div className="text-[12px] font-bold text-[var(--muted)]">{t('yourAccounts')}</div>
        <div className="-mx-2 flex max-h-[45vh] flex-col overflow-y-auto">
          {!S.addresses.length && <p className="px-2 text-[13px] text-[var(--muted)]">{t('noAccountsYet')}</p>}
          {S.addresses.map((a) => (
            <div key={a.id} className={`sw-row g-item flex items-center gap-1 rounded-[16px] ${a.id === S.cur ? 'is-cur' : ''}`}>
              <button onClick={() => { native.haptic('tick'); setAddrMenu(a.id) }} className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5 text-start">
                <span className="relative"><Avatar name={a.label || a.address} colorBy={a.address} size={38} ring={a.id === S.cur} />{a.unread > 0 && a.id !== S.cur && <span className="acct-dot">{num(a.unread > 99 ? '99+' : a.unread)}</span>}</span>
                <div className="min-w-0 flex-1"><div className={`truncate text-[14.5px] ${a.unread ? 'font-bold' : ''}`} dir="ltr">{a.address}</div><div className="flex gap-2 text-[11.5px] text-[var(--muted)]"><span>{num(a.total)} {t('acctMails')}</span>{S.codes[a.id] ? <span>· {num(S.codes[a.id])} {t('acctCodes')}</span> : null}{a.kind === 'temp' && a.expires_at && <span className="text-[var(--warn)]">· {countdown(a.expires_at - Date.now())}</span>}</div></div>
                {a.unread > 0 && <span className="rounded-full bg-[var(--accent)] px-2 text-[11px] leading-5 font-bold text-[var(--accent-on)]">{num(a.unread > 99 ? '99+' : a.unread)}</span>}
              </button>
              <button aria-label={t('openInbox')} title={t('openInbox')} className="g-icon !size-10" onClick={() => { S.setCur(a.id); setSwitcher(false); S.go('mail') }}>
                {a.id === S.cur ? <Icon i={Tick02Icon} className="size-5 text-[var(--accent)]" /> : <span className="size-[18px] rounded-full border-2 border-[var(--line-strong)]" />}
              </button>
            </div>
          ))}
        </div>
        {!S.isShare && <button className="g-item flex items-center gap-3 rounded-[14px] px-2 py-3 text-start text-[14.5px]" onClick={() => { setSwitcher(false); setCreate(true) }}><span className="flex size-9 items-center justify-center rounded-full bg-[var(--surface-2)]"><Icon i={PlusSignIcon} className="size-5" /></span>{t('acctNew')}</button>}
        <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-3">
          {!S.isShare && <button className="g-chip" onClick={() => { setSwitcher(false); S.go('addresses') }}>{t('navAddresses')}</button>}
          {S.isAdmin && <button className="g-chip" onClick={() => { setSwitcher(false); S.go('domains') }}>{t('navDomains')}</button>}
          {!S.isShare && <button className="g-chip" onClick={() => { setSwitcher(false); S.go('settings') }}>{t('navSettings')}</button>}
          <button className="g-chip !text-[var(--danger)]" onClick={() => { setSwitcher(false); setLogout(true) }}>{t('logout')}</button>
        </div>
      </Sheet>

      <FolderManager open={fm} onClose={() => { setFm(false); S.reloadFolders() }} folders={S.folders} reload={S.reloadFolders} onDeleted={(id) => { if (S.box === 'f:' + id) S.setBox('inbox') }} />
      <CreateAddress open={create} onClose={() => setCreate(false)} />
      <AccountPanel open={acct} id={acctId} onClose={() => { setAcct(false); setAcctId(undefined) }} />
      <AddrMenu id={addrMenu} onClose={() => setAddrMenu(null)} onProfile={(id) => { setAcctId(id); setAcct(true) }} />
      {S.isShare && S.user.share && !frozen && !overlay && <ShareIsland share={S.user.share} onLogout={() => guestOut()} onExpired={() => guestOut(true)} />}
      {S.isShare && frozen && <FrozenRoom share={S.user.share ?? null} onResumed={() => { setFrozen(false); S.bump(); S.reloadAddresses() }} onLogout={() => guestOut()} />}
      {locked && <LockScreen mode={lockMode.current} onUnlocked={() => setLocked(false)} onSignOut={() => { setLocked(false); S.signOut() }} />}
      <Confirm open={logout} title={t('logout') + '؟'} yes={t('logout')} onNo={() => setLogout(false)} onYes={() => { setLogout(false); S.signOut() }} />
    </div>
  )
}

/** Gmail's navigation drawer, in Cmail's words: every box, every folder, every section of the web panel. */
function Drawer({ open, onClose, page, onFolders, onCompose }: { open: boolean; onClose: () => void; page: Page; onFolders: () => void; onCompose: () => void }) {
  const S = useStore()
  const panel = useRef<HTMLDivElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(open)
  const rtl = lang() === 'fa'
  useEffect(() => {
    if (open) {
      setShown(true)
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (!panel.current) return
        gsap.fromTo(panel.current, { xPercent: rtl ? 100 : -100 }, { xPercent: 0, duration: 0.56, ease: 'expo.out', force3D: true })
        gsap.fromTo(scrim.current, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power1.out' })
        gsap.fromTo(panel.current!.querySelectorAll('[data-di]'), { opacity: 0, x: rtl ? 22 : -22 }, { opacity: 1, x: 0, duration: 0.5, stagger: 0.022, delay: 0.1, ease: 'expo.out', clearProps: 'all' })
      }))
    } else if (shown) {
      gsap.to(panel.current, { xPercent: rtl ? 100 : -100, duration: 0.38, ease: 'power3.inOut', force3D: true })
      gsap.to(scrim.current, { opacity: 0, duration: 0.38, ease: 'power1.inOut', onComplete: () => setShown(false) })
    }
  }, [open])
  // drag the drawer shut
  const g = useRef({ x: 0, dx: 0, on: false })
  if (!shown) return null
  const a = S.current
  const counts = { unread: a?.unread ?? 0 }
  const item = (k: string, icon: any, label: string, onClick: () => void, active: boolean, count?: number, dot?: string) => (
    <button data-di key={k} onClick={() => { native.haptic('tick'); onClick() }} className={`g-drawer-item flex h-12 w-full items-center gap-4 rounded-full px-4 text-start text-[14.5px] ${active ? 'is-on' : ''}`}>
      {dot ? <span className="mx-1 size-3 rounded-full" style={{ background: dot }} /> : <Icon i={icon} className="size-[21px]" />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {!!count && <span className="text-[12.5px] font-bold">{num(count > 999 ? '999+' : count)}</span>}
    </button>
  )
  const box = (b: any, icon: any, label: string, count?: number) => item('b' + b, icon, label, () => { S.setBox(b); S.go('mail') }, page === 'mail' && S.box === b, count)
  return (
    <div className="fixed inset-0 z-[60]">
      <div ref={scrim} className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div ref={panel} className="g-drawer safe-top safe-bottom absolute inset-y-0 start-0 flex w-[84vw] max-w-[330px] flex-col"
        onTouchStart={(e) => { g.current = { x: e.touches[0].clientX, dx: 0, on: true } }}
        onTouchMove={(e) => { if (!g.current.on) return; const dx = e.touches[0].clientX - g.current.x; g.current.dx = dx; const close = rtl ? Math.max(0, dx) : Math.min(0, dx); gsap.set(panel.current, { x: close }) }}
        onTouchEnd={() => { g.current.on = false; if (Math.abs(g.current.dx) > 80 && (rtl ? g.current.dx > 0 : g.current.dx < 0)) { gsap.set(panel.current, { x: 0 }); onClose() } else gsap.to(panel.current, { x: 0, duration: 0.4, ease: 'expo.out' }) }}>
        <div className="drawer-head on-dark relative mx-3 mt-3 mb-3 overflow-hidden rounded-[22px] px-4 py-4 text-white">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="size-11 drop-shadow-[0_6px_14px_rgba(0,0,0,.35)]" />
            <div className="min-w-0 flex-1"><b className="text-[20px] tracking-tight">Cmail</b><div className="truncate text-[11.5px] opacity-80" dir="ltr">{a?.address ?? S.user.username}</div></div>
            <button aria-label="lock" className="lock-btn relative z-[1]" onClick={() => { onClose(); native.haptic('heavy'); window.dispatchEvent(new CustomEvent('cmail:lock')) }}><Icon i={LockIcon} className="size-[19px]" /></button>
            <ThemeSwitch className="relative z-[1]" />
          </div>
          <div className="mt-3 flex gap-2 text-[11px]">
            <span className="rounded-full bg-white/18 px-2.5 py-1">{num(S.addresses.length)} {lang() === 'fa' ? 'صندوق' : 'boxes'}</span>
            <span className="rounded-full bg-white/18 px-2.5 py-1">{num(S.addresses.reduce((n, x) => n + (x.unread || 0), 0))} {t('unread')}</span>
            {S.user.totp_enabled ? <span className="rounded-full bg-white/18 px-2.5 py-1">🛡 2FA</span> : null}
          </div>
        </div>
        <div className="scroll flex-1 overflow-y-auto px-2 pb-4">
          {S.can('compose') && <button data-di onClick={onCompose} className="g-fab mx-2 mb-3 flex h-12 items-center gap-3 rounded-[16px] px-5 font-bold"><Icon i={PencilEdit02Icon} className="size-5" />{t('compose')}</button>}
          {a?.kind === 'temp' && a.expires_at && <div data-di className="mx-3 mb-2 flex items-center gap-2 rounded-[12px] bg-amber-400/15 px-3 py-2 text-[12px] text-[var(--warn)]"><Icon i={Clock01Icon} className="size-4" />{t('temporary')} · {countdown(a.expires_at - Date.now())}</div>}
          {box('inbox', InboxIcon, t('allMail'), counts.unread)}
          {box('unread', Mail01Icon, t('unread'))}
          {box('starred', StarIcon, t('starred'))}
          {box('sent', SentIcon, t('railSent'))}
          {box('noted', StickyNote01Icon, t('noted'))}
          {box('att', Attachment01Icon, t('attachTitle'))}
          <div data-di className="flex items-center px-4 pt-4 pb-1 text-[12px] font-bold text-[var(--muted)]"><span className="flex-1">{t('folders')}</span><button className="text-[var(--accent)]" onClick={onFolders}>{t('folderManage')}</button></div>
          {!S.folders.length && <p data-di className="px-4 pb-2 text-[12px] text-[var(--muted)]">{t('noFolders')}</p>}
          {S.folders.map((f) => item('f' + f.id, Folder01Icon, f.name, () => { S.setBox(`f:${f.id}`); S.go('mail') }, page === 'mail' && S.box === 'f:' + f.id, f.unread || undefined, FOLDER_COLORS[f.color || 'amber']))}
          <div className="mx-4 my-3 border-t border-[var(--line)]" />
          {!S.isShare && item('addresses', AtIcon, t('navAddresses'), () => S.go('addresses'), page === 'addresses')}
          {item('vault', Key01Icon, t('navVault'), () => S.go('vault'), page === 'vault')}
          {S.isAdmin && item('domains', Globe02Icon, t('navDomains'), () => S.go('domains'), page === 'domains')}
          {!S.isShare && item('settings', Settings02Icon, t('navSettings'), () => S.go('settings'), page === 'settings')}
          {item('about', InformationCircleIcon, t('navAbout'), () => S.go('about'), page === 'about')}
          {item('help', BookOpen01Icon, t('navHelp'), () => S.go('help'), page === 'help')}
          {S.isAdmin && item('classic', ComputerIcon, lang() === 'fa' ? 'پنل کلاسیک وب' : 'Classic web panel', () => { onClose(); native.classic('') }, false)}
          {item('lock', LockIcon, lang() === 'fa' ? 'قفل فوری' : 'Lock now', () => { onClose(); native.haptic('heavy'); window.dispatchEvent(new CustomEvent('cmail:lock')) }, false)}
          {item('logout', Logout01Icon, t('logout'), () => { onClose(); window.dispatchEvent(new CustomEvent('cmail:ask-logout')) }, false)}
        </div>
      </div>
    </div>
  )
}
