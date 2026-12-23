import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { HugeiconsIcon } from '@hugeicons/react'
import { gsap } from 'gsap'
import { Menu01Icon } from '@hugeicons/core-free-icons'
import { sweepPage, sweepFrom, type SweepFrom } from '@/components/liquid-glass/glass-sweep'
import { createToaster } from '@/components/liquid-glass/glass-toast'
import { native } from './native'
import markUrl from './img/logo.png'
import { avatarColor, initialOf, cachedPicture, senderPicture, pictureKind } from './avatar'
import { usePrefs } from './prefs'
import { ZH } from './zh'

export const toast = createToaster()

export const BLUE = ['#1f3cff', '#2f6bff', '#18c8ff', '#bff3ff']
export const GREEN = ['#009646', '#35ba00', '#8ceb5a', '#c4ff78']
export const VIOLET = ['#3a1c9e', '#7a3dff', '#c08bff', '#f1dcff']
export const ROSE = ['#9e1c3a', '#ff3d6b', '#ff8bb0', '#ffdce8']

export type Lang = 'fa' | 'en' | 'zh'
let LANG: Lang = 'fa'
export const setLang = (l: Lang) => {
  LANG = l
  document.documentElement.lang = l === 'zh' ? 'zh-CN' : l
  document.documentElement.dir = l === 'fa' ? 'rtl' : 'ltr'
}
export const lang = () => LANG
/** One string in both languages, picked by the app's language. */
export const T = (fa: string, en: string, zh?: string) => (LANG === 'fa' ? fa : LANG === 'zh' ? (zh ?? ZH[en] ?? ZH[en.trim()] ?? en) : en)
/** Locale for dates and times in the app's language. */
export const loc = () => (LANG === 'fa' ? 'fa-IR' : LANG === 'zh' ? 'zh-CN' : 'en-GB')
export const num = (n: number | string) => (LANG === 'fa' ? String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]) : String(n))

export const Icon = ({ i, className = '' }: { i: any; className?: string }) => <HugeiconsIcon icon={i} strokeWidth={1.8} className={className} />

export function Logo({ size = 96, className = '' }: { size?: number; className?: string }) {
  return <img src={markUrl} width={size} height={size} alt="" draggable={false} className={`select-none drop-shadow-[0_14px_34px_rgba(47,191,113,.42)] ${className}`} />
}

/** Turn the page behind a sweep; where nothing can play, just turn it. */
export function turn(el: Element | null | undefined, change: () => void, from: SweepFrom = 'center', colors: readonly string[] = BLUE) {
  native.haptic('tick')
  const run = () => flushSync(change)
  if (!el || document.documentElement.dataset.lite === '1') return run()
  const played = sweepPage({ ...sweepFrom(el, from), colors, work: Promise.resolve(), change: run, tune: { gather: 180, run: 900, release: 600 } })
  if (!played) run()
}

/** The version, always in the top right corner. */
export function Version() {
  return (
    <div dir="ltr" className="pointer-events-none fixed top-0 right-0 z-50 safe-top pr-3">
      <span className="mt-2 inline-block rounded-full border border-white/25 bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-current backdrop-blur-xl dark:bg-black/25">
        v{native.state().version}
      </span>
    </div>
  )
}

/** A living stage the glass bends: an aurora of drifting light, slow stars and a breathing sheen. */
export function Aurora() {
  return (
    <div className="aurora" aria-hidden>
      <div className="mesh" />
      <i /><i /><i /><i />
      <div className="stars" />
    </div>
  )
}

/** A bottom sheet of glass. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children?: ReactNode }) {
  const [shown, setShown] = useState(open)
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const close = useRef(onClose); close.current = onClose
  useEffect(() => {
    if (open) { setShown(true); return }
    if (!shown || !panel.current) return
    gsap.to(panel.current, { yPercent: 105, duration: 0.24, ease: 'power2.in' })
    gsap.to(root.current, { opacity: 0, duration: 0.24, onComplete: () => setShown(false) })
  }, [open])
  useLayoutEffect(() => {
    if (!open || !shown || !panel.current) return
    gsap.fromTo(panel.current, { yPercent: 100 }, { yPercent: 0, duration: 0.34, ease: 'power3.out' })
    gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 0.2 })
  }, [open, shown])
  useEffect(() => {
    if (!open) return
    // the back gesture closes only the sheet on top
    const h = (e: Event) => { const all = document.querySelectorAll('[data-sheet-open]'); if (all[all.length - 1] === root.current) { e.stopImmediatePropagation(); close.current() } }
    window.addEventListener('cmail:close-sheet', h)
    return () => window.removeEventListener('cmail:close-sheet', h)
  }, [open])
  // drag the handle down to dismiss
  const drag = useRef({ y: 0, d: 0, on: false })
  if (!shown) return null
  return (
    <div ref={root} {...(open ? { 'data-sheet-open': '' } : {})} className="fixed inset-0 z-[70] flex items-end justify-center">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div ref={panel} className="relative w-full max-w-xl" style={{ paddingBottom: 'var(--kb, 0px)' }}>
        <div className="sheet-glass scroll safe-bottom flex flex-col gap-4 overflow-y-auto overscroll-contain rounded-t-[28px] px-5 pt-3 pb-5" style={{ maxHeight: 'calc(88vh - var(--kb, 0px))' }}>
          <div className="-mx-5 -mt-3 flex shrink-0 justify-center pt-3 pb-1"
            onTouchStart={(e) => { drag.current = { y: e.touches[0].clientY, d: 0, on: true } }}
            onTouchMove={(e) => { if (!drag.current.on) return; drag.current.d = Math.max(0, e.touches[0].clientY - drag.current.y); gsap.set(panel.current, { y: drag.current.d }) }}
            onTouchEnd={() => { drag.current.on = false; if (drag.current.d > 90) { gsap.set(panel.current, { y: 0 }); onClose() } else gsap.to(panel.current, { y: 0, duration: 0.2 }) }}>
            <div className="h-1.5 w-10 rounded-full bg-current opacity-25" />
          </div>
          {title && <h3 className="text-[18px] font-bold" dir="auto">{title}</h3>}
          {children}
        </div>
      </div>
    </div>
  )
}

/** Ask before something that cannot be undone. */
export function Confirm({ open, title, text, yes, onYes, onNo, danger = true }: { open: boolean; title: string; text?: string; yes: string; onYes: () => void; onNo: () => void; danger?: boolean }) {
  return (
    <Sheet open={open} onClose={onNo} title={title}>
      {text && <p className="text-sm leading-7 text-[var(--muted-foreground)]">{text}</p>}
      <div className="flex gap-3">
        <Btn kind={danger ? 'danger' : 'primary'} className="flex-1" onClick={() => { native.haptic(danger ? 'heavy' : 'ok'); onYes() }}>{yes}</Btn>
        <Btn className="flex-1" onClick={onNo}>{T('انصراف', 'Cancel')}</Btn>
      </div>
    </Sheet>
  )
}

/** A glass text field for any language (the kit's field is tuned for Latin input). */
export function Field({ label, value, onChange, placeholder, type = 'text', dir = 'auto', area = false, rows = 6, start, inputMode, autoFocus }: {
  label?: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; dir?: 'auto' | 'ltr' | 'rtl'; area?: boolean; rows?: number; start?: ReactNode; inputMode?: any; autoFocus?: boolean
}) {
  const cls = 'w-full bg-transparent text-[16px] outline-none placeholder:opacity-45'
  return (
    <label className="flex flex-col gap-1.5">
      {label && <span className="px-1 text-xs font-bold text-[var(--muted-foreground)]">{label}</span>}
      <span className="field-glass flex items-center gap-2 rounded-[20px] px-4 py-3" dir={dir}>
        {start && <span className="shrink-0 text-sm opacity-55">{start}</span>}
        {area ? (
          <textarea dir={dir} rows={rows} className={`${cls} resize-none leading-7`} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} autoFocus={autoFocus} />
        ) : (
          <input dir={dir} type={type} className={cls} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
            autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode={inputMode} autoFocus={autoFocus} />
        )}
      </span>
    </label>
  )
}

export function Empty({ icon, title, text, children }: { icon: any; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="rise flex flex-col items-center gap-3 py-14 text-center">
      <div className="float"><div className="card-glass flex size-24 items-center justify-center rounded-[30px]"><Icon i={icon} className="size-10" /></div></div>
      <p className="text-lg font-black">{title}</p>
      {text && <p className="max-w-xs text-sm leading-7 text-[var(--muted-foreground)]">{text}</p>}
      {children}
    </div>
  )
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`inline-block size-5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70 ${className}`} />
}

/** Relative time in the app's language. */
export function ago(ms: number) {
  const d = Date.now() - ms
  const m = Math.round(d / 60000)
  if (m < 1) return T('همین الان', 'now')
  if (m < 60) return num(m) + T(' دقیقه', 'm')
  const h = Math.round(m / 60)
  if (h < 24) return num(h) + T(' ساعت', 'h')
  const dt = new Date(ms)
  try { return dt.toLocaleDateString(LANG === 'fa' ? 'fa-IR' : LANG === 'zh' ? 'zh-CN' : 'en-US', { month: 'short', day: 'numeric' }) } catch { return dt.toDateString() }
}

export function fullDate(ms: number) {
  try { return new Date(ms).toLocaleString(LANG === 'fa' ? 'fa-IR' : LANG === 'zh' ? 'zh-CN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }) } catch { return new Date(ms).toString() }
}

export function size(b: number) {
  if (b >= 1048576) return num((b / 1048576).toFixed(1)) + ' MB'
  return num(Math.max(1, Math.round(b / 1024))) + ' KB'
}

/** A face for a name or an address: one distinct, deterministic hue per address (v1.6 palette). */
export function Avatar({ name, size: s = 42, colorBy, ring }: { name: string; size?: number; colorBy?: string; ring?: boolean }) {
  const c = avatarColor(colorBy || name)
  return (
    <span className={`avatar flex shrink-0 items-center justify-center rounded-full font-bold text-white ${ring ? 'avatar--ring' : ''}`} style={{ width: s, height: s, ['--av' as any]: c, fontSize: s * 0.42 }}>
      {initialOf(name)}
    </span>
  )
}

/** The sender's real picture when the world has one (Gravatar → BIMI → the domain's icon), else the letter avatar. */
export function SenderAvatar({ addr, name, size: s = 40, ring }: { addr: string; name?: string; size?: number; ring?: boolean }) {
  const P = usePrefs()
  const [pic, setPic] = useState<string | undefined>(() => (P.senderPics ? cachedPicture(addr) : ''))
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!P.senderPics) { setPic(''); return }
    let live = true
    const c = cachedPicture(addr)
    if (c !== undefined) { setPic(c); return }
    setPic(undefined)
    senderPicture(addr).then((u) => { if (live) setPic(u) })
    return () => { live = false }
  }, [addr, P.senderPics])
  return (
    <span className={`relative inline-flex shrink-0 ${ring ? 'avatar--ring rounded-full' : ''}`} style={{ width: s, height: s }}>
      <Avatar name={name || addr} colorBy={addr} size={s} />
      {pic ? <img src={pic} alt="" referrerPolicy="no-referrer" loading="lazy" draggable={false} onLoad={() => setShown(true)} onError={() => setPic('')}
        className={`sender-pic is-${pictureKind(pic)} absolute inset-0 size-full rounded-full ${shown ? 'is-on' : ''}`} /> : null}
    </span>
  )
}

/** A light glass surface for lists and dense screens: one CSS backdrop, no canvas work, never lags. */
export function Card({ className = '', children, onClick, style }: { className?: string; children?: ReactNode; onClick?: () => void; style?: React.CSSProperties }) {
  return <div className={`card-glass ${className}`} onClick={onClick} style={style}>{children}</div>
}

export type DockItem<K extends string> = { key: K; label: string; icon: any; badge?: number }
/** The floating dock: a frosted capsule; the active tab grows into a lit pill with its name. */
export function Dock<K extends string>({ items, value, onChange }: { items: DockItem<K>[]; value: K; onChange: (k: K, el: Element) => void }) {
  return (
    <nav className="dock safe-bottom pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3">
      <div className="dock-bar pointer-events-auto flex items-center gap-1 rounded-[30px] p-1.5" dir="ltr">
        {(lang() === 'fa' ? [...items].reverse() : items).map((it) => {
          const on = it.key === value
          return (
            <button key={it.key} data-value={it.key} aria-label={it.label}
              onClick={(e) => { if (!on) { native.haptic('tick'); onChange(it.key, e.currentTarget) } }}
              className={`dock-item relative flex h-[52px] items-center justify-center gap-2 rounded-[24px] ${on ? 'is-on px-4' : 'w-[52px]'}`}>
              <span className="relative">
                <Icon i={it.icon} className={`size-[22px] transition-transform duration-300 ${on ? 'scale-105' : 'opacity-75'}`} />
                {!!it.badge && <span className="absolute -top-1.5 -right-2 min-w-4 rounded-full bg-[#ff453a] px-1 text-center text-[10px] leading-4 font-black text-white">{num(it.badge > 99 ? '99+' : it.badge)}</span>}
              </span>
              <span className={`dock-label overflow-hidden text-[13px] font-black whitespace-nowrap ${on ? 'max-w-32 opacity-100' : 'max-w-0 opacity-0'}`} dir="auto">{it.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}


type BtnKind = 'glass' | 'primary' | 'danger' | 'ghost' | 'ok'
/** A CSS glass button: instant, cheap, for everything that is not the one hero action of a screen. */
export function Btn({ kind = 'glass', size = 'md', className = '', children, onClick, disabled, title }: { kind?: BtnKind; size?: 'sm' | 'md' | 'lg'; className?: string; children?: ReactNode; onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void; disabled?: boolean; title?: string }) {
  const sz = size === 'sm' ? 'h-9 px-3.5 text-[13px] gap-1.5 rounded-[14px]' : size === 'lg' ? 'h-14 px-6 text-[16px] gap-2.5 rounded-[22px]' : 'h-11 px-4.5 text-[14px] gap-2 rounded-[18px]'
  return <button title={title} aria-label={title} disabled={disabled} onClick={(e) => { native.haptic('tick'); onClick?.(e) }} className={`btn btn--${kind} press inline-flex shrink-0 items-center justify-center font-bold whitespace-nowrap disabled:opacity-45 ${sz} ${className}`}>{children}</button>
}
export function IconBtn({ icon, title, onClick, className = '', active = false, badge }: { icon: any; title: string; onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void; className?: string; active?: boolean; badge?: number }) {
  return (
    <button title={title} aria-label={title} onClick={(e) => { native.haptic('tick'); onClick?.(e) }} className={`btn btn--glass press relative inline-flex size-11 shrink-0 items-center justify-center rounded-full ${active ? 'is-active' : ''} ${className}`}>
      <Icon i={icon} className="size-[20px]" />
      {!!badge && <span className="absolute -top-1 -end-1 min-w-[18px] rounded-full bg-[#ff453a] px-1 text-center text-[10px] leading-[18px] font-black text-white">{num(badge > 99 ? '99+' : badge)}</span>}
    </button>
  )
}
export function Chip({ on, onClick, children, className = '' }: { on?: boolean; onClick?: () => void; children?: ReactNode; className?: string }) {
  return <button onClick={() => { native.haptic('tick'); onClick?.() }} className={`chip press flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-bold whitespace-nowrap ${on ? 'is-on' : ''} ${className}`}>{children}</button>
}
/** A pill switch drawn in CSS: tap flips, haptic ticks. */
export function Toggle({ on, onChange, disabled }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={on} disabled={disabled} onClick={() => { native.haptic('tick'); onChange(!on) }} dir="ltr"
      className={`toggle relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-300 disabled:opacity-40 ${on ? 'is-on' : ''}`}>
      <span className={`absolute top-[2px] size-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,.3)] transition-all duration-300 ease-[cubic-bezier(.23,1,.32,1)] ${on ? 'left-[22px]' : 'left-[2px]'}`} />
    </button>
  )
}
/** A row of chips where one is picked. */
export function Seg<K extends string | number>({ value, options, onChange, className = '' }: { value: K; options: [K, ReactNode][]; onChange: (k: any) => void; className?: string }) {
  return <div className={`scroll flex gap-2 overflow-x-auto ${className}`}>{options.map(([k, l]) => <Chip key={String(k)} on={k === value} onClick={() => onChange(k)}>{l}</Chip>)}</div>
}
/** A settings-style row: title and description at the start, controls at the end. */
export function Line({ title, desc, children, icon }: { title: ReactNode; desc?: ReactNode; children?: ReactNode; icon?: any }) {
  return (
    <div className="line-row flex items-center gap-3 border-b border-[var(--line)] py-3.5 last:border-0">
      {icon && <span className="mi-ic flex size-9 shrink-0 items-center justify-center rounded-xl"><Icon i={icon} className="size-[18px]" /></span>}
      <div className="min-w-0 flex-1"><div className="text-[14px] font-bold">{title}</div>{desc && <div className="mt-0.5 text-xs leading-6 text-[var(--muted-foreground)]">{desc}</div>}</div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  )
}
export function Section({ title, icon, children, className = '', action }: { title?: ReactNode; icon?: any; children?: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={`card-glass rise p-4 ${className}`}>
      {title && <div className="mb-1 flex items-center gap-2"><h3 className="flex flex-1 items-center gap-2 text-[15px] font-black">{icon && <Icon i={icon} className="size-[18px] opacity-80" />}{title}</h3>{action}</div>}
      {children}
    </section>
  )
}
export function Tag({ children, tone = 'n' }: { children?: ReactNode; tone?: 'n' | 'ok' | 'warn' | 'err' | 'acc' }) {
  return <span className={`tag tag--${tone} inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black whitespace-nowrap`}>{children}</span>
}
/** The page header: the menu button, eyebrow, title, sub, and an action at the end. */
export function Head({ eyebrow, title, sub, children }: { eyebrow?: string; title: ReactNode; sub?: string; children?: ReactNode }) {
  return (
    <header className="flex items-center gap-2 pt-2 pb-2">
      <button className="g-icon -ms-2" aria-label="menu" onClick={() => window.dispatchEvent(new CustomEvent('cmail:drawer'))}><Icon i={Menu01Icon} className="size-[22px]" /></button>
      <div className="min-w-0 flex-1">
        {eyebrow && <div className="text-[11px] font-bold tracking-wide text-[var(--accent)] uppercase">{eyebrow}</div>}
        <h2 className="truncate text-[21px] leading-tight font-medium">{title}</h2>
      </div>
      {children}
    </header>
  )
}
export function HeadSub({ sub }: { sub?: string }) { return sub ? <p className="pb-2 text-[12.5px] leading-6 text-[var(--muted)]">{sub}</p> : null }
export function NumIn({ value, onChange, min, max }: { value: number | string; onChange: (v: string) => void; min?: number; max?: number }) {
  return <input dir="ltr" type="number" inputMode="numeric" min={min} max={max} value={value} onChange={(e) => onChange(e.target.value)} className="field-glass h-10 w-24 rounded-[14px] px-3 text-center text-[15px] font-bold outline-none" />
}
export const copyText = (s: string, msg?: string) => { native.copy(s); native.haptic('ok'); toast(msg ?? T('کپی شد ✓', 'Copied ✓')) }
export function countdown(ms: number) {
  if (ms <= 0) return T('منقضی شده', 'expired')
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000)
  if (h >= 24) return num(Math.floor(h / 24)) + T(' روز ', 'd ') + num(h % 24) + T(' ساعت', 'h')
  if (h >= 1) return num(h) + T(' ساعت ', 'h ') + num(m) + T(' دقیقه', 'm')
  return num(m) + T(' دقیقه', 'm')
}

/** Six boxes for a one-time code: one real input underneath, so paste, autofill and the keyboard all just work. */
export function OtpInput({ value, onChange, length = 6, autoFocus, error, onDone }: { value: string; onChange: (v: string) => void; length?: number; autoFocus?: boolean; error?: boolean; onDone?: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const [focus, setFocus] = useState(false)
  useEffect(() => { if (error && row.current) gsap.fromTo(row.current, { x: -10 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.2,0.3)' }) }, [error])
  return (
    <div ref={row} className="relative flex justify-center gap-2" dir="ltr" onClick={() => ref.current?.focus()}>
      {Array.from({ length }, (_, i) => {
        const ch = value[i] ?? ''
        const cur = focus && (i === value.length || (i === length - 1 && value.length === length))
        return (
          <span key={i} className={`otp-box ${ch ? 'has' : ''} ${cur ? 'cur' : ''} ${error ? 'err' : ''}`}>
            {ch ? <span key={ch + i} className="otp-ch">{ch}</span> : cur ? <span className="otp-caret" /> : null}
          </span>
        )
      })}
      <input ref={ref} autoFocus={autoFocus} value={value} inputMode="numeric" autoComplete="one-time-code" maxLength={length}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, length); onChange(v); native.haptic('tick'); if (v.length === length) onDone?.(v) }}
        className="absolute inset-0 h-full w-full opacity-0" aria-label="code" />
    </div>
  )
}

/** The shield that stands over every two-step screen, with a ring that counts the code's 30 seconds. */
export function ShieldMark({ on = true, size = 96 }: { on?: boolean; size?: number }) {
  const [p, setP] = useState(() => (Date.now() / 1000) % 30)
  useEffect(() => { const iv = setInterval(() => setP((Date.now() / 1000) % 30), 250); return () => clearInterval(iv) }, [])
  const C = 2 * Math.PI * 46
  return (
    <div className="shield relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="4" />
        <circle cx="50" cy="50" r="46" fill="none" stroke="url(#shg)" strokeWidth="4" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (p / 30)} style={{ transition: 'stroke-dashoffset .25s linear' }} />
        <defs><linearGradient id="shg" x1="0" x2="1"><stop offset="0" stopColor="#2fbf71" /><stop offset="1" stopColor="#7fd8ff" /></linearGradient></defs>
      </svg>
      <div className={`shield-core absolute inset-[16%] flex items-center justify-center rounded-[30%] ${on ? 'on' : ''}`}>
        <svg viewBox="0 0 24 24" className="size-[52%]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />{on ? <path d="M8.8 12.2l2.2 2.2 4.4-4.6" /> : <><rect x="9" y="11" width="6" height="5" rx="1" /><path d="M10 11V9.5a2 2 0 014 0V11" /></>}</svg>
      </div>
    </div>
  )
}

/* ── day & night: one source of truth ──
   pref   = what the user chose (light / dark / system), kept by the Android side
   system = the phone's own night mode: Android's uiMode when the bridge reports it, else prefers-color-scheme
   shown  = data-theme on <html>; everything (switches, cards, pages) reads it or listens for 'cmail:theme' */
type ThemePref = 'dark' | 'light' | 'system'
let wantPref: ThemePref | null = null
let sysNight: boolean | null = null
export const themePref = (): ThemePref => wantPref ?? (native.state().theme || 'dark')
export const systemDark = () => sysNight ?? (typeof native.state().sysDark === 'boolean' ? !!native.state().sysDark : matchMedia('(prefers-color-scheme: dark)').matches)
export const resolveTheme = (v: ThemePref = themePref()) => (v === 'system' ? (systemDark() ? 'dark' : 'light') : v)
const announce = () => window.dispatchEvent(new CustomEvent('cmail:theme', { detail: { pref: themePref(), shown: document.documentElement.dataset.theme } }))
/** put the page in the theme the pref asks for right now (no animation) */
export function syncTheme() {
  const want = resolveTheme()
  if (document.documentElement.dataset.theme !== want) document.documentElement.dataset.theme = want
  announce()
}
// the phone flipped day/night: Android pushes it (uiMode), browsers fire the media query
;(window as any).__onSysDark = (d: boolean) => { sysNight = !!d; if (themePref() === 'system') syncTheme() }
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (sysNight == null && typeof native.state().sysDark !== 'boolean' && themePref() === 'system') syncTheme() }) } catch { /* */ }
window.addEventListener('cmail:resume', () => { const s = native.state(); if (typeof s.sysDark === 'boolean') sysNight = s.sysDark; syncTheme() })

/** Day and night: the new theme washes in as a circle from where you tapped. */
export function setTheme(v: ThemePref, x = innerWidth / 2, y = 80) {
  wantPref = v
  native.set('theme', v); localStorage.setItem('cmail_theme', v)
  // apply() always reads the LATEST wish, so two quick taps can never leave the page and the pref disagreeing
  const apply = () => { document.documentElement.dataset.theme = resolveTheme(); announce() }
  const want = resolveTheme(v)
  if (document.documentElement.dataset.theme === want) return apply()
  const d: any = document
  if (!d.startViewTransition || document.documentElement.hasAttribute('data-calm') || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  document.documentElement.style.setProperty('--vt-x', x + 'px'); document.documentElement.style.setProperty('--vt-y', y + 'px'); document.documentElement.style.setProperty('--vt-r', r + 'px')
  try { d.startViewTransition(apply) } catch { apply() }
  native.haptic('tick')
}

/** live view of the theme: what is shown and what was chosen */
export function useTheme() {
  const read = () => ({ dark: document.documentElement.dataset.theme !== 'light', pref: themePref() })
  const [s, setS] = useState(read)
  useEffect(() => {
    const up = () => setS((o) => { const n = read(); return o.dark === n.dark && o.pref === n.pref ? o : n })
    const mo = new MutationObserver(up)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    window.addEventListener('cmail:theme', up); window.addEventListener('cmail:resume', up)
    up()
    return () => { mo.disconnect(); window.removeEventListener('cmail:theme', up); window.removeEventListener('cmail:resume', up) }
  }, [])
  return s
}

export function ThemeSwitch({ className = '' }: { className?: string }) {
  // the icon is the theme on screen, never a guess: it follows data-theme, the pref and the phone's own day/night
  const { dark, pref } = useTheme()
  const id = useRef('ts' + Math.random().toString(36).slice(2, 7)).current
  return (
    <button aria-label={dark ? 'light mode' : 'dark mode'} aria-pressed={dark} className={`theme-sw ${dark ? 'is-dark' : 'is-day'} ${pref === 'system' ? 'is-auto' : ''} ${className}`}
      onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setTheme(resolveTheme() === 'dark' ? 'light' : 'dark', r.left + r.width / 2, r.top + r.height / 2); native.haptic('tick') }}>
      <span className="ts-sky" />
      <svg viewBox="0 0 32 32" className="ts-svg" aria-hidden>
        <defs>
          <mask id={id}><rect width="32" height="32" fill="#fff" /><circle className="ts-bite" cx="31" cy="1" r="7.5" fill="#000" /></mask>
          <radialGradient id={id + 'g'} cx="40%" cy="35%"><stop offset="0" stopColor="var(--ts-c1)" /><stop offset="1" stopColor="var(--ts-c2)" /></radialGradient>
        </defs>
        <g className="ts-rays">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="16" y1="3.6" x2="16" y2="6.4" transform={`rotate(${a} 16 16)`} />)}</g>
        <circle className="ts-core" cx="16" cy="16" r="6.2" fill={`url(#${id}g)`} mask={`url(#${id})`} />
        <g className="ts-stars"><path d="M7 8.5l.6 1.4 1.4.6-1.4.6L7 12.5l-.6-1.4L5 10.5l1.4-.6z" /><path d="M24.5 22l.45 1.05 1.05.45-1.05.45L24.5 25l-.45-1.05L23 23.5l1.05-.45z" /><circle cx="9" cy="23.5" r=".8" /></g>
      </svg>
      {pref === 'system' && <span className="ts-auto" aria-hidden>A</span>}
    </button>
  )
}
