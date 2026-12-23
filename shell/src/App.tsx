import { useEffect, useRef, useState, type ReactNode } from 'react'
import lTile from './img/l_tile.webp'
import lC from './img/l_c.webp'
import {
  Notification03Icon, Link01Icon, CheckmarkCircle02Icon, Cancel01Icon, CloudIcon, Rocket01Icon, ArrowLeft01Icon,
  BookOpen01Icon, Alert02Icon, InboxIcon, LinkSquare02Icon, Shield01Icon, Globe02Icon, ServerStack01Icon, UserIcon,
  LockPasswordIcon, Copy01Icon, Refresh01Icon, Mail01Icon, UserGroupIcon, Key01Icon, HelpCircleIcon,
} from '@hugeicons/core-free-icons'

import { GlassActionButton } from '@/components/liquid-glass/glass-action-button'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { GlassBadge } from '@/components/liquid-glass/glass-badge'
import { GlassCounter } from '@/components/liquid-glass/glass-counter'
import { GlassStyles } from '@/components/liquid-glass/glass-layer'
import { GlassToaster } from '@/components/liquid-glass/glass-toast'

import { native, normalizeUrl, type AppState, type Probe } from './native'
import { api, errText, type User } from './api'
import { Aurora, Logo, OtpInput, ShieldMark, Icon, T, num, turn, toast, Field, Spinner, BLUE, GREEN, VIOLET, setLang, lang, Sheet, Btn } from './ui'
import { t } from './i18n'
import { Main } from './AppShell'
import logoUrl from './img/logo.png'
import BorderGlow from '@/components/farsify/border-glow'
import { gsap } from 'gsap'

/** The onboarding card: dark glass edged by a living glow in Cmail's green. */
function GCard({ className = '', children, animated = false }: { className?: string; children?: ReactNode; animated?: boolean }) {
  if (document.documentElement.dataset.lite === '1') return <div className="ob-card lite-card rounded-[30px]"><div className={className}>{children}</div></div>
  return (
    <BorderGlow borderRadius={30} glowColor="145 70 60" colors={['#2fbf71', '#38e1b0', '#7fd8ff']} backgroundColor={document.documentElement.dataset.theme === 'light' ? 'rgba(255,255,255,.82)' : 'rgba(14,20,22,.72)'} fillOpacity={0.35} glowIntensity={document.documentElement.dataset.theme === 'light' ? 0.6 : 0.9} animated={animated} className="ob-card">
      <div className={className}>{children}</div>
    </BorderGlow>
  )
}

/** The mark with its turning halo — the one logo everywhere. */
function Mark({ size = 110 }: { size?: number }) {
  return (
    <div className="halo" style={{ width: size * 1.36, height: size * 1.36 }}>
      <span className="halo-ring" /><span className="halo-glow" />
      <Logo size={size} className="relative" />
    </div>
  )
}

// ─────────────────────────────── splash ───────────────────────────────
/** The opening: the mark falls from the size of the sky, shrinks, and presses onto the glass — GTA VI's logo drop, in Cmail's light. Only transforms and opacity move, so it never stutters. */
/**
 * 1.0.5 — the opening, rebuilt to never stutter or flash: pure CSS (compositor-only transforms and opacity),
 * the next screen is mounted underneath before the splash fades, so there is never a blank frame.
 * The mark springs in out of a soft glow, a ring of light runs out, a sheen crosses the glass, the name rises.
 */
function Splash({ onLeave, onGone, quick }: { onLeave: () => void; onGone: () => void; quick?: boolean }) {
  const [out, setOut] = useState(false)
  const night = document.documentElement.dataset.theme !== 'light'
  useEffect(() => {
    const lite = document.documentElement.dataset.lite === '1'
    const stay = quick ? 1700 : lite ? 1900 : 3800
    const t0 = setTimeout(() => native.haptic('tick'), quick ? 520 : 1000)
    const t1 = setTimeout(() => native.haptic('ok'), quick ? 1000 : 2250)
    const t2 = setTimeout(() => { onLeave(); setOut(true) }, stay)
    const t3 = setTimeout(onGone, stay + 520)
    return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [])
  return (
    <div className={`splash2 fixed inset-0 z-[100] overflow-hidden ${night ? 'is-night' : 'is-day'} ${out ? 'is-out' : ''} ${quick ? 'is-quick' : ''}`} dir="ltr">
      <div className="s2-bg absolute inset-0" />
      <div className="s5-rays" />
      <div className="s2-glow" />
      <div className="s2-stage absolute inset-0 flex flex-col items-center justify-center">
        <div className="s5-cam">
        <div className="s3-scene">
          <span className="s5-floor" />
          <span className="s5-dust">{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ ['--a' as any]: `${k * (360 / 14) + (k % 2 ? 9 : -6)}deg`, ['--d' as any]: `${70 + (k * 37) % 55}px`, ['--s' as any]: `${2 + (k % 3)}px` }} />)}</span>
          <span className="s5-shock" /><span className="s5-shock k2" />
          <span className="s5-sparks">{Array.from({ length: 18 }, (_, k) => <i key={k} style={{ ['--a' as any]: `${k * 20}deg`, ['--d' as any]: `${110 + (k * 53) % 70}px`, ['--t' as any]: `${(k % 4) * 40}ms` }} />)}</span>
          <span className="s2-ring" /><span className="s2-ring r2" />
          <div className="s3-rig">
            <div className="s3-obj">
              <span className="s3-shadow" />
              <img src={lTile} alt="" className="s3-tile" draggable={false} />
              <img src={lC} alt="" className="s3-c-back" draggable={false} />
              <img src={lC} alt="" className="s3-c" draggable={false} />
              <div className="s3-env"><Envelope /></div>
              <span className="s3-flash" />
              <span className="s3-sheen"><i /></span>
              <span className="s5-spec" />
            </div>
          </div>
        </div>
        </div>
        <h1 className="s2-word mt-7 flex text-[36px] font-black tracking-[-0.02em]">{'Cmail'.split('').map((c, i) => <span key={i} style={{ ["--d" as any]: `${(quick ? 1000 : 2380) + i * 75}ms` }}>{c}</span>)}</h1>
        <p className="s2-tag mt-1 text-[12.5px] font-semibold tracking-[.2em] uppercase" dir="auto">Your mail, your realm</p>
        <div className="s2-bar mt-7"><i /></div>
      </div>
    </div>
  )
}

/** The letter in the logo, drawn as real paper: soft body, side folds, a flap that closes as it lands, fine grain. */
function Envelope() {
  return (
    <span className="env3">
      <svg viewBox="0 0 300 222" className="env3-body" aria-hidden>
        <defs>
          <linearGradient id="evB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#f3f3ef" /><stop offset="1" stopColor="#dcddd7" /></linearGradient>
          <radialGradient id="evH" cx=".28" cy=".18" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <linearGradient id="evE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#b9bbb4" /></linearGradient>
          <filter id="evG" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .05 0" /><feComposite in2="SourceGraphic" operator="in" /></filter>
          <clipPath id="evC"><rect x="8" y="10" width="284" height="204" rx="40" /></clipPath>
        </defs>
        <rect x="8" y="12" width="284" height="204" rx="40" fill="url(#evE)" />
        <rect x="8" y="10" width="284" height="200" rx="40" fill="url(#evB)" />
        <g clipPath="url(#evC)">
          <path d="M8 214 L136 122 Q150 112 164 122 L292 214" fill="none" stroke="#000" strokeOpacity=".07" strokeWidth="3" />
          <path d="M8 211 L136 119 Q150 109 164 119 L292 211" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1.5" />
          <rect x="8" y="10" width="284" height="200" fill="url(#evH)" />
          <rect x="8" y="10" width="284" height="200" filter="url(#evG)" />
        </g>
        <rect x="9" y="11" width="282" height="198" rx="39" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.5" />
      </svg>
      <span className="env3-flap">
        <svg viewBox="0 0 300 222" aria-hidden>
          <defs>
            <linearGradient id="evF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fdfdfb" /><stop offset="1" stopColor="#eeefea" /></linearGradient>
            <filter id="evS" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="5" /></filter>
          </defs>
          <path d="M30 26 L138 120 Q150 130 162 120 L270 26" fill="#000" fillOpacity=".16" filter="url(#evS)" transform="translate(0 7)" />
          <path d="M22 14 Q20 12 40 12 L260 12 Q280 12 278 14 L162 116 Q150 126 138 116 Z" fill="url(#evF)" />
          <path d="M26 16 L138 114 Q150 124 162 114 L274 16" fill="none" stroke="#fff" strokeOpacity=".95" strokeWidth="1.6" />
        </svg>
      </span>
    </span>
  )
}

/** Between the opening and the inbox: the mark in an orbit of light, and the steps it is taking, in words. */
function Loader() {
  const steps = [T('اتصال امن به پنل', 'Securely reaching your panel'), T('بررسی نشست', 'Checking your session'), T('آماده‌سازی صندوق‌ها', 'Preparing your mailboxes')]
  const [i, setI] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const night = document.documentElement.dataset.theme !== 'light'
  useEffect(() => { const iv = setInterval(() => setI((x) => Math.min(steps.length - 1, x + 1)), 900); return () => clearInterval(iv) }, [])
  useEffect(() => { gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 0.3 }); gsap.fromTo(root.current!.querySelector('.ld-mark'), { scale: 0.86 }, { scale: 1, duration: 0.6, ease: 'back.out(2)' }) }, [])
  return (
    <div ref={root} className={`splash loader fixed inset-0 z-[90] ${night ? 'is-night' : 'is-day'}`}>
      <div className="sp-bg absolute inset-0" />
      <div className="relative flex h-full flex-col items-center justify-center gap-7">
        <div className="ld-mark relative flex size-[170px] items-center justify-center">
          <span className="ld-orbit" /><span className="ld-orbit ld-o2" /><span className="ld-arc" />
          <img src={logoUrl} alt="" className="relative size-[92px] drop-shadow-[0_14px_30px_rgba(0,0,0,.3)]" />
        </div>
        <div className="flex flex-col items-center gap-3">
          <p key={i} className="ld-step text-[14px] font-semibold">{steps[i]}</p>
          <div className="ld-line" dir="ltr"><i /></div>
          <div className="flex gap-1.5" dir="ltr">{steps.map((_, k) => <span key={k} className={`ld-dot ${k <= i ? 'is-on' : ''}`} />)}</div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────── language ───────────────────────────────
function Language({ done }: { done: () => void }) {
  const pick = (l: 'fa' | 'en' | 'zh', el: Element) => {
    turn(el, () => { native.set('lang', l); setLang(l); done() }, 'center', l === 'fa' ? BLUE : l === 'zh' ? GREEN : VIOLET)
  }
  return (
    <div className="safe-top safe-bottom flex h-full flex-col items-center justify-center gap-8 px-6">
      <div className="rise"><Mark size={84} /></div>
      <div className="rise d1 text-center">
        <h2 className="text-2xl font-black">زبان را انتخاب کن</h2>
        <p className="mt-1 text-base font-bold opacity-70" dir="ltr">Choose your language · 选择语言</p>
      </div>
      <div className="flex w-full max-w-sm flex-col gap-4">
        {([['fa', 'فارسی', 'راست‌به‌چپ، اعداد فارسی', 'rtl'], ['en', 'English', 'Left to right', 'ltr'], ['zh', '简体中文', '从左到右 · 简体', 'ltr']] as const).map(([l, name, sub, dir], k) => (
          <button key={l} className={`rise d${k + 2} text-start`} onClick={(e) => pick(l, e.currentTarget)}>
            <div className="lang-card lite-card flex items-center gap-4 rounded-[30px] p-5">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2fbf71] to-[#127a46] text-2xl font-black text-white shadow-[0_10px_30px_rgba(47,191,113,.45)]">{l === 'fa' ? 'ف' : l === 'zh' ? '中' : 'A'}</span>
              <span className="flex flex-1 flex-col" dir={dir}>
                <span className="text-xl font-black">{name}</span>
                <span className="text-xs text-[var(--muted-foreground)]">{sub}</span>
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

// ─────────────────────────────── intro ───────────────────────────────
function Intro({ done }: { done: () => void }) {
  const SLIDES = [
    { icon: InboxIcon, title: T('صندوق شیشه‌ای', 'A glass inbox'), text: T('همه‌ی صندوق‌ها، پوشه‌ها، ستاره‌ها و یادداشت‌ها؛ از صفر برای موبایل ساخته شده.', 'Every mailbox, folder, star and note — rebuilt from scratch for your phone.') },
    { icon: Notification03Icon, title: T('اعلان نامه‌ی تازه', 'New-mail alerts'), text: T('هر نامه‌ای که برسد، حتی وقتی اپ بسته است، با فرستنده و موضوعش خبرت می‌کنیم.', 'Every letter that lands, even with the app closed, with its sender and subject.') },
    { icon: Shield01Icon, title: T('مال خود خودت', 'Truly yours'), text: T('دامنه، دیتابیس و کلیدها روی حساب رایگان Cloudflare خودت؛ بدون سرور و بدون هزینه.', 'Domain, database and keys on your free Cloudflare account. No server, no bill.') },
  ]
  const [i, setI] = useState(0)
  const s = SLIDES[i]
  const finish = () => { native.set('introDone', true); done() }
  return (
    <div className="safe-top safe-bottom flex h-full flex-col px-6">
      <div className="flex items-center justify-between pt-12">
        <GlassBadge className="rise">{`${num(i + 1)} / ${num(SLIDES.length)}`}</GlassBadge>
        <button className="rise text-sm font-bold text-[var(--muted-foreground)]" onClick={(e) => turn(e.currentTarget, finish, 'top')}>{T('رد شدن', 'Skip')}</button>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center" key={i}>
        <div className="float">
          <div className="intro-tile rise flex size-40 items-center justify-center rounded-[46px]"><Icon i={s.icon} className="size-16 text-white drop-shadow-[0_6px_20px_rgba(0,0,0,.35)]" /></div>
        </div>
        <h2 className="rise d1 text-3xl font-black">{s.title}</h2>
        <p className="rise d2 max-w-xs text-base leading-8 text-[var(--muted-foreground)]">{s.text}</p>
      </div>
      <div className="flex flex-col items-center gap-6 pb-10">
        <div className="flex gap-2" dir="ltr">
          {SLIDES.map((_, k) => <span key={k} className={`h-2 rounded-full transition-all duration-500 ${k === i ? 'w-8 bg-[#4fd68b]' : 'w-2 bg-white/30'}`} />)}
        </div>
        {i < SLIDES.length - 1 ? (
          <GlassButton size="lg" className="min-w-48" onClick={() => { native.haptic('tick'); setI(i + 1) }}>{T('بعدی', 'Next')}</GlassButton>
        ) : (
          <GlassActionButton size="lg" material="tinted" className="bg-gradient-to-r from-[#22a862] to-[#2fbf71] text-white"
            pendingLabel={T('آماده‌سازی', 'Getting ready')} successLabel={T('بزن بریم', 'Here we go')}
            onAction={() => new Promise((r) => setTimeout(r, 450))}
            sweep={{ from: 'center', colors: BLUE, change: finish }}>
            {T('شروع کنیم', 'Get started')}
          </GlassActionButton>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────── the panel version this app needs ───────────────────────────────
/** The app talks only to Cmail 3.3.0 or newer: older panels lack the endpoints it relies on. */
export const MIN_PANEL = '3.3.0'
const PANEL_RELEASES = 'https://github.com/Erfan-8910/Cmail/releases/latest'
function panelOk(v?: string): boolean {
  const m = String(v || '').match(/(\d+)\.(\d+)(?:\.(\d+))?/)
  if (!m) return false
  const a = [+m[1], +m[2], +(m[3] || 0)], b = MIN_PANEL.split('.').map(Number)
  for (let i = 0; i < 3; i++) { if (a[i] !== b[i]) return a[i] > b[i] }
  return true
}
const oldText = (v?: string) => v
  ? T(`این پنل نسخه ${num(v)} است. اپ Cmail فقط با پنل ${num(MIN_PANEL)} یا جدیدتر کار می‌کند؛ اول پنلت را به‌روز کن.`, `This panel runs v${v}. The Cmail app works with panel ${MIN_PANEL} or newer, so update your panel first.`, `此面板版本为 v${v}。Cmail 应用仅支持 ${MIN_PANEL} 或更高版本的面板，请先更新面板。`)
  : T(`نسخه این پنل مشخص نیست. اپ Cmail به پنل ${num(MIN_PANEL)} یا جدیدتر نیاز دارد.`, `This panel does not report a version. The Cmail app needs panel ${MIN_PANEL} or newer.`, `此面板未提供版本号。Cmail 应用需要 ${MIN_PANEL} 或更高版本的面板。`)

// ─────────────────────────────── connect ───────────────────────────────
function Connect({ state, openGuide }: { state: AppState; openGuide: (el: Element) => void }) {
  const [mode, setMode] = useState<'have' | 'need'>('have')
  const [url, setUrl] = useState(state.url.replace(/^https?:\/\//, ''))
  const [err, setErr] = useState('')
  const [live, setLive] = useState<'idle' | 'checking' | { ok: true; version?: string; name?: string } | { ok: false; why: string }>('idle')
  const probe = useRef<Probe | null>(null)
  const why = (p: Probe) => p.error === 'not_cmail' ? T('این آدرس جواب داد، ولی Cmail نیست.', 'That address answered, but it is not Cmail.') : p.error === 'timeout' ? T('سرور جواب نداد. اینترنت یا آدرس را چک کن.', 'No answer. Check the address or your connection.') : p.error === 'DNS' ? T('چنین آدرسی پیدا نشد.', 'No such address.') : p.error === 'SSL' ? T('گواهی امنیتی این آدرس معتبر نیست.', 'This address has an invalid certificate.') : T('وصل نشد: ', 'Could not connect: ') + (p.error ?? '?')

  // the address is checked while you type: the app connects only to a real Cmail
  useEffect(() => {
    probe.current = null
    const u = normalizeUrl(url)
    if (!u) { setLive('idle'); return }
    setLive('checking')
    let gone = false
    const tm = setTimeout(async () => {
      const p = await native.probe(u)
      if (gone) return
      if (p.ok && !panelOk(p.setup?.version)) { setLive({ ok: false, why: oldText(p.setup?.version) }); native.haptic('heavy') }
      else if (p.ok) { probe.current = p; setLive({ ok: true, version: p.setup?.version, name: p.setup?.app_name }); native.haptic('tick') }
      else setLive({ ok: false, why: why(p) })
    }, 700)
    return () => { gone = true; clearTimeout(tm) }
  }, [url])

  const connect = async () => {
    setErr('')
    const u = normalizeUrl(url)
    if (!u) { setErr(T('آدرس درست نیست؛ مثل cmail.name.workers.dev', 'Not a valid address — like cmail.name.workers.dev')); native.haptic('heavy'); throw new Error('bad') }
    const p = probe.current ?? await native.probe(u)
    if (!p.ok) { setErr(why(p)); native.haptic('heavy'); throw new Error('fail') }
    if (!panelOk(p.setup?.version)) { setErr(oldText(p.setup?.version)); native.haptic('heavy'); throw new Error('old') }
    native.set('url', p.url ?? u)
    native.haptic('ok')
  }

  return (
    <div className="safe-top safe-bottom scroll flex h-full flex-col gap-6 px-6 pb-10">
      <div className="flex flex-col items-center gap-3 pt-14 text-center">
        <div className="rise"><Mark size={80} /></div>
        <h2 className="rise d1 text-2xl font-black">{T('وصل شدن به پنل', 'Connect your panel')}</h2>
        <p className="rise d2 text-sm leading-7 text-[var(--muted-foreground)]">{T('Cmail روی Cloudflare خودت اجرا می‌شود. آدرس پنلت را بده، یا همین حالا یکی رایگان بساز.', 'Cmail runs on your own Cloudflare. Enter your panel address, or make one for free now.')}</p>
      </div>
      <div className="rise d3 flex justify-center">
        <GlassTabs aria-label="mode" size="lg" value={mode} onValueChange={(v) => { native.haptic('tick'); setMode(v) }}
          options={[{ value: 'have', label: T('پنل دارم', 'I have one'), icon: <Icon i={Link01Icon} /> }, { value: 'need', label: T('سرور ندارم', 'I need one'), icon: <Icon i={Rocket01Icon} /> }]} />
      </div>
      {mode === 'have' ? (
        <GCard animated className="rise d4 flex flex-col gap-4 p-5" key="have">
          <Field label={T('آدرس پنل Cmail', 'Cmail panel address')} value={url} onChange={setUrl} placeholder="cmail.yourname.workers.dev" dir="ltr" start="https://" inputMode="url" />
          {live !== 'idle' && (
            <div className={`flex items-center gap-2 rounded-2xl px-3 py-2.5 text-[13px] leading-6 ${live === 'checking' ? 'bg-white/10' : (live as any).ok ? 'bg-[#30d158]/18 text-[#8ef0a8]' : 'bg-[#ff453a]/18 text-[#ff8a80]'}`}>
              {live === 'checking' ? <><Spinner className="size-4" />{T('در حال شناسایی Cmail…', 'Looking for Cmail…')}</>
                : (live as any).ok ? <><Icon i={CheckmarkCircle02Icon} className="size-5 shrink-0" /><span>{T('Cmail شناسایی شد', 'Cmail found')}{(live as any).version ? ` · v${num((live as any).version)}` : ''}{(live as any).name && (live as any).name !== 'Cmail' ? ` · ${(live as any).name}` : ''}</span></>
                  : <><Icon i={Cancel01Icon} className="size-5 shrink-0" /><span>{(live as any).why}</span></>}
            </div>
          )}
          {err && <p className="rise text-sm leading-6 text-[#ff6961]">{err}</p>}
          <div className="flex justify-center pt-1">
            <GlassActionButton size="lg" material="tinted" className="bg-gradient-to-r from-[#22a862] to-[#2fbf71] text-white data-[state=success]:bg-[#30d158] data-[state=success]:text-neutral-950"
              pendingLabel={T('در حال بررسی', 'Checking')} successLabel={T('وصل شد', 'Connected')} errorLabel={T('دوباره امتحان کن', 'Try again')}
              onAction={connect}
              sweep={{ from: 'center', colors: GREEN, change: () => native.enterPanel() }}>
              {T('اتصال', 'Connect')}
            </GlassActionButton>
          </div>
          <button className="text-center text-xs text-[var(--muted-foreground)] underline underline-offset-4" onClick={(e) => openGuide(e.currentTarget)}>
            {T('آدرس پنلم را از کجا پیدا کنم؟', 'Where do I find my panel address?')}
          </button>
        </GCard>
      ) : (
        <GCard className="rise d4 flex flex-col gap-4 rounded-[32px] p-5" key="need">
          <div className="flex items-center gap-3">
            <Icon i={CloudIcon} className="size-9 text-[#7fd8ff]" />
            <div>
              <p className="font-bold">{T('رایگان، حدود ۲ دقیقه', 'Free, about 2 minutes')}</p>
              <p className="text-xs text-[var(--muted-foreground)]">{T('یک حساب Cloudflare و یک حساب GitHub لازم است.', 'You need a Cloudflare and a GitHub account.')}</p>
            </div>
          </div>
          <p className="text-sm leading-7">{T('با دکمه‌ی Deploy، خود Cloudflare همه‌چیز را می‌سازد. بعد آدرس پنل را این‌جا بزن.', 'The Deploy button has Cloudflare build everything. Then enter the panel address here.')}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <GlassButton size="lg" material="tinted" className="bg-[#f38020] text-white" onClick={() => native.external('https://deploy.workers.cloudflare.com/?url=https://github.com/Erfan-8910/Cmail')}>
              <Icon i={Rocket01Icon} /> Deploy to Cloudflare
            </GlassButton>
            <GlassButton size="lg" onClick={(e: any) => openGuide(e.currentTarget)}><Icon i={BookOpen01Icon} /> {T('راهنمای قدم‌به‌قدم', 'Step-by-step guide')}</GlassButton>
          </div>
        </GCard>
      )}
    </div>
  )
}

// ─────────────────────────────── guide ───────────────────────────────
type Step = { t: string; b: ReactNode; link?: { label: string; url: string } }
export function Guide({ back, onHave }: { back: (el: Element) => void; onHave?: (el: Element) => void }) {
  const [tab, setTab] = useState<'fast' | 'manual'>('fast')
  const fast: Step[] = [
    { t: T('حساب Cloudflare بساز', 'Create a Cloudflare account'), b: T('پلن رایگان کاملاً کافی است: Workers، دیتابیس D1، Email Routing و کرون همه داخلش هست.', 'The free plan is plenty: Workers, D1, Email Routing and cron are all included.'), link: { label: T('ثبت‌نام Cloudflare', 'Cloudflare sign-up'), url: 'https://dash.cloudflare.com/sign-up' } },
    { t: T('حساب GitHub داشته باش', 'Have a GitHub account'), b: T('دکمه‌ی Deploy یک کپی از Cmail داخل GitHub خودت می‌سازد تا هر وقت خواستی آپدیتش کنی.', 'The Deploy button puts a copy of Cmail in your GitHub so you can update it any time.'), link: { label: T('ثبت‌نام GitHub', 'GitHub sign-up'), url: 'https://github.com/signup' } },
    { t: T('دکمه‌ی Deploy را بزن', 'Press Deploy'), b: T('وارد Cloudflare شو، GitHub را وصل کن، اسم Worker را بگذار (مثلاً cmail) و Create and deploy را بزن. صبر کن تا مرحله‌ی Deploy سبز شود؛ حدود یک دقیقه.', 'Sign in to Cloudflare, connect GitHub, name the Worker (say cmail) and press Create and deploy. Wait about a minute for the Deploy step to turn green.'), link: { label: 'Deploy to Cloudflare', url: 'https://deploy.workers.cloudflare.com/?url=https://github.com/Erfan-8910/Cmail' } },
    { t: T('آدرس پنل را بردار', 'Grab the panel address'), b: <>{T('بعد از سبز شدن، Cloudflare آدرس را نشان می‌دهد؛ شکلش این است: ', 'Once green, Cloudflare shows the address, shaped like ')}<code className="text-[#7fd8ff]">cmail.NAME.workers.dev</code>{T('. اگر گمش کردی: داشبورد ← Workers & Pages ← روی cmail بزن ← Domains & Routes یا دکمه‌ی Visit.', '. Lost it? Dashboard → Workers & Pages → cmail → Domains & Routes, or the Visit button.')}</>, link: { label: 'Workers & Pages', url: 'https://dash.cloudflare.com/?to=/:account/workers-and-pages' } },
    { t: T('آدرس را در اپ بزن', 'Enter it in the app'), b: T('اگر راه‌اندازی کامل نباشد، اپ خودش صفحه‌ی تکمیل را باز می‌کند: ساخت جدول‌ها، حساب مدیر و وصل کردن دامنه.', 'If setup is not finished, the app opens the setup steps itself: tables, the admin account and your domain.') },
    { t: T('دامنه برای دریافت ایمیل', 'A domain to receive mail'), b: T('برای گرفتن ایمیل یک دامنه روی همان حساب Cloudflare لازم است. ویزارد داخل اپ Email Routing را قدم‌به‌قدم جلو می‌برد. ارسال اختیاری است.', 'To receive mail you need a domain on the same Cloudflare account. The in-app wizard walks you through Email Routing. Sending is optional.') },
  ]
  const manual: Step[] = [
    { t: T('دیتابیس بساز', 'Create the database'), b: <>{T('داشبورد ← Storage & Databases ← D1 ← Create، با نام ', 'Dashboard → Storage & Databases → D1 → Create, named ')}<code>cmail-db</code></>, link: { label: 'Cloudflare', url: 'https://dash.cloudflare.com' } },
    { t: T('Worker بساز', 'Create the Worker'), b: <>{T('Workers & Pages ← Create ← Create Worker با نام ', 'Workers & Pages → Create → Create Worker named ')}<code>cmail</code>{T(' و یک بار Deploy کن.', ', and deploy it once.')}</> },
    { t: T('کد را جای‌گذاری کن', 'Paste the code'), b: <>{T('Edit code، کد پیش‌فرض را پاک کن، محتوای کامل ', 'Edit code, clear the default, paste the whole ')}<code>worker.js</code>{T(' را بگذار و Deploy بزن.', ' and deploy.')}</>, link: { label: 'worker.js', url: 'https://github.com/Erfan-8910/Cmail/releases/download/v3.3.3/worker.js' } },
    { t: T('Binding دیتابیس', 'Bind the database'), b: <>Settings ← Bindings ← D1: <code>DB</code> → <code>cmail-db</code>. {T('پیشنهاد: Secret به اسم ', 'Tip: add a Secret named ')}<code>APP_SECRET</code>{T(' با یک رشته‌ی تصادفی بلند.', ' with a long random value.')}</> },
    { t: T('کرون پاک‌سازی', 'Cleanup cron'), b: <>Settings ← Trigger Events ← Cron: <code>17 * * * *</code></> },
    { t: T('آدرس را بردار', 'Grab the address'), b: T('آدرس Worker زیر Domains & Routes است (مثل cmail.NAME.workers.dev).', 'The Worker address is under Domains & Routes (like cmail.NAME.workers.dev).') },
  ]
  const steps = tab === 'fast' ? fast : manual
  return (
    <div className="safe-top scroll flex h-full flex-col gap-5 px-5 pb-36">
      <div className="flex items-center gap-3 pt-12">
        <GlassButton size="md" aria-label="back" onClick={(e: any) => back(e.currentTarget)}><Icon i={ArrowLeft01Icon} className={lang() === 'fa' ? 'rotate-180' : ''} /></GlassButton>
        <h2 className="rise text-2xl font-black">{T('راهنمای راه‌اندازی', 'Setup guide')}</h2>
      </div>
      <p className="rise d1 text-sm leading-7 text-[var(--muted-foreground)]">{T('سرور لازم نیست. Cmail کامل روی حساب رایگان Cloudflare اجرا می‌شود.', 'No server needed. Cmail runs entirely on a free Cloudflare account.')}</p>
      <div className="rise d2 flex justify-center">
        <GlassTabs aria-label="way" size="lg" value={tab} onValueChange={(v) => { native.haptic('tick'); setTab(v) }}
          options={[{ value: 'fast', label: T('یک کلیک', 'One click') }, { value: 'manual', label: T('دستی', 'By hand') }]} />
      </div>
      <div className="flex flex-col gap-3" key={tab}>
        {steps.map((s, k) => (
          <GCard key={k} className={`rise d${Math.min(6, k + 1)} flex gap-4 rounded-[28px] p-4`}>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2f6bff] to-[#7a3dff] text-base font-black text-white">{num(k + 1)}</div>
            <div className="flex flex-1 flex-col gap-2">
              <p className="font-bold">{s.t}</p>
              <div className="text-sm leading-7 text-[var(--muted-foreground)]">{s.b}</div>
              {s.link && <div><GlassButton size="sm" onClick={() => native.external(s.link!.url)}><Icon i={LinkSquare02Icon} /> {s.link.label}</GlassButton></div>}
            </div>
          </GCard>
        ))}
      </div>
      <GCard className="rise flex items-start gap-3 rounded-[28px] p-4">
        <Icon i={Alert02Icon} className="mt-1 size-5 shrink-0 text-amber-300" />
        <p className="text-sm leading-7">{T('اگر آدرس workers.dev روی اینترنتت باز نشد، در تنظیمات Worker یک Custom Domain وصل کن و همان را در اپ بزن.', 'If workers.dev does not open on your network, attach a Custom Domain to the Worker and use that.')}</p>
      </GCard>
      {onHave && (
        <div className="flex justify-center pt-2">
          <GlassActionButton size="lg" material="tinted" className="bg-gradient-to-r from-[#22a862] to-[#2fbf71] text-white" onAction={() => new Promise((r) => setTimeout(r, 300))}
            successLabel={T('بریم', 'Go')} sweep={{ from: 'center', colors: BLUE, change: () => onHave(document.body) }}>
            {T('آدرس را دارم', 'I have the address')}
          </GlassActionButton>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────── setup (on the panel) ───────────────────────────────
function Setup({ status, reload, onDone }: { status: Probe['setup']; reload: () => void; onDone: (u?: User) => void }) {
  const tables = !!status?.tables
  const admin = !!status?.admin_created
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const step = !tables ? 0 : !admin ? 1 : 2
  const steps = [T('دیتابیس', 'Database'), T('حساب مدیر', 'Admin'), T('دامنه', 'Domain')]

  const makeTables = async () => {
    setErr('')
    try { await api.post('/api/setup/init').catch(async (e) => { if (e.code === 'already_setup') return; await api.post('/api/setup/tables/missing') }); native.haptic('ok'); reload() }
    catch (e: any) { setErr(errText(e.code, T)); native.haptic('heavy'); throw e }
  }
  const makeAdmin = async () => {
    setErr('')
    try { const r = await api.post('/api/setup/admin', { username: user.trim(), password: pass }); native.haptic('ok'); return r.user }
    catch (e: any) { setErr(errText(e.code, T)); native.haptic('heavy'); throw e }
  }

  return (
    <div className="safe-top scroll flex h-full flex-col gap-5 px-5 pb-16">
      <div className="flex flex-col items-center gap-2 pt-14 text-center">
        <div className="rise"><Mark size={70} /></div>
        <h2 className="rise d1 text-2xl font-black">{T('تکمیل راه‌اندازی', 'Finish setup')}</h2>
        <p className="rise d2 text-sm text-[var(--muted-foreground)]">{T('چند قدم کوتاه تا صندوق شخصی‌ات.', 'A few short steps to your own inbox.')}</p>
      </div>
      <div className="rise d2 flex items-center justify-center gap-2">
        {steps.map((s, k) => (
          <div key={k} className="flex items-center gap-2">
            <span className={`flex size-8 items-center justify-center rounded-full text-sm font-black transition-all ${k < step ? 'bg-[#30d158] text-neutral-950' : k === step ? 'bg-white text-neutral-900 shadow-[0_0_24px_rgba(255,255,255,.5)]' : 'bg-white/15'}`}>{k < step ? '✓' : num(k + 1)}</span>
            <span className={`text-xs font-bold ${k === step ? '' : 'opacity-50'}`}>{s}</span>
            {k < 2 && <span className="h-px w-5 bg-current opacity-25" />}
          </div>
        ))}
      </div>

      {step === 0 && (
        <GCard className="rise d3 flex flex-col items-center gap-4 rounded-[32px] p-6 text-center" key="t">
          <Icon i={ServerStack01Icon} className="size-12 text-[#7fd8ff]" />
          <p className="font-bold">{T('جدول‌های دیتابیس هنوز ساخته نشده‌اند', 'The database tables are not created yet')}</p>
          <p className="text-sm leading-7 text-[var(--muted-foreground)]">{T('با یک دکمه همه‌ی جدول‌ها ساخته می‌شوند. اگر Binding دیتابیس (DB) را وصل نکرده‌ای، اول آن را در داشبورد Cloudflare وصل کن.', 'One press creates every table. If the DB binding is not attached yet, attach it in the Cloudflare dashboard first.')}</p>
          {err && <p className="text-sm text-[#ff6961]">{err}</p>}
          <GlassActionButton size="lg" material="tinted" className="bg-gradient-to-r from-[#22a862] to-[#2fbf71] text-white" pendingLabel={T('در حال ساخت', 'Creating')} successLabel={T('ساخته شد', 'Created')} errorLabel={T('دوباره', 'Again')} onAction={makeTables}>
            {T('ساخت جدول‌ها', 'Create tables')}
          </GlassActionButton>
        </GCard>
      )}

      {step === 1 && (
        <GCard className="rise d3 flex flex-col gap-4 rounded-[32px] p-6" key="a">
          <div className="flex items-center gap-3"><Icon i={UserIcon} className="size-8 text-[#c08bff]" /><p className="font-bold">{T('حساب مدیر را بساز', 'Create the admin account')}</p></div>
          <p className="text-sm leading-7 text-[var(--muted-foreground)]">{T('از این به بعد با همین نام کاربری و رمز وارد می‌شوی.', 'You will sign in with these from now on.')}</p>
          <Field label={T('نام کاربری', 'Username')} value={user} onChange={setUser} dir="ltr" placeholder="admin" />
          <Field label={T('رمز عبور', 'Password')} value={pass} onChange={setPass} dir="ltr" type="password" placeholder="••••••••" />
          <p className="text-xs text-[var(--muted-foreground)]">{T('حداقل ۸ کاراکتر، با حرف و عدد.', 'At least 8 characters, with a letter and a digit.')}</p>
          {err && <p className="text-sm text-[#ff6961]">{err}</p>}
          <div className="flex justify-center">
            <GlassActionButton size="lg" material="tinted" className="bg-[#7a3dff] text-white data-[state=success]:bg-[#30d158] data-[state=success]:text-neutral-950"
              pendingLabel={T('در حال ساخت', 'Creating')} successLabel={T('آماده', 'Ready')} errorLabel={T('دوباره', 'Again')}
              onAction={async () => { const u = await makeAdmin(); setBusy(true); (window as any).__newUser = u }}
              sweep={{ from: 'center', colors: VIOLET, change: () => reload() }}>
              {T('ساخت حساب', 'Create account')}
            </GlassActionButton>
          </div>
        </GCard>
      )}

      {step === 2 && <DomainWizard onDone={() => onDone()} />}
      {busy && <div className="flex justify-center"><Spinner /></div>}
    </div>
  )
}

/** Connect a domain: add it, route its catch-all to the Worker, prove a letter arrives. */
export function DomainWizard({ onDone, onClose }: { onDone: () => void; onClose?: () => void }) {
  const [name, setName] = useState('')
  const [dom, setDom] = useState<{ id: string; name: string } | null>(null)
  const [stage, setStage] = useState<1 | 2 | 3>(1)
  const [verifyAddr, setVerifyAddr] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    // pick up a draft left halfway
    api.get('/api/addresses/domains').then((r) => {
      const d = (r.domains ?? []).find((x: any) => x.status === 'draft' || x.status === 'verifying')
      if (d) { setDom({ id: d.id, name: d.name }); setName(d.name); if (d.status === 'verifying') api.post(`/api/addresses/domains/${d.id}/wizard`, { action: 'resume' }).then((w) => { if (w.verify_address) { setVerifyAddr(w.verify_address); setStage(3) } else setStage(2) }).catch(() => {}); else setStage(2) }
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (stage !== 3 || !dom) return
    const t = setInterval(async () => {
      try {
        const r = await api.get(`/api/addresses/domains/${dom.id}/verify`)
        if (r.domain?.status === 'verified') { clearInterval(t); native.haptic('ok'); toast(T('دامنه تأیید شد!', 'Domain verified!'), { description: T('نامه‌ها واقعاً به همین‌جا می‌رسند.', 'Mail really lands here.') }); onDone() }
      } catch { /* keep polling */ }
    }, 4000)
    return () => clearInterval(t)
  }, [stage, dom])

  const add = async () => {
    setErr('')
    try {
      const r = await api.post('/api/addresses/domains', { name: name.trim().toLowerCase(), catch_all: true })
      setDom({ id: r.domain.id, name: r.domain.name }); native.haptic('ok')
    } catch (e: any) { setErr(errText(e.code, T)); native.haptic('heavy'); throw e }
  }
  const connected = async () => {
    setErr('')
    try { const r = await api.post(`/api/addresses/domains/${dom!.id}/wizard`, { action: 'connect' }); setVerifyAddr(r.verify_address); native.haptic('ok') }
    catch (e: any) { setErr(errText(e.code, T)); throw e }
  }
  const skip = async () => {
    try { await api.post(`/api/addresses/domains/${dom!.id}/wizard`, { action: 'skip', confirm: true }); toast(T('دامنه بدون صحت‌سنجی فعال شد', 'Domain enabled without verification')); onDone() }
    catch (e: any) { setErr(errText(e.code, T)) }
  }

  return (
    <GCard className="rise d3 flex flex-col gap-4 rounded-[32px] p-6" key={stage}>
      <div className="flex items-center gap-3"><Icon i={Globe02Icon} className="size-8 text-[#7fd8ff]" /><p className="flex-1 font-bold">{T('وصل کردن دامنه', 'Connect a domain')}</p>{onClose && <button className="text-sm opacity-60" onClick={onClose}>{T('بستن', 'Close')}</button>}</div>
      {stage === 1 && (
        <>
          <p className="text-sm leading-7 text-[var(--muted-foreground)]">{T('دامنه‌ای که روی همین حساب Cloudflare داری را بنویس.', 'Type a domain that lives on this same Cloudflare account.')}</p>
          <Field value={name} onChange={setName} dir="ltr" placeholder="example.com" />
          {err && <p className="text-sm text-[#ff6961]">{err}</p>}
          <div className="flex justify-center">
            <GlassActionButton size="lg" material="tinted" className="bg-gradient-to-r from-[#22a862] to-[#2fbf71] text-white" pendingLabel={T('ثبت', 'Saving')} successLabel={T('ثبت شد', 'Saved')} errorLabel={T('دوباره', 'Again')}
              onAction={add} sweep={{ from: 'center', colors: BLUE, change: () => setStage(2) }}>{T('ادامه', 'Continue')}</GlassActionButton>
          </div>
        </>
      )}
      {stage === 2 && (
        <>
          <p className="text-sm font-bold">{T('مقصد: ', 'Destination: ')}<span dir="ltr" className="text-[#7fd8ff]">{dom?.name}</span></p>
          {[T('به داشبورد Cloudflare برو و دامنه را انتخاب کن.', 'Open the Cloudflare dashboard and pick this domain.'),
            T('از منوی Email، گزینه‌ی Email Routing را فعال کن؛ رکوردهای MX را خودش اضافه می‌کند.', 'In its Email menu, enable Email Routing — the MX records are added for you.'),
            T('در Routing ← Catch-all address، اقدام را Send to Worker بگذار و ورکر Cmail را انتخاب کن.', 'Under Routing → Catch-all address, set the action to Send to Worker and pick your Cmail worker.'),
            T('ذخیره کن. از این لحظه هر نامه به هر آدرسی از این دامنه به همین‌جا می‌رسد.', 'Save. From now on every letter to any address on this domain lands here.')].map((s, k) => (
            <div key={k} className="flex gap-3 text-sm leading-7"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-black">{num(k + 1)}</span><span>{s}</span></div>
          ))}
          <GlassButton size="sm" onClick={() => native.external('https://dash.cloudflare.com')}><Icon i={LinkSquare02Icon} /> {T('باز کردن داشبورد', 'Open dashboard')}</GlassButton>
          {err && <p className="text-sm text-[#ff6961]">{err}</p>}
          <div className="flex justify-center">
            <GlassActionButton size="lg" material="tinted" className="bg-gradient-to-r from-[#22a862] to-[#2fbf71] text-white" pendingLabel={T('صبر کن', 'One moment')} successLabel={T('عالی', 'Great')}
              onAction={connected} sweep={{ from: 'center', colors: GREEN, change: () => setStage(3) }}>{T('وصل کردم', 'I connected it')}</GlassActionButton>
          </div>
        </>
      )}
      {stage === 3 && (
        <>
          <p className="text-sm leading-7">{T('از هر صندوق ایمیل دیگری که داری یک نامه به این آدرس بفرست؛ موضوع و متن مهم نیست:', 'From any other mailbox you have, send a letter to this address. Subject and text do not matter:')}</p>
          <button dir="ltr" className="field-glass flex items-center justify-between gap-2 rounded-2xl px-4 py-3 font-mono text-sm" onClick={() => { native.copy(verifyAddr); toast(T('کپی شد', 'Copied')) }}>
            <span className="truncate">{verifyAddr}</span><Icon i={Copy01Icon} className="size-4 shrink-0" />
          </button>
          <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]"><Spinner className="size-4" /> {T('هر ۴ ثانیه خودکار بررسی می‌کنیم…', 'Checking every 4 seconds…')}</div>
          <div className="flex flex-wrap justify-center gap-3">
            <GlassButton size="sm" onClick={() => api.post(`/api/addresses/domains/${dom!.id}/wizard`, { action: 'resume' }).then((w) => w.verify_address && setVerifyAddr(w.verify_address)).catch(() => {})}><Icon i={Refresh01Icon} /> {T('کد تازه', 'New code')}</GlassButton>
            <GlassButton size="sm" onClick={skip}>{T('رد کردن صحت‌سنجی', 'Skip verification')}</GlassButton>
          </div>
        </>
      )}
    </GCard>
  )
}

// ─────────────────────────────── sign in ───────────────────────────────
/** Two doors, like the web panel: the owner's account, and the shared (guest) access an admin handed out. */
function Login({ onIn, appName }: { onIn: (u: User, suspended?: boolean) => void; appName: string }) {
  const [door, setDoor] = useState<'account' | 'share'>('account')
  const [user, setUser] = useState('')
  const [pass, setPass] = useState('')
  const [code, setCode] = useState('')
  const [pending, setPending] = useState('')
  const [err, setErr] = useState('')
  const [forgot, setForgot] = useState(false)
  const got = useRef<{ u: User; suspended?: boolean } | null>(null)
  const guest = door === 'share'

  const go = async () => {
    setErr('')
    try {
      if (pending) {
        const r = await api.post('/api/auth/login/totp', { pending, code: code.trim() })
        got.current = { u: r.user }
      } else {
        if (guest && !user.trim()) { setErr(t('shareLoginSub')); throw Object.assign(new Error('empty'), { soft: true }) }
        const r = await api.post('/api/auth/login', { username: user.trim(), password: pass })
        if (r.totp_required) { setPending(r.pending); native.haptic('tick'); throw Object.assign(new Error('totp'), { soft: true }) }
        got.current = { u: r.user, suspended: !!r.suspended }
        // the credential may carry a welcome note from its admin — the guest reads it the second it lands
        if (r.user?.role === 'share' && r.user?.share?.note) setTimeout(() => toast(t('guestNoteFrom'), { description: r.user.share.note, duration: 7000 } as any), 900)
      }
      native.haptic('ok')
    } catch (e: any) {
      if (!e.soft) {
        setErr(e.code === 'device_limit' ? t('deviceLimit') + (e.data?.max_devices ? ` (${num(e.data.max_devices)})` : '') : errText(e.code, T))
        native.haptic('heavy')
      }
      throw e
    }
  }
  const switchDoor = (d: 'account' | 'share') => { if (d === door) return; native.haptic('tick'); setDoor(d); setErr(''); setPending(''); setCode('') }

  return (
    <div className="safe-top safe-bottom scroll flex h-full flex-col justify-center gap-5 px-6 pb-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="rise">{guest && !pending ? <div className="halo" style={{ width: 120, height: 120 }}><span className="halo-ring" /><div className="guest-sigil"><Icon i={UserGroupIcon} className="size-8" /></div></div> : <Mark size={88} />}</div>
        <h2 className="rise d1 text-3xl font-black">{pending ? T('ورود دومرحله‌ای', 'Two-step sign-in') : guest ? t('shareLoginTitle') : T('ورود به ', 'Sign in to ') + appName}</h2>
        <p className="rise d2 max-w-xs text-sm leading-6 text-[var(--muted-foreground)]" dir={guest ? 'auto' : 'ltr'}>{guest && !pending ? t('shareLoginSub') : native.state().url.replace(/^https?:\/\//, '')}</p>
      </div>
      {!pending && (
        <div className="rise d2 door-seg mx-auto w-full max-w-sm" role="tablist">
          <button role="tab" aria-selected={!guest} className={!guest ? 'is-on' : ''} onClick={() => switchDoor('account')}><Icon i={UserIcon} className="size-4" />{t('loginTabAccount')}</button>
          <button role="tab" aria-selected={guest} className={guest ? 'is-on is-guest' : ''} onClick={() => switchDoor('share')}><Icon i={UserGroupIcon} className="size-4" />{t('loginTabShare')}</button>
        </div>
      )}
      <GCard className="rise d3 flex flex-col gap-4 rounded-[32px] p-5" key={pending ? 'otp' : door}>
        {pending ? (
          <>
            <div className="flex flex-col items-center gap-2 text-center"><ShieldMark on={false} size={84} />
              <p className="text-sm leading-7 text-[var(--muted-foreground)]">{T('کد ۶ رقمی برنامه‌ی Authenticator را بزن. حلقه، ۳۰ ثانیه‌ی هر کد را نشان می‌دهد.', 'Enter the 6-digit code from your authenticator. The ring counts each code’s 30 seconds.')}</p></div>
            <OtpInput value={code} onChange={setCode} autoFocus error={!!err} />
            <button className="text-xs text-[var(--muted-foreground)] underline-offset-4 hover:underline" onClick={() => { setPending(''); setCode(''); setErr('') }}>{T('بازگشت به رمز', 'Back to password')}</button>
          </>
        ) : (
          <>
            <Field label={T('نام کاربری', 'Username')} value={user} onChange={setUser} dir="ltr" placeholder={guest ? 'guest-xxxxx' : undefined} start={<Icon i={UserIcon} className="size-4" />} />
            <Field label={T('رمز عبور', 'Password')} value={pass} onChange={setPass} dir="ltr" type="password" start={<Icon i={LockPasswordIcon} className="size-4" />} />
          </>
        )}
        {err && <p className="rise text-sm leading-6 text-[#ff6961]">{err}</p>}
        <div className="flex justify-center pt-1">
          <GlassActionButton size="lg" material="tinted" className={`${guest && !pending ? 'bg-gradient-to-r from-[#3b82f6] to-[#6366f1]' : 'bg-gradient-to-r from-[#22a862] to-[#2fbf71]'} text-white data-[state=success]:bg-[#30d158] data-[state=success]:text-neutral-950`}
            resetKey={pending + door}
            pendingLabel={T('در حال ورود', 'Signing in')} successLabel={T('خوش آمدی', 'Welcome')} errorLabel={T('دوباره امتحان کن', 'Try again')}
            icon={<Icon i={guest && !pending ? UserGroupIcon : Mail01Icon} />}
            onAction={go}
            sweep={{ from: 'center', colors: guest ? BLUE : GREEN, change: () => got.current && onIn(got.current.u, got.current.suspended) }}>
            {pending ? T('تأیید', 'Verify') : guest ? t('shareLoginBtn') : T('ورود', 'Sign in')}
          </GlassActionButton>
        </div>
        {!pending && (guest
          ? <p className="flex items-start gap-2 text-[12px] leading-6 text-[var(--muted-foreground)]"><Icon i={Key01Icon} className="mt-1 size-4 shrink-0" />{t('shareLoginHint')}</p>
          : <button className="flex items-center justify-center gap-1.5 text-center text-[13px] font-bold text-[#2fbf71]" onClick={() => { native.haptic('tick'); setForgot(true) }}><Icon i={HelpCircleIcon} className="size-4" />{t('forgotPw')}</button>)}
        {guest && !pending && <button className="text-center text-[12px] text-[var(--muted-foreground)] underline underline-offset-4" onClick={() => setForgot(true)}>{t('guestLostPw')}</button>}
      </GCard>
      <button className="rise d4 text-center text-xs text-[var(--muted-foreground)] underline underline-offset-4" onClick={() => native.leavePanel()}>{T('عوض کردن آدرس پنل', 'Change panel address')}</button>
      <Recovery open={forgot} guest={guest} onClose={() => setForgot(false)} />
    </div>
  )
}

// ─────────────────────────────── forgot password ───────────────────────────────
// The panel is single-user and has no e-mail reset: its own recovery is the D1 console. Exactly like the web
// panel (v3.1.0+), a one-off password and its PBKDF2 hash are generated fresh, here on the phone, every time the
// guide opens — nothing reusable lives in the app, the repo or the docs.
const RND_POOL = 'abcdefghjkmnpqrstuvwxyz23456789'
const rndChars = (n: number) => { const a = crypto.getRandomValues(new Uint8Array(n)); return Array.from(a, (b) => RND_POOL[b % RND_POOL.length]).join('') }
const b64 = (u8: Uint8Array) => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s) }
export async function generateRecovery() {
  const password = `Rec-${rndChars(4)}-${rndChars(4)}-7${rndChars(3)}`
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 }, key, 256)
  const hash = `pbkdf2$100000$${b64(salt)}$${b64(new Uint8Array(bits))}`
  return { password, sql: `UPDATE users SET password_hash = '${hash}' WHERE role = 'admin';` }
}
function CodeLine({ text, busy }: { text: string; busy?: boolean }) {
  return (
    <div className="rec-code">
      <span className="min-w-0 flex-1 select-text">{busy ? <span className="inline-flex items-center gap-2"><Spinner className="size-3.5" />{t('recGenerating')}</span> : text}</span>
      {!busy && <button className="rounded-lg p-1 opacity-70 active:opacity-100" aria-label="copy" onClick={() => { native.copy(text); native.haptic('ok'); toast(t('copied')) }}><Icon i={Copy01Icon} className="size-4" /></button>}
    </div>
  )
}
function Recovery({ open, onClose, guest }: { open: boolean; onClose: () => void; guest: boolean }) {
  const [gen, setGen] = useState<{ password: string; sql: string } | null>(null)
  const [fail, setFail] = useState(false)
  const roll = () => { setGen(null); setFail(false); generateRecovery().then(setGen).catch(() => setFail(true)) }
  useEffect(() => { if (open && !guest) roll() }, [open, guest])
  const Step = ({ n, children }: { n: number; children: ReactNode }) => <div className="rec-step"><span className="rec-num">{num(n)}</span><div className="flex min-w-0 flex-1 flex-col gap-2 text-[13.5px] leading-7">{children}</div></div>
  return (
    <Sheet open={open} onClose={onClose} title={guest ? t('guestLostPw') : t('recoverTitle')}>
      {guest ? (
        <>
          <p className="text-[13.5px] leading-7 text-[var(--muted-foreground)]">{t('guestLostPwD')}</p>
          <div className="rec-warn"><Icon i={Alert02Icon} className="mt-1 size-4 shrink-0" /><span>{t('guestDeviceCapD')}</span></div>
          <Btn kind="primary" onClick={onClose}>{t('done')}</Btn>
        </>
      ) : (
        <>
          <p className="text-[13px] leading-7 text-[var(--muted-foreground)]">{t('loginHelpSub')}</p>
          <Step n={1}><span>{t('recStep1')}</span><div><Btn size="sm" onClick={() => native.external('https://dash.cloudflare.com/?to=/:account/workers/d1')}><Icon i={LinkSquare02Icon} className="size-4" />{t('recoverOpenD1')}</Btn></div></Step>
          <Step n={2}><span>{t('recStep2')}</span><CodeLine text="SELECT username FROM users;" /></Step>
          <Step n={3}><span>{t('recStep3')}</span>
            {fail ? <p className="text-[#ff6961]">{t('recGenFail')}</p> : <><CodeLine text={gen?.sql ?? ''} busy={!gen} /><span className="text-[12px] text-[var(--muted-foreground)]">{t('recoverTempPw')}</span><CodeLine text={gen?.password ?? ''} busy={!gen} /></>}
            <div><Btn size="sm" onClick={roll}><Icon i={Refresh01Icon} className="size-4" />{t('recoverAgain')}</Btn></div>
          </Step>
          <Step n={4}><span>{t('recStep4')}</span></Step>
          <div className="rec-warn"><Icon i={Shield01Icon} className="mt-1 size-4 shrink-0" /><span>{t('recWarn')}</span></div>
          <p className="text-[11.5px] leading-6 text-[var(--muted-foreground)]">{t('recoverQuoteTip')}</p>
          <Btn kind="primary" onClick={onClose}>{t('done')}</Btn>
        </>
      )}
    </Sheet>
  )
}

// ─────────────────────────────── gate: what the panel needs now ───────────────────────────────
function Gate() {
  const [phase, setPhase] = useState<'load' | 'down' | 'old' | 'setup' | 'login' | 'main'>('load')
  const [status, setStatus] = useState<Probe['setup']>()
  const [user, setUser] = useState<User | null>(null)
  const [err, setErr] = useState('')
  const [frozen0, setFrozen0] = useState(false)

  const check = async () => {
    setPhase('load'); setErr('')
    try {
      const s = await api.get('/api/setup/status')
      setStatus(s)
      if (!panelOk(s.version)) { setPhase('old'); return }
      if (!s.tables || !s.admin_created) { setPhase('setup'); return }
      try {
        const me = await api.get('/api/auth/me')
        setUser(me.user); setFrozen0(!!me.suspended)
        if (!s.domains_configured && me.user.role === 'admin') { setPhase('setup'); return }
        setPhase('main')
      } catch { setPhase('login') }
    } catch (e: any) { setErr(errText(e.code, T)); setPhase('down') }
  }
  useEffect(() => { check() }, [])
  useEffect(() => {
    const out = () => setPhase((p) => { if (p === 'main' && (window as any).__cmailGuest) toast(t('shareEnded')); return p === 'main' ? 'login' : p })
    window.addEventListener('cmail:signedout', out)
    return () => window.removeEventListener('cmail:signedout', out)
  }, [])

  if (phase === 'load') return <Loader />
  if (phase === 'down') return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
      <Logo size={80} />
      <p className="text-lg font-black">{T('پنل در دسترس نیست', 'The panel is unreachable')}</p>
      <p className="text-sm leading-7 text-[var(--muted-foreground)]">{err}</p>
      <div className="flex gap-3">
        <GlassButton size="lg" material="tinted" className="bg-gradient-to-r from-[#22a862] to-[#2fbf71] text-white" onClick={check}><Icon i={Refresh01Icon} /> {T('دوباره', 'Retry')}</GlassButton>
        <GlassButton size="lg" onClick={() => native.leavePanel()}>{T('تغییر آدرس', 'Change address')}</GlassButton>
      </div>
    </div>
  )
  if (phase === 'old') return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
      <Logo size={80} />
      <p className="text-lg font-black">{T('پنلت باید به‌روز شود', 'Your panel needs an update')}</p>
      <p className="text-sm leading-7 text-[var(--muted-foreground)]">{oldText(status?.version)}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <GlassButton size="lg" material="tinted" className="bg-gradient-to-r from-[#22a862] to-[#2fbf71] text-white" onClick={() => native.external(PANEL_RELEASES)}><Icon i={Rocket01Icon} /> {T('دریافت نسخه جدید', 'Get the update')}</GlassButton>
        <GlassButton size="lg" onClick={check}><Icon i={Refresh01Icon} /> {T('دوباره', 'Retry')}</GlassButton>
        <GlassButton size="lg" onClick={() => native.leavePanel()}>{T('تغییر آدرس', 'Change address')}</GlassButton>
      </div>
    </div>
  )
  if (phase === 'setup') return <Setup status={status} reload={check} onDone={() => check()} />
  if (phase === 'login') return <Login appName={status?.app_name || 'Cmail'} onIn={(u, sus) => { setUser(u); setFrozen0(!!sus); setPhase('main') }} />
  return <Main user={user!} status={status} frozen={frozen0} onSignedOut={() => setPhase('login')} />
}

// ─────────────────────────────── root ───────────────────────────────
export default function App() {
  const [state] = useState<AppState>(() => native.state())
  type S = 'splash' | 'lang' | 'intro' | 'connect' | 'guide' | 'panel'
  const [screen, setScreen] = useState<S>('splash')

  useEffect(() => {
    window.__onNative = (event, data) => {
      if (event === 'toast' && data) toast(data)
      if (event === 'back') window.dispatchEvent(new CustomEvent('cmail:back'))
    }
    const back = () => {
      setScreen((cur) => {
        if (cur === 'guide') return 'connect'
        if (cur === 'panel') { window.dispatchEvent(new CustomEvent('cmail:back-main')); return cur }
        native.exit(); return cur
      })
    }
    window.addEventListener('cmail:back', back)
    return () => window.removeEventListener('cmail:back', back)
  }, [])

  const [overlay, setOverlay] = useState(screen === 'splash')
  const afterSplash = () => {
    const s = native.state()
    if (!s.lang) return setScreen('lang')
    if (s.onPanelHost) return setScreen('panel')
    setScreen(!s.introDone ? 'intro' : 'connect')
  }

  return (
    <>
      <GlassStyles />
      <Aurora />
      <main className="h-full">
        {screen === 'lang' && <Language done={() => { const s = native.state(); setScreen(s.onPanelHost ? 'panel' : s.introDone ? 'connect' : 'intro') }} />}
        {screen === 'intro' && <Intro done={() => setScreen('connect')} />}
        {screen === 'connect' && <Connect state={state} openGuide={(el) => turn(el, () => setScreen('guide'), 'center', VIOLET)} />}
        {screen === 'guide' && <Guide back={(el) => turn(el, () => setScreen('connect'), 'center', VIOLET)} onHave={() => setScreen('connect')} />}
        {screen === 'panel' && <Gate />}
      </main>
      {overlay && <Splash onLeave={afterSplash} onGone={() => setOverlay(false)} quick={state.onPanelHost && !!state.lang} />}
      <GlassToaster toaster={toast} side="top" align="center" title="Cmail" labels={{ less: T('کمتر', 'Less'), clear: T('پاک کردن', 'Clear') }} />
    </>
  )
}
