import { Fragment, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'
import {
  InboxIcon, Mail01Icon, SentIcon, StarIcon, StickyNote01Icon, Folder01Icon, PlusSignIcon, Search01Icon, Cancel01Icon,
  Delete02Icon, Attachment01Icon, Copy01Icon, Menu01Icon, PencilEdit02Icon, Clock01Icon, LockIcon,
  MailOpen01Icon, MailReply01Icon, PrinterIcon, FolderExportIcon, UserIcon, ArchiveIcon, Tick02Icon, ArrowLeft01Icon,
  MoreVerticalIcon, CheckmarkSquare02Icon, File01Icon, Image01Icon, MusicNote01Icon,
} from '@hugeicons/core-free-icons'
import { api, type Email, type Folder } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { native } from '../native'
import { useStore, type Box } from '../store'
import { usePrefs, type Prefs, type SwipeAct } from '../prefs'
import { Avatar, SenderAvatar, Btn, Chip, Confirm, Icon, Sheet, Tag, copyText, countdown, num, toast, Field, Spinner, lang, T } from '../ui'
import { FolderManager } from './FolderManager'
import { AccountPanel, CreateAddress } from './AccountPanel'
import { printLetter } from './print'
import { DraftsSheet, useDraftCount } from './Drafts'

export const FOLDER_COLORS: Record<string, string> = { amber: '#dcb567', mint: '#93c793', sky: '#8fb8d8', rose: '#dd9a9a', violet: '#b3a1d1' }
const PAGE = 80

/** Gmail-style time: clock today, day + month this year, full date before. */
export function when(ms: number) {
  const d = new Date(ms), now = new Date()
  const loc = lang() === 'fa' ? 'fa-IR' : lang() === 'zh' ? 'zh-CN' : 'en-GB'
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' })
  if (d.getFullYear() === now.getFullYear()) return d.toLocaleDateString(loc, { day: 'numeric', month: 'short' })
  return d.toLocaleDateString(loc, { year: '2-digit', month: 'numeric', day: 'numeric' })
}
export function timeAgo(ms: number) {
  const s = (Date.now() - ms) / 1000
  if (s < 60) return T('همین حالا', 'just now')
  if (s < 3600) return num(Math.floor(s / 60)) + (T(' دقیقه پیش', ' min ago'))
  if (s < 86400) return num(Math.floor(s / 3600)) + (T(' ساعت پیش', ' h ago'))
  return num(Math.floor(s / 86400)) + (T(' روز پیش', ' d ago'))
}
export const boxName = (b: Box, folders: Folder[]) =>
  b === 'inbox' ? t('allMail') : b === 'unread' ? t('unread') : b === 'sent' ? t('railSent') : b === 'starred' ? t('starred') : b === 'noted' ? t('noted') : b === 'att' ? t('attachTitle') : folders.find((f) => 'f:' + f.id === b)?.name ?? ''

// lists are kept per mailbox + query, so coming back is instant
type Cached = { rows: Email[]; total: number; end: boolean }
/** The list survives a restart: the last rows of each mailbox are kept on the phone, shown at once, then quietly reconciled. */
const LC = 'cmail_list_cache_v1'
const cache: Map<string, Cached> = (() => { try { return new Map<string, Cached>(JSON.parse(localStorage.getItem(LC) || '[]')) } catch { return new Map<string, Cached>() } })()
let saveT = 0
const persist = () => { clearTimeout(saveT); saveT = window.setTimeout(() => { try { const keep = [...cache.entries()].filter(([k]) => k.endsWith('|')).slice(-10).map(([k, v]) => [k, { ...v, rows: v.rows.filter((x: any) => !x.__gone).slice(0, 40) }]); localStorage.setItem(LC, JSON.stringify(keep)) } catch { /* full: skip */ } }, 600) }
export const clearListCache = () => { cache.clear(); try { localStorage.removeItem(LC) } catch { /* */ } }

export function MailPage({ active }: { active: boolean }) {
  const S = useStore()
  const P = usePrefs()
  const { cur, current, can, sendReady, box, setBox, folders, reloadFolders } = S
  const [q, setQ] = useState('')
  const [searching, setSearching] = useState(false)
  const key = `${cur}|${q}`
  const [rows, setRows] = useState<Email[]>(() => cache.get(key)?.rows ?? [])
  const [total, setTotal] = useState(() => cache.get(key)?.total ?? 0)
  const [end, setEnd] = useState(() => cache.get(key)?.end ?? false)
  const [loading, setLoading] = useState(!cache.has(key))
  const [refreshing, setRefreshing] = useState(false)
  const [more, setMore] = useState(false)
  const [loadErr, setLoadErr] = useState('')
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [fm, setFm] = useState(false)
  const [acct, setAcct] = useState(false)
  const [create, setCreate] = useState(false)
  const [menu, setMenu] = useState<Email | null>(null)
  const [confirm, setConfirm] = useState<null | { text: string; run: () => void }>(null)
  const [movePick, setMovePick] = useState<string[] | null>(null)
  const [shared, setShared] = useState<Set<string>>(new Set())
  const [flash, setFlash] = useState('')
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  const [drafts, setDrafts] = useState(false)
  const draftN = useDraftCount()
  const [compact, setCompact] = useState(false)
  const seq = useRef(0)
  const listRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const firstPaint = useRef(true)
  const fromCache = useRef(cache.has(`${cur}|`))

  const load = useCallback(async (silent = false) => {
    if (!cur) { setRows([]); setLoading(false); return }
    const my = ++seq.current
    if (!silent) { setLoadErr(''); if (!cache.has(key)) setLoading(true) }
    try {
      const p = new URLSearchParams({ limit: String(PAGE), address_id: cur })
      if (q.trim()) p.set('q', q.trim())
      const r = await api.get('/api/emails?' + p)
      if (my !== seq.current) return
      const page: Email[] = r.emails ?? []
      setRows((old) => {
        // keep rows the user already scrolled past so the list never jumps
        let next = page
        const ids = new Set(page.map((x) => x.id))
        if (old.length > page.length) next = [...page, ...old.filter((x) => !ids.has(x.id) && x.received_at < (page[page.length - 1]?.received_at ?? 0))]
        // a letter the server no longer has fades out where it stood, instead of the list jumping
        const floor = page.length >= PAGE ? (page[page.length - 1]?.received_at ?? 0) : 0
        const gone = old.filter((x) => !ids.has(x.id) && !(x as any).__gone && x.received_at >= floor)
        if (gone.length && old.length) {
          const merged = [...next]
          gone.forEach((g) => { const at = old.indexOf(g); merged.splice(Math.min(at, merged.length), 0, { ...g, __gone: true } as any) })
          next = merged
          setTimeout(() => setRows((o) => o.filter((x) => !(x as any).__gone)), 480)
        }
        if (silent && old[0] && page[0] && page[0].id !== old[0].id) { setFlash(page[0].id); setTimeout(() => setFlash(''), 1800) }
        // only the letters that just arrived are new: they unfold into place, everything else stays still
        if (old.length) { const had = new Set(old.map((x) => x.id)); const top = old[0]?.received_at ?? 0; const nw = page.filter((x) => !had.has(x.id) && x.received_at >= top).map((x) => x.id); if (nw.length) { setFresh(new Set(nw)); setTimeout(() => setFresh(new Set()), 1200) } }
        cache.set(key, { rows: next.filter((x: any) => !x.__gone), total: r.total ?? next.length, end: page.length < PAGE })
        if (cache.size > 24) cache.delete(cache.keys().next().value!)
        persist()
        return same(old, next) ? old : next
      })
      setTotal(r.total ?? page.length)
      setEnd(page.length < PAGE)
    } catch (e) { if (!silent && my === seq.current) setLoadErr(err(e)) }
    if (my === seq.current) { setLoading(false); setRefreshing(false) }
  }, [cur, q, key])

  const loadOlder = async () => {
    if (more || end || q) return
    setMore(true)
    try {
      const r = await api.get(`/api/emails?limit=${PAGE}&address_id=${encodeURIComponent(cur)}&offset=${rows.length}`)
      const page: Email[] = r.emails ?? []
      setRows((old) => { const ids = new Set(old.map((x) => x.id)); const n = [...old, ...page.filter((x) => !ids.has(x.id))]; cache.set(key, { rows: n, total, end: page.length < PAGE }); return n })
      setEnd(page.length < PAGE)
    } catch { /* */ }
    setMore(false)
  }

  useEffect(() => {
    const c = cache.get(key)
    if (c) { setRows(c.rows); setTotal(c.total); setEnd(c.end); setLoading(false) } else { setRows([]); setLoading(true) }
    const tm = setTimeout(() => load(), q ? 350 : 0)
    return () => clearTimeout(tm)
  }, [key])
  useEffect(() => { setSel(new Set()); listRef.current?.scrollTo({ top: 0 }) }, [cur, box])
  useEffect(() => { if (S.tick) load(true) }, [S.tick])
  useEffect(() => { api.get('/api/share').then((r) => setShared(new Set((r.shares ?? []).filter((s: any) => s.active).flatMap((s: any) => s.address_ids ?? [])))).catch(() => {}) }, [])

  // refresh every 15 s while this screen is on top; never while a sheet is open
  useEffect(() => {
    if (!active) return
    const iv = setInterval(() => { if (!document.hidden && !document.querySelector('[data-sheet-open]')) { load(true); S.reloadAddresses() } }, 15000)
    const resume = () => load(true)
    window.addEventListener('cmail:resume', resume)
    return () => { clearInterval(iv); window.removeEventListener('cmail:resume', resume) }
  }, [load, active])

  // first rows arrive with a short stagger, once — never on every refresh
  useEffect(() => {
    if (!firstPaint.current || loading || !rows.length || !listRef.current) return
    firstPaint.current = false
    if (fromCache.current) return // rows from the phone's cache are already in place: nothing jumps in
    const els = listRef.current.querySelectorAll('[data-row]')
    gsap.fromTo(Array.from(els).slice(0, 12), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.32, stagger: 0.025, ease: 'power2.out', clearProps: 'all' })
  }, [loading, rows.length])

  const visible = useMemo(() => {
    if (box === 'inbox') return rows
    if (box === 'unread') return rows.filter((e) => isUnread(e))
    if (box === 'sent') return rows.filter((e) => e.direction === 'out')
    if (box === 'starred') return rows.filter((e) => e.starred)
    if (box === 'noted') return rows.filter((e) => e.has_note)
    if (box === 'att') return rows.filter((e) => e.has_att)
    const fid = box.slice(2)
    return rows.filter((e) => e.folder_id === fid)
  }, [rows, box])
  useEffect(() => { (window as any).__cmailIds = visible.map((e) => e.id) }, [visible])

  const bulkable = can('star') || can('archive') || can('delete')
  const selecting = sel.size > 0
  const toggleSel = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const isShared = current ? shared.has(current.id) : false

  const patchRow = (id: string, p: Partial<Email>) => setRows((l) => { const n = l.map((x) => (x.id === id ? { ...x, ...p } : x)); cache.set(key, { rows: n, total, end }); return n })
  useEffect(() => {
    const on = (ev: Event) => {
      const { id, patch } = (ev as CustomEvent).detail || {}
      if (!id) return
      for (const [k, c] of cache) if (c.rows.some((x) => x.id === id)) cache.set(k, { ...c, rows: c.rows.map((x) => (x.id === id ? { ...x, ...patch } : x)) })
      setRows((l) => (l.some((x) => x.id === id) ? l.map((x) => (x.id === id ? { ...x, ...patch } : x)) : l))
    }
    window.addEventListener('cmail:row', on)
    return () => window.removeEventListener('cmail:row', on)
  }, [])
  // nothing is shown as done until the panel says it is done: the row waits (dimmed, busy) for the server's answer
  const pend = (ids: string[], on: boolean) => setRows((l) => l.map((x) => (ids.includes(x.id) ? { ...x, __pending: on } as any : x)))
  const star = (e: Email) => {
    const on = !e.starred; native.haptic('tick'); pend([e.id], true)
    api.patch('/api/emails/' + e.id, { starred: on }).then(() => patchRow(e.id, { starred: on ? 1 : 0, __pending: false } as any)).catch((x) => { pend([e.id], false); toast(err(x)) })
  }
  const markRead = (e: Email, v: boolean) => {
    native.haptic('tick'); pend([e.id], true)
    api.patch('/api/emails/' + e.id, { is_read: v }).then(() => { pend([e.id], false); patchMailRow(e.id, { is_read: v ? 1 : 0 }); S.reloadAddresses() }).catch((x) => { pend([e.id], false); toast(err(x)) })
  }

  // delete only after the panel confirms it: the rows wait, then fold away, then the toast
  const removeRows = async (ids: string[], run: () => Promise<any>) => {
    setSel(new Set()); pend(ids, true)
    try {
      await run()
      navigator.vibrate?.([10, 40, 10])
      setRows((l) => l.map((x) => (ids.includes(x.id) ? { ...x, __pending: false, __gone: true } as any : x)))
      setTimeout(() => setRows((l) => { const n = l.filter((x) => !ids.includes(x.id)); cache.set(key, { rows: n, total: Math.max(0, total - ids.length), end }); return n }), 520)
      toast(ids.length > 1 ? `${num(ids.length)} · ${t('deletedN')}` : t('deletedN'))
      S.reloadAddresses()
    } catch (e) { pend(ids, false); toast(err(e)) }
  }
  const askDelete = (ids: string[], one?: Email) => {
    const text = (one ? t('confirm') : t('deleteSelConfirm')) + (isShared ? '\n' + t('delSharedWarn') : '')
    setConfirm({ text, run: () => removeRows(ids, () => (one ? api.del('/api/emails/' + one.id) : api.post('/api/emails/bulk', { ids, action: 'delete' }))) })
  }
  const swipeDelete = (e: Email) => { if (isShared) askDelete([e.id], e); else removeRows([e.id], () => api.del('/api/emails/' + e.id)) }
  const moveTo = async (ids: string[], fid: string | null) => {
    try {
      setSel(new Set()); pend(ids, true)
      if (ids.length === 1) await api.patch('/api/emails/' + ids[0], { folder_id: fid })
      else await api.post('/api/emails/bulk', { ids, action: 'move', folder_id: fid })
      ids.forEach((id) => patchRow(id, { folder_id: fid, __pending: false } as any))
      toast(t('saved')); reloadFolders()
    } catch (e) { pend(ids, false); toast(err(e)) }
  }
  const archive = async (e: Email) => {
    try {
      let f = folders.find((x) => x.name === t('archiveFolder'))
      if (!f) { const r = await api.post('/api/mail-folders', { address_id: cur, name: t('archiveFolder') }); f = r.folder; reloadFolders() }
      pend([e.id], true)
      await api.patch('/api/emails/' + e.id, { folder_id: f!.id }); patchRow(e.id, { folder_id: f!.id, __pending: false } as any); toast(t('archivedToast'))
    } catch (x) { pend([e.id], false); toast(err(x)) }
  }
  const readAll = async () => {
    try { const r = await api.post('/api/emails/read-all', { address_id: cur }); rows.forEach((x) => { if (isUnread(x)) patchMailRow(x.id, { is_read: 1 }) }); toast(`${t('markAllRead')} · ${num(r.updated ?? 0)}`); load(true); S.reloadAddresses() } catch (e) { toast(err(e)) }
  }
  const tryCompose = (d?: any) => { if (!sendReady) { toast(t('sendLockedToast')); return } S.compose(d) }
  const reply = (e: Email) => {
    const out = e.direction === 'out'
    tryCompose({ from: e.address_id, to: out ? (e.to_addr || e.from_addr) : e.from_addr, subject: /^re:/i.test(e.subject || '') ? e.subject : `Re: ${e.subject || ''}`, body: `\n\n${t('quoteHead')} ${e.from_addr}:\n` + (e.preview || '').split('\n').map((l) => '> ' + l).join('\n'), reply: true })
  }

  // the search bar slides away while you read down the list and comes back on the way up (Gmail)
  const lastY = useRef(0)
  const barHidden = useRef(false)
  // direction is judged from where the current run of scrolling began (not frame to frame), so slow
  // finger drags that move 1–3 px per event still count; a small dead-zone keeps it from flickering
  const runFrom = useRef(0), runDir = useRef(0), compactRef = useRef(false)
  const onScroll = () => {
    const el = listRef.current!
    const y = el.scrollTop
    if (el.scrollHeight - y - el.clientHeight < 600) loadOlder()
    const dir = y > lastY.current ? 1 : y < lastY.current ? -1 : 0
    if (dir && dir !== runDir.current) { runDir.current = dir; runFrom.current = lastY.current }
    const run = y - runFrom.current
    const down = run > 14, up = run < -14
    if (down && y > 90 && !barHidden.current) { barHidden.current = true; gsap.to(barRef.current, { yPercent: -120, duration: 0.22, ease: 'power2.out' }) }
    else if ((up || y < 40) && barHidden.current) { barHidden.current = false; gsap.to(barRef.current, { yPercent: 0, duration: 0.22, ease: 'power2.out' }) }
    if (down && y > 48 && !compactRef.current) { compactRef.current = true; setCompact(true) }
    else if ((up || y < 24) && compactRef.current) { compactRef.current = false; setCompact(false) }
    lastY.current = y
  }

  // pull to refresh — moves only the spinner, never the list, so nothing jumps
  const pull = useRef({ y: 0, on: false, d: 0 })
  const spin = useRef<HTMLDivElement>(null)
  const onTouchStart = (ev: React.TouchEvent) => { const el = listRef.current; if (el && el.scrollTop <= 0 && !selecting) pull.current = { y: ev.touches[0].clientY, on: true, d: 0 } }
  const onTouchMove = (ev: React.TouchEvent) => {
    if (!pull.current.on) return
    const d = Math.max(0, Math.min(90, (ev.touches[0].clientY - pull.current.y) * 0.45)); pull.current.d = d
    if (spin.current) { spin.current.style.transform = `translate(-50%, ${d}px) rotate(${d * 5}deg)`; spin.current.style.opacity = String(Math.min(1, d / 40)) }
  }
  const onTouchEnd = () => {
    if (pull.current.on && pull.current.d >= 56) { native.haptic('ok'); setRefreshing(true); load() }
    pull.current.on = false
    if (spin.current) gsap.to(spin.current, { y: 0, opacity: 0, duration: 0.25, clearProps: 'transform' })
  }

  const unreadIn = rows.filter((e) => isUnread(e)).length
  // mail that landed in ANOTHER mailbox than the open one: its unread count rides on the avatar at the top
  const otherUnread = S.addresses.reduce((n, a) => (a.id === cur ? n : n + (a.unread || 0)), 0)
  const prevOther = useRef(otherUnread)
  const otherGrew = otherUnread > prevOther.current
  useEffect(() => {
    if (otherUnread > prevOther.current) { native.haptic('tick') }
    prevOther.current = otherUnread
  }, [otherUnread])
  const temp = current?.kind === 'temp'

  return (
    <div className="relative h-full">
      {/* Gmail's floating search bar */}
      <div ref={barRef} className="safe-top absolute inset-x-0 top-0 z-20 px-3 pt-2 pb-2" style={{ background: 'linear-gradient(var(--bg) 70%, transparent)' }}>
        {S.isShare && <div className="h-[46px]" />}
        {selecting ? (
          <div className="g-bar flex h-14 items-center gap-1 rounded-full px-1.5">
            <button className="g-icon" title={t('clearSel')} onClick={() => setSel(new Set())}><Icon i={ArrowLeft01Icon} className={`size-5 ${lang() === 'fa' ? 'rotate-180' : ''}`} /></button>
            <b className="flex-1 px-1 text-[17px]">{num(sel.size)}</b>
            {can('archive') && <button className="g-icon" title={t('moveTo')} onClick={() => (folders.length ? setMovePick([...sel]) : setFm(true))}><Icon i={FolderExportIcon} className="size-5" /></button>}
            {can('delete') && <button className="g-icon" title={t('deleteSel')} onClick={() => askDelete([...sel])}><Icon i={Delete02Icon} className="size-5" /></button>}
            {(() => {
              // Gmail's rule: if anything selected is unread, the button reads them; if all are read, it marks them unread
              const anyUnread = rows.some((x) => sel.has(x.id) && isUnread(x))
              return <button className="g-icon" title={anyUnread ? t('markSelRead') : t('markUnread')} onClick={async () => {
                const ids = [...sel]
                setSel(new Set()); native.haptic('tick'); pend(ids, true)
                try { await api.post('/api/emails/bulk', { ids, action: anyUnread ? 'read' : 'unread' }); pend(ids, false); ids.forEach((id) => patchMailRow(id, { is_read: anyUnread ? 1 : 0 })); S.reloadAddresses() } catch (x) { pend(ids, false); toast(err(x)) }
              }}><Icon i={anyUnread ? MailOpen01Icon : Mail01Icon} className="size-5" /></button>
            })()}
            <button className="g-icon" title={t('selectAll')} onClick={() => setSel(sel.size === visible.length ? new Set() : new Set(visible.map((x) => x.id)))}><Icon i={CheckmarkSquare02Icon} className="size-5" /></button>
          </div>
        ) : (
          <div className="g-bar flex h-14 items-center gap-1 rounded-full px-1.5">
            <button className="g-icon" title={t('navAddresses')} onClick={() => { native.haptic('tick'); S.openDrawer() }}><Icon i={Menu01Icon} className="size-[22px]" /></button>
            <button className="min-w-0 flex-1 truncate px-1 text-start text-[15.5px] text-[var(--muted)]" onClick={() => setSearching(true)}>{q || t('searchMail')}</button>
            {q && <button className="g-icon" onClick={() => setQ('')}><Icon i={Cancel01Icon} className="size-5" /></button>}
            {can('compose') && <button className="g-icon relative !size-10" title={T('پیش‌نویس‌ها', 'Drafts', '草稿')} onClick={() => { native.haptic('tick'); setDrafts(true) }}><Icon i={PencilEdit02Icon} className="size-[19px]" />{draftN > 0 && <span className="drf-badge">{num(draftN > 9 ? '9+' : draftN)}</span>}</button>}
            <button className="g-icon !size-10" title={T('قفل فوری', 'Lock now')} onClick={() => { native.haptic('heavy'); window.dispatchEvent(new CustomEvent('cmail:lock')) }}><Icon i={LockIcon} className="size-[19px]" /></button>
            <AcctSwipe className="press relative rounded-full p-1" title={t('account')} aria-label={otherUnread ? `${t('account')} · ${num(otherUnread)} ${t('unread')}` : t('account')} onTap={() => { native.haptic('tick'); S.openSwitcher() }}>
              <Avatar key={current?.id || 'me'} name={current?.label || current?.address || S.user.username} colorBy={current?.address} size={34} />
              {temp && <span className="absolute -bottom-0.5 -start-0.5 flex size-4 items-center justify-center rounded-full bg-amber-400 text-[9px]">⏱</span>}
              {otherUnread > 0 && <span key={otherUnread} className={`acct-dot ${otherGrew ? 'is-new' : ''}`} title={t('otherUnread')}>{num(otherUnread > 99 ? '99+' : otherUnread)}</span>}
            </AcctSwipe>
          </div>
        )}
      </div>

      <div ref={spin} className="pointer-events-none absolute top-[calc(var(--sat,0px)+70px)] left-1/2 z-10 flex size-10 -translate-x-1/2 items-center justify-center rounded-full bg-[var(--surface)] opacity-0 shadow-lg">
        <Spinner className="size-5" />
      </div>

      {refreshing && <div className="pointer-events-none absolute inset-x-0 top-[calc(var(--sat,0px)+74px)] z-10 flex justify-center"><span className="flex size-10 items-center justify-center rounded-full bg-[var(--surface)] shadow-lg"><Spinner className="size-5" /></span></div>}
      <div ref={listRef} onScroll={onScroll} onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
        className="scroll safe-top h-full overflow-y-auto pb-40" style={{ overflowAnchor: 'auto' }}>
        <div className={S.isShare ? 'h-[118px]' : 'h-[72px]'} />

        {/* mailbox heading + filter chips (Gmail's "Primary" line) */}
        {current && (
          <>
            <div className="box-hero mx-3 mt-1 mb-2.5">
              <div className="relative z-[1] flex items-center gap-3">
                <span className="bh-ic flex size-11 shrink-0 items-center justify-center rounded-[15px]"><Icon i={boxIcon(box)} className="size-[22px]" /></span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[17px] font-black">{boxName(box, folders)}</div>
                  <div className="truncate text-[12px] text-[var(--muted)]" dir="ltr">{current.label ? `${current.label} · ` : ''}{current.address}</div>
                </div>
                {box === 'inbox' && unreadIn > 0 && <button className="g-chip is-on !h-8 !px-3 !text-[12px]" onClick={readAll}><Icon i={MailOpen01Icon} className="size-4" />{t('markAllRead')}</button>}
              </div>
              <div className="relative z-[1] mt-3 flex gap-2 text-[11.5px]">
                <span className="bh-stat flex items-center gap-1.5 rounded-full px-2.5 py-1"><b className="text-[13px]">{num(box === 'inbox' ? (total || visible.length) : visible.length)}</b>{t('acctMails')}</span>
                <span className="bh-stat flex items-center gap-1.5 rounded-full px-2.5 py-1"><span className="size-2 rounded-full bg-[var(--accent)]" /><b className="text-[13px]">{num(current.unread || unreadIn)}</b>{t('unread')}</span>
                {temp && current.expires_at && <Tag tone="warn"><Icon i={Clock01Icon} className="size-3" />{countdown(current.expires_at - Date.now())}</Tag>}
              </div>
            </div>
            <div className="scroll flex gap-2 overflow-x-auto px-4 pb-2">
              {([['unread', Mail01Icon, t('unread')], ['starred', StarIcon, t('starred')], ['att', Attachment01Icon, t('attachTitle')], ['sent', SentIcon, t('railSent')], ['noted', StickyNote01Icon, t('noted')]] as const).map(([k, ic, l]) => (
                <button key={k} onClick={() => { native.haptic('tick'); setBox(box === k ? 'inbox' : k) }} className={`g-chip ${box === k ? 'is-on' : ''}`}>
                  {box === k ? <Icon i={Tick02Icon} className="size-4" /> : <Icon i={ic} className="size-4" />}{l}
                </button>
              ))}
            </div>
          </>
        )}

        {!S.addresses.length ? (
          <EmptyState icon={Mail01Icon} title={t('noAccountsYet')} sub={t('noAccountsSub')}>{!S.isShare && <Btn kind="primary" onClick={() => setCreate(true)}><Icon i={PlusSignIcon} className="size-4" />{t('acctNew')}</Btn>}</EmptyState>
        ) : !current ? <EmptyState icon={UserIcon} title={t('noAcctPicked')} sub={t('noAcctPickedSub')} />
          : loading && !rows.length ? <div className="flex flex-col">{[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <SkelRow key={k} />)}</div>
            : loadErr && !rows.length ? <EmptyState icon={Mail01Icon} title={t('loadFail')} sub={loadErr}><Btn onClick={() => load()}>{t('retry')}</Btn></EmptyState>
              : !visible.length ? (q ? <EmptyState icon={Search01Icon} title={t('noMatch')} sub={t('noMatchSub')} /> : box.startsWith('f:') ? <EmptyState icon={Folder01Icon} title={t('folderEmpty')} sub={t('folderEmptySub')} /> : <EmptyState icon={box === 'starred' ? StarIcon : box === 'noted' ? StickyNote01Icon : InboxIcon} title={t('noEmails')} sub={t('noEmailsSub')} />)
                : (
                  <div>
                    {visible.map((e, i) => (
                      <Fragment key={e.id}>
                      {P.sections && (() => { const g = dayGroup(e.received_at); return i === 0 || dayGroup(visible[i - 1].received_at) !== g ? <div className="ml-sec px-5 pt-3 pb-1.5 text-[12px] font-bold">{g}</div> : null })()}
                      <Row key={e.id} e={e} folder={e.folder_id ? folders.find((f) => f.id === e.folder_id) : undefined} selected={sel.has(e.id)} selecting={selecting} flash={flash === e.id} fresh={fresh.has(e.id)}
                        canStar={can('star')} canDelete={can('delete')}
                        onOpen={() => (selecting ? toggleSel(e.id) : S.openMail(e.id))}
                        onHold={() => { if (!bulkable) return; native.haptic('heavy'); toggleSel(e.id) }}
                        onToggle={() => bulkable && toggleSel(e.id)}
                        onStar={() => star(e)} onMenu={() => setMenu(e)} onSwipe={(a) => a === 'delete' ? (P.confirmDelete ? askDelete([e.id], e) : swipeDelete(e)) : a === 'read' ? markRead(e, isUnread(e)) : a === 'archive' ? archive(e) : a === 'star' ? star(e) : undefined} P={P} />
                      </Fragment>
                    ))}
                    {!q && !end && rows.length >= PAGE && (
                      <button className="flex w-full items-center justify-center gap-2 py-5 text-sm font-bold text-[var(--accent)]" onClick={loadOlder}>{more ? <><Spinner className="size-4" />{t('loadingOlder')}</> : t('loadOlder')}</button>
                    )}
                  </div>
                )}
      </div>

      {/* Gmail's extended compose button: shrinks to a circle while you scroll down */}
      {current && can('compose') && !selecting && (
        <div className="g-fab-wrap safe-bottom pointer-events-none absolute end-4 bottom-[88px] z-20">
          <button onClick={() => { native.haptic('tick'); tryCompose() }} title={t('compose')} aria-label={t('compose')}
            className={`g-fab fab-x pointer-events-auto ${compact ? 'is-compact' : ''}`}>
            <span className="fab-ic"><Icon i={PencilEdit02Icon} className="size-[22px]" /></span>
            <span className="fab-label" aria-hidden={compact}>{!sendReady && <Icon i={LockIcon} className="size-4 opacity-70" />}{t('compose')}</span>
          </button>
        </div>
      )}

      <DraftsSheet open={drafts} onClose={() => setDrafts(false)} onUse={(d) => { setDrafts(false); S.compose({ id: d.id, from: d.from, to: d.to, cc: d.cc, bcc: d.bcc, subject: d.subject, body: d.body }) }} />
      <Sheet open={searching} onClose={() => setSearching(false)} title={t('searchMail')}>
        <Field value={q} onChange={setQ} placeholder={t('searchHintShort')} start={<Icon i={Search01Icon} className="size-4" />} autoFocus />
        <p className="text-xs leading-6 opacity-60">{t('searchHint')}</p>
        <div className="flex flex-wrap gap-2" dir="ltr">{['is:unread', 'is:starred', 'has:attachment', 'from:', 'subject:', 'after:2026-01-01'].map((s) => <Chip key={s} onClick={() => setQ((x) => (x ? x + ' ' : '') + s)}>{s}</Chip>)}</div>
        <div className="flex gap-2"><Btn kind="primary" className="flex-1" onClick={() => setSearching(false)}>{t('done')}</Btn>{q && <Btn onClick={() => { setQ(''); setSearching(false) }}>{t('cancel')}</Btn>}</div>
      </Sheet>

      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu ? (menu.subject || '(no subject)') : ''}>
        {menu && (
          <div className="flex flex-col gap-0.5">
            <MenuItem icon={MailOpen01Icon} label={t('openMail')} onClick={() => { const m = menu; setMenu(null); S.openMail(m.id) }} />
            {can('compose') && <MenuItem icon={MailReply01Icon} label={t('reply')} onClick={() => { const m = menu; setMenu(null); reply(m) }} />}
            {can('star') && <MenuItem icon={StarIcon} label={menu.starred ? t('unstar') : t('star')} onClick={() => { star(menu); setMenu(null) }} />}
            <MenuItem icon={isUnread(menu) ? MailOpen01Icon : Mail01Icon} label={isUnread(menu) ? t('markRead') : t('markUnread')} onClick={() => { markRead(menu, isUnread(menu)); setMenu(null) }} />
            <MenuItem icon={PrinterIcon} label={t('printBtn')} onClick={() => { const m = menu; setMenu(null); printLetter(m.id) }} />
            <MenuItem icon={Copy01Icon} label={`${t('copyAddress')}`} onClick={() => { copyText(menu.direction === 'out' ? menu.to_addr : menu.from_addr, t('copied')); setMenu(null) }} />
            {can('archive') && <MenuItem icon={ArchiveIcon} label={t('archiveFolder')} onClick={() => { archive(menu); setMenu(null) }} />}
            {can('archive') && folders.length > 0 && <>
              <div className="px-3 pt-2 text-[11px] font-bold text-[var(--muted)]">{t('moveTo')}</div>
              {folders.filter((f) => f.id !== menu.folder_id).slice(0, 6).map((f) => <MenuItem key={f.id} dot={FOLDER_COLORS[f.color || 'amber']} label={f.name} onClick={() => { moveTo([menu.id], f.id); setMenu(null) }} />)}
              {menu.folder_id && <MenuItem icon={InboxIcon} label={t('folderRemove')} onClick={() => { moveTo([menu.id], null); setMenu(null) }} />}
            </>}
            {can('delete') && <MenuItem icon={Delete02Icon} danger label={t('delete')} onClick={() => { const m = menu; setMenu(null); askDelete([m.id], m) }} />}
          </div>
        )}
      </Sheet>

      <Sheet open={!!movePick} onClose={() => setMovePick(null)} title={t('moveTo')}>
        {folders.map((f) => <MenuItem key={f.id} dot={FOLDER_COLORS[f.color || 'amber']} label={f.name} onClick={() => { const ids = movePick!; setMovePick(null); moveTo(ids, f.id) }} />)}
      </Sheet>
      <Confirm open={!!confirm} title={confirm?.text ?? ''} yes={t('yes')} onNo={() => setConfirm(null)} onYes={() => { const c = confirm!; setConfirm(null); c.run() }} />
      <FolderManager open={fm} onClose={() => { setFm(false); reloadFolders() }} folders={folders} reload={reloadFolders} onDeleted={(id) => { if (box === 'f:' + id) setBox('inbox') }} />
      <AccountPanel open={acct} onClose={() => setAcct(false)} />
      <CreateAddress open={create} onClose={() => setCreate(false)} />
    </div>
  )
}

/** unread is the server's flag, whatever shape it arrives in (0/1, "0"/"1", true/false) — and for any letter,
 *  sent ones included: the counters count every is_read = 0, so the list must show every one of them */
export const isUnread = (e: { is_read: any }) => !(e.is_read === true || e.is_read === 'true' || Number(e.is_read) === 1)
/** tell the list a letter changed (opened, marked read/unread) so its row updates at once, before any refresh */
export const patchMailRow = (id: string, patch: Partial<Email>) => window.dispatchEvent(new CustomEvent('cmail:row', { detail: { id, patch } }))

const same = (a: Email[], b: Email[]) => a.length === b.length && a.every((x, i) => x.id === b[i].id && x.is_read === b[i].is_read && x.starred === b[i].starred && x.folder_id === b[i].folder_id && x.has_note === b[i].has_note)

function SkelRow() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="skeleton size-10 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-2"><div className="skeleton h-3.5 w-2/5 rounded" /><div className="skeleton h-3 w-4/5 rounded" /><div className="skeleton h-3 w-3/5 rounded" /></div>
    </div>
  )
}

/** Today, yesterday, this week, earlier: the list reads in chapters, like Gmail's. */
function dayGroup(ms: number) {
  const fa = lang() === 'fa'
  const d = new Date(ms); const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  if (ms >= start) return T('امروز', 'Today')
  if (ms >= start - 86400000) return T('دیروز', 'Yesterday')
  if (ms >= start - 6 * 86400000) return T('این هفته', 'This week')
  if (d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()) return T('این ماه', 'This month')
  return T('قدیمی‌تر', 'Earlier')
}

export function MenuItem({ icon, label, onClick, danger, dot }: { icon?: any; label: string; onClick: () => void; danger?: boolean; dot?: string }) {
  return (
    <button data-mi onClick={() => { native.haptic('tick'); onClick() }} className={`g-item menu-item flex items-center gap-3.5 rounded-[16px] px-2 py-2 text-start text-[15px] ${danger ? 'is-danger text-[var(--danger)]' : ''}`}>
      {dot ? <span className="mi-ic flex size-9 shrink-0 items-center justify-center rounded-[12px]"><span className="size-3 rounded-full" style={{ background: dot }} /></span> : icon ? <span className="mi-ic flex size-9 shrink-0 items-center justify-center rounded-[12px]"><Icon i={icon} className="size-[19px]" /></span> : null}
      <span className="min-w-0 flex-1 truncate">{label}</span>
    </button>
  )
}

export function EmptyState({ icon, title, sub, children }: { icon: any; title: string; sub?: string; children?: any }) {
  return (
    <div className="flex flex-col items-center gap-3 px-8 py-16 text-center">
      <div className="flex size-24 items-center justify-center rounded-full bg-[var(--surface-2)]"><Icon i={icon} className="size-10 text-[var(--muted)]" /></div>
      <p className="text-lg font-bold">{title}</p>
      {sub && <p className="max-w-xs text-sm leading-7 text-[var(--muted)]">{sub}</p>}
      {children}
    </div>
  )
}

const swIcon = (a: SwipeAct, e: Email) => a === 'delete' ? Delete02Icon : a === 'read' ? (e.is_read ? Mail01Icon : MailOpen01Icon) : a === 'archive' ? ArchiveIcon : a === 'star' ? StarIcon : null
const swLabel = (a: SwipeAct, e: Email) => a === 'delete' ? t('delete') : a === 'read' ? (e.is_read ? t('markUnread') : t('markRead')) : a === 'archive' ? t('archiveFolder') : a === 'star' ? t('starred') : ''
const boxIcon = (b: Box) => b === 'inbox' ? InboxIcon : b === 'unread' ? Mail01Icon : b === 'sent' ? SentIcon : b === 'starred' ? StarIcon : b === 'noted' ? StickyNote01Icon : b === 'att' ? Attachment01Icon : Folder01Icon
const kindIcon = (e: Email) => /image/i.test((e as any).att_kind || '') ? Image01Icon : /audio/i.test((e as any).att_kind || '') ? MusicNote01Icon : File01Icon

const Row = memo(function Row({ e, folder, selected, selecting, flash, fresh, canStar, canDelete, onOpen, onHold, onToggle, onStar, onMenu, onSwipe, P }: {
  e: Email; folder?: Folder; selected: boolean; selecting: boolean; flash: boolean; fresh?: boolean; canStar: boolean; canDelete: boolean
  onOpen: () => void; onHold: () => void; onToggle: () => void; onStar: () => void; onMenu: () => void; onSwipe: (a: SwipeAct) => void; P: Prefs
}) {
  const actL = P.swipeL === 'delete' && !canDelete ? 'none' : P.swipeL, actR = P.swipeR === 'delete' && !canDelete ? 'none' : P.swipeR
  const out = e.direction === 'out'
  const unread = isUnread(e)
  const who = out ? `${t('detailsTo')} ${e.to_addr}` : e.from_name || e.from_addr
  const fg = useRef<HTMLDivElement>(null)
  const bg = useRef<HTMLDivElement>(null)
  const g = useRef({ x: 0, y: 0, dx: 0, mode: '' as '' | 'h' | 'v', hold: 0, held: false, raf: 0 })
  const box = useRef<HTMLDivElement>(null)
  const gone = !!(e as any).__gone
  // a new letter unfolds from zero height, a removed one folds to zero — the rows around them glide, never jump
  useLayoutEffect(() => { if (fresh && box.current) gsap.fromTo(box.current, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.45, ease: 'power3.out', clearProps: 'height,opacity' }) }, [])
  useLayoutEffect(() => { if (gone && box.current) { const rtl = document.documentElement.dir === 'rtl'; gsap.to(box.current, { height: 0, opacity: 0, x: rtl ? 24 : -24, duration: 0.42, ease: 'power2.inOut' }) } }, [gone])

  // the swipe moves the row by transform only, on the compositor — no React state per frame
  const setX = (x: number) => {
    if (fg.current) fg.current.style.transform = x ? `translate3d(${x}px,0,0)` : ''
    if (bg.current) { bg.current.style.opacity = x ? '1' : '0'; bg.current.dataset.side = x > 0 ? 'r' : 'l' }
  }
  const down = (ev: React.PointerEvent) => {
    if (ev.button > 0) return
    g.current = { ...g.current, x: ev.clientX, y: ev.clientY, dx: 0, mode: '', held: false, hold: window.setTimeout(() => { g.current.held = true; onHold() }, 450) }
  }
  const move = (ev: React.PointerEvent) => {
    const s = g.current; if (!s.hold && !s.mode) return
    const mx = ev.clientX - s.x, my = ev.clientY - s.y
    if (!s.mode) {
      if (Math.abs(mx) > 12 && Math.abs(mx) > Math.abs(my) * 1.4 && !selecting) { s.mode = 'h'; clearTimeout(s.hold); (ev.target as Element).setPointerCapture?.(ev.pointerId) }
      else if (Math.abs(my) > 8) { s.mode = 'v'; clearTimeout(s.hold) }
    }
    if (s.mode === 'h') { s.dx = Math.max(-140, Math.min(140, mx)); cancelAnimationFrame(s.raf); s.raf = requestAnimationFrame(() => setX(s.dx)) }
  }
  const up = () => {
    const s = g.current; clearTimeout(s.hold)
    if (s.mode === 'h') {
      const far = Math.abs(s.dx) > 90
      const act = s.dx < 0 ? actL : actR // the action is the one whose icon the swipe uncovers
      // the row comes home and waits for the panel; it only leaves once the server has really done it
      if (far && (act === 'delete' || act === 'archive')) { native.haptic(act === 'delete' ? 'heavy' : 'ok'); gsap.to(fg.current, { x: 0, duration: 0.28, ease: 'power3.out', onComplete: () => { setX(0); onSwipe(act) } }) }
      else { if (far && act !== 'none') { native.haptic('ok'); onSwipe(act) } gsap.to(fg.current, { x: 0, duration: 0.25, ease: 'power3.out', onComplete: () => setX(0) }) }
    } else if (!s.mode && !s.held) onOpen()
    s.mode = ''; s.hold = 0
  }

  return (
    <div ref={box} data-row className={`relative overflow-hidden ${gone ? 'pointer-events-none' : ''} ${(e as any).__pending ? 'row-pending' : ''}`} style={{ contain: 'layout paint' }}>
      <div ref={bg} className="g-swipe absolute inset-0 flex items-center justify-between px-6 opacity-0" dir="ltr">
        <span className={`sw-read sw-${actR} flex items-center gap-2 text-[13px] font-bold`}>{swIcon(actR, e) && <Icon i={swIcon(actR, e)} className="size-6" />}{swLabel(actR, e)}</span>
        <span className={`sw-del sw-${actL} flex items-center gap-2 text-[13px] font-bold`}>{swLabel(actL, e)}{swIcon(actL, e) && <Icon i={swIcon(actL, e)} className="size-6" />}</span>
      </div>
      <div ref={fg} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { clearTimeout(g.current.hold); g.current.mode = ''; setX(0) }} onContextMenu={(ev) => ev.preventDefault()}
        className={`g-row relative flex gap-3 px-4 ${P.density === 'compact' ? 'py-2' : 'py-3'} ${selected ? 'is-sel' : flash ? 'is-flash' : ''} ${unread ? 'is-unread' : ''}`} style={{ touchAction: 'pan-y' }}>
        <span className="pt-0.5" onPointerDown={(ev) => ev.stopPropagation()} onPointerUp={(ev) => { ev.stopPropagation(); onToggle() }}>
          {selected ? <span className={`flex ${P.density === 'compact' ? 'size-9' : 'size-[46px]'} items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-on)]`}><Icon i={Tick02Icon} className="size-5" /></span> : P.avatars ? (out ? <Avatar name={e.to_addr} colorBy={e.to_addr} size={P.density === 'compact' ? 36 : 46} /> : <SenderAvatar addr={e.from_addr} name={e.from_name || e.from_addr} size={P.density === 'compact' ? 36 : 46} />) : <span className={`block ${unread ? 'bg-[var(--accent)]' : 'bg-transparent'} mt-2 size-2 rounded-full`} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className={`min-w-0 flex-1 truncate text-[15.5px] ${unread ? 'font-black text-[var(--on)]' : 'font-normal text-[var(--on-2)]'}`} dir="auto">{who}</span>
            <span className={`shrink-0 text-[12px] ${unread ? 'font-bold text-[var(--accent)]' : 'text-[var(--muted)]'}`}>{when(e.received_at)}</span>
            {unread && <span className="unread-pip" aria-label={t('unread')} />}
          </div>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className={`truncate text-[14px] ${unread ? 'font-bold text-[var(--on)]' : 'font-normal text-[var(--muted)]'}`} dir="auto">{e.subject || '(no subject)'}</p>
              {P.preview > 0 && <p className={`${P.preview === 2 ? 'line-clamp-2' : 'truncate'} text-[14px] text-[var(--muted)]`} dir="auto">{e.preview || ' '}</p>}
            </div>
            {canStar && <button className="-me-1 p-1" onPointerDown={(ev) => ev.stopPropagation()} onPointerUp={(ev) => { ev.stopPropagation(); native.haptic('tick'); onStar() }} onClick={(ev) => ev.stopPropagation()}>
              <Icon i={StarIcon} className={`size-[21px] ${e.starred ? 'fill-[#f5b400] text-[#f5b400]' : 'text-[var(--muted)] opacity-70'}`} />
            </button>}
          </div>
          {(e.has_att || folder || e.has_note || out) ? (
            <div className="mt-1.5 flex items-center gap-1.5 overflow-hidden">
              {!!e.has_att && <span className="g-att"><Icon i={kindIcon(e)} className="size-3.5" />{t('attachTitle')}</span>}
              {folder && <span className="g-label" style={{ ['--c' as any]: FOLDER_COLORS[folder.color || 'amber'] }}>{folder.name}</span>}
              {!!e.has_note && <span className="g-label" style={{ ['--c' as any]: '#e6c150' }}><Icon i={StickyNote01Icon} className="size-3" />{t('noted')}</span>}
              {out && <span className="g-label" style={{ ['--c' as any]: '#8fb8d8' }}><Icon i={SentIcon} className="size-3" />{t('railSent')}</span>}
              <div className="flex-1" />
              <button className="p-0.5 opacity-50" onPointerDown={(ev) => ev.stopPropagation()} onPointerUp={(ev) => { ev.stopPropagation(); onMenu() }}><Icon i={MoreVerticalIcon} className="size-4" /></button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
})


/** Gmail's trick: swipe up or down (or sideways) on your picture to hop to the next or previous mailbox; a tap still opens the list. */
function AcctSwipe({ children, onTap, className, ...rest }: { children: any; onTap: () => void; className?: string; [k: string]: any }) {
  const S = useStore()
  const el = useRef<HTMLButtonElement>(null)
  const g = useRef({ x: 0, y: 0, on: false, moved: false })
  const hop = (dir: 1 | -1) => {
    const list = S.addresses
    if (list.length < 2) { native.haptic('tick'); gsap.fromTo(el.current, { y: 0 }, { y: dir * 6, duration: 0.09, yoyo: true, repeat: 1, ease: 'power1.inOut' }); return }
    const at = Math.max(0, list.findIndex((a) => a.id === S.cur))
    const next = list[(at + dir + list.length) % list.length]
    native.haptic('ok')
    const node = el.current
    gsap.to(node, { y: dir * 22, opacity: 0, scale: 0.7, duration: 0.14, ease: 'power2.in', onComplete: () => {
      S.setCur(next.id)
      gsap.fromTo(node, { y: -dir * 22, opacity: 0, scale: 0.7 }, { y: 0, opacity: 1, scale: 1, duration: 0.42, ease: 'back.out(2.2)' })
    } })
    toast(next.label ? `${next.label} · ${next.address}` : next.address)
  }
  return (
    <button ref={el} {...rest} className={className} style={{ touchAction: 'none' }}
      onPointerDown={(ev) => { g.current = { x: ev.clientX, y: ev.clientY, on: true, moved: false }; (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId) }}
      onPointerMove={(ev) => { const s = g.current; if (!s.on || s.moved) return; const dx = ev.clientX - s.x, dy = ev.clientY - s.y
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) { s.moved = true; const d = Math.abs(dy) >= Math.abs(dx) ? dy : (lang() === 'fa' ? -dx : dx); hop(d > 0 ? 1 : -1) } }}
      onPointerUp={() => { const s = g.current; if (s.on && !s.moved) onTap(); s.on = false }}
      onPointerCancel={() => { g.current.on = false }}>
      {children}
    </button>
  )
}
