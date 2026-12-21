import { useEffect, useState, type ReactNode } from 'react'
import { gsap } from 'gsap'
import {
  ArrowLeft01Icon, ArrowRight01Icon, ActivityIcon, PaintBoardIcon, Notification03Icon, Shield01Icon, UserGroupIcon, Settings02Icon,
  MailSend01Icon, Mail01Icon, SmartPhone01Icon, Refresh01Icon, Delete02Icon, Copy01Icon, PlusSignIcon, Logout01Icon, Link01Icon, ComputerIcon,
  Database01Icon, HardDriveIcon, Globe02Icon, InformationCircleIcon, BookOpen01Icon, Key01Icon, LockIcon, Dice, ViewIcon, Tick02Icon,
} from '@hugeicons/core-free-icons'
import { usePrefs, setPref, type Prefs, type SwipeAct, ACCENTS } from '../prefs'
import { clearPictures } from '../avatar'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { api } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { native, type AppState } from '../native'
import { useStore } from '../store'
import { Avatar, SenderAvatar, Btn, Chip, Confirm, Field, Icon, Line, NumIn, Sheet, Spinner, Tag, Toggle, copyText, num, size as fmtBytes, toast, lang, Seg, OtpInput, ShieldMark, setTheme, ThemeSwitch, useTheme } from '../ui'
import { timeAgo } from '../mail/MailPage'

type Sec = 'mail' | 'app' | 'health' | 'appearance' | 'notifications' | 'security' | 'share' | 'general' | 'sending'

export function Card({ title, sub, children, action }: { title?: ReactNode; sub?: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return (
    <section className="g-card mx-4 mb-3 rounded-[20px] px-4 py-2">
      {title && <div className="flex items-center gap-2 pt-2"><h3 className="flex-1 text-[15px] font-bold">{title}</h3>{action}</div>}
      {sub && <p className="pb-1 text-[12.5px] leading-6 text-[var(--muted)]">{sub}</p>}
      {children}
    </section>
  )
}

export function SettingsPage({ sub, setSub }: { sub: string; setSub: (s: string) => void }) {
  const S = useStore()
  const admin = S.isAdmin
  const items: [Sec, any, string, string][] = [
    ['app', SmartPhone01Icon, lang() === 'fa' ? 'برنامه‌ی اندروید' : 'Android app', lang() === 'fa' ? 'پوسته، اعلان نامه‌ی تازه، اتصال پنل' : 'Theme, new-mail alerts, panel link'],
    ...(admin ? [['health', ActivityIcon, t('health'), t('stDesc_health')]] as any : []),
    ['mail', Mail01Icon, lang() === 'fa' ? 'نامه‌ها و حساب‌ها' : 'Mail & accounts', lang() === 'fa' ? 'چیدمان فهرست، کشیدن نامه، صفحه‌ی نامه، صندوق شروع' : 'List layout, swipe actions, the letter page, start box'],
    ['appearance', PaintBoardIcon, t('appearance'), t('stDesc_appearance')],
    ['security', Shield01Icon, t('security'), t('stDesc_security')],
    ...(admin ? [['share', UserGroupIcon, t('shareTab'), t('stDesc_share')], ['general', Settings02Icon, t('general'), t('stDesc_general')], ['sending', MailSend01Icon, t('sending'), t('stDesc_sending')]] as any : []),
  ]
  const cur = items.find((x) => x[0] === sub)
  useEffect(() => { document.querySelector('[data-settings-scroll]')?.scrollTo({ top: 0 }) }, [sub])

  return (
    <div className="flex h-full flex-col">
      <div className="safe-top g-appbar flex shrink-0 items-center gap-1 px-1.5 pb-1">
        {cur ? <button className="g-icon" onClick={() => setSub('')}><Icon i={ArrowLeft01Icon} className={`size-[22px] ${lang() === 'fa' ? 'rotate-180' : ''}`} /></button>
          : <button className="g-icon" onClick={S.openDrawer}><Icon i={Settings02Icon} className="size-[22px]" /></button>}
        <h2 className="flex-1 truncate px-1 text-[20px] font-medium">{cur ? cur[2] : t('settingsTitle')}</h2>
      </div>
      <div data-settings-scroll className="scroll flex-1 overflow-y-auto pt-2 pb-36" key={sub || 'home'} ref={(el) => { if (el) gsap.fromTo(el, { opacity: 0, x: (lang() === 'fa' ? -1 : 1) * 16 }, { opacity: 1, x: 0, duration: 0.22, ease: 'power2.out', clearProps: 'transform' }) }}>
        {!cur && (
          <>
            <div className="st-hero on-dark mx-4 mb-4 flex items-center gap-3 rounded-[24px] p-4 text-white">
              <span className="rounded-full ring-2 ring-white/50"><Avatar name={S.user.display_name || S.user.username} size={52} /></span>
              <div className="min-w-0 flex-1"><b className="block truncate text-[17px]">{S.user.display_name || S.user.username}</b><span className="text-[12.5px] opacity-80">{admin ? t('roleAdmin') : S.isShare ? (lang() === 'fa' ? 'مهمان' : 'Guest') : t('roleMember')} · <span dir="ltr">@{S.user.username}</span></span></div>
              {!!S.user.totp_enabled && <Tag tone="ok">2FA</Tag>}
            </div>
            <div className="g-card mx-4 overflow-hidden rounded-[20px]">
              {items.map(([k, ic, title, desc]) => (
                <button key={k} data-st onClick={() => { native.haptic('tick'); setSub(k) }} className="g-item flex w-full items-center gap-3.5 border-b border-[var(--line)] px-4 py-3 text-start last:border-0">
                  <span className={`st-ic st-${k} flex size-10 shrink-0 items-center justify-center rounded-[13px] text-white`}><Icon i={ic} className="size-[20px]" /></span>
                  <div className="min-w-0 flex-1"><div className="text-[15.5px]">{title}</div><div className="line-clamp-2 text-[12.5px] leading-5 text-[var(--muted)]">{desc}</div></div>
                  <Icon i={ArrowRight01Icon} className={`size-4 opacity-40 ${lang() === 'fa' ? 'rotate-180' : ''}`} />
                </button>
              ))}
            </div>
            <div className="g-card mx-4 mt-3 overflow-hidden rounded-[20px]">
              {!S.isShare && <NavRow icon={Globe02Icon} label={t('navAddresses')} onClick={() => S.go('addresses')} />}
              {admin && <NavRow icon={Database01Icon} label={t('navDomains')} onClick={() => S.go('domains')} />}
              <NavRow icon={InformationCircleIcon} label={t('navAbout')} onClick={() => S.go('about')} />
              <NavRow icon={BookOpen01Icon} label={t('navHelp')} onClick={() => S.go('help')} />
              <NavRow icon={Logout01Icon} label={t('logout')} danger onClick={() => window.dispatchEvent(new CustomEvent('cmail:ask-logout'))} />
            </div>
          </>
        )}
        {sub === 'app' && <AppSec />}
        {sub === 'health' && <Health go={setSub} />}
        {sub === 'mail' && <MailPrefs />}
        {sub === 'appearance' && <Appearance />}
        {sub === 'notifications' && <Notifs />}
        {sub === 'security' && <Security />}
        {sub === 'share' && <Share />}
        {sub === 'general' && <General />}
        {sub === 'sending' && <Sending />}
      </div>
    </div>
  )
}

function NavRow({ icon, label, onClick, danger }: { icon: any; label: string; onClick: () => void; danger?: boolean }) {
  return <button onClick={() => { native.haptic('tick'); onClick() }} className={`g-item menu-item flex w-full items-center gap-3.5 px-4 py-2.5 text-start text-[15.5px] ${danger ? 'is-danger text-[var(--danger)]' : ''}`}><span className="mi-ic flex size-9 items-center justify-center rounded-[12px]"><Icon i={icon} className="size-[19px]" /></span><span className="flex-1">{label}</span>{!danger && <Icon i={ArrowRight01Icon} className={`size-4 opacity-40 ${lang() === 'fa' ? 'rotate-180' : ''}`} />}</button>
}

// ───────── the phone side: what only the app can do ─────────
function AppSec() {
  const [st, setSt] = useState<AppState>(native.state())
  const [health, setHealth] = useState(false)
  const refresh = () => setSt(native.state())
  const set = (k: keyof AppState, v: unknown) => { native.set(k, v); refresh() }
  const fa = lang() === 'fa'
  return (
    <>
      <Card title={fa ? 'اعلان نامه‌ی تازه' : 'New-mail alerts'} sub={fa ? 'حتی وقتی برنامه بسته است، نامه‌ی تازه خبر داده می‌شود.' : 'New mail is announced even when the app is closed.'}>
        <Line title={fa ? 'اعلان‌ها' : 'Alerts'}>
          <Toggle on={st.notify} onChange={async (v) => {
            if (v && !st.notifGranted) { const g = await native.askNotify(); if (!g) { toast(t('notifDeniedToast')); refresh(); return } }
            set('notify', v); if (v) setHealth(true)
          }} />
        </Line>
        <Line title={fa ? 'گزارش وضعیت اعلان' : 'Alert health report'} desc={fa ? 'همه‌ی حلقه‌های زنجیره‌ی اعلان، زنده' : 'Every link of the alert chain, live'}><Btn size="sm" onClick={() => setHealth(true)}><Icon i={Notification03Icon} className="size-4" />{fa ? 'بررسی' : 'Check'}</Btn></Line>
        <Line title={fa ? 'کار در پس‌زمینه بدون محدودیت' : 'Unrestricted in background'} desc={fa ? 'تا اندروید برنامه‌ی بسته را نکشد و اعلان مثل Gmail همیشه برسد' : 'So Android never kills the closed app and alerts always arrive, like Gmail'}>
          {st.batteryOk ? <Tag tone="ok">{fa ? 'فعال' : 'On'}</Tag> : <Btn size="sm" kind="primary" onClick={() => { native.askBattery(); setTimeout(() => setSt(native.state()), 4000) }}>{fa ? 'اجازه بده' : 'Allow'}</Btn>}
        </Line>
        <p className="px-4 pb-1 text-[12px] leading-6 text-[var(--muted)]">{fa ? '🔒 وقتی قفل خودکار روشن باشد، اعلان فقط می‌گوید «شما N پیام تازه دارید»؛ جزئیات بعد از باز کردن قفل.' : '🔒 With auto-lock on, alerts only say “You have N new messages”; details after you unlock.'}</p>
        <Line title={fa ? 'اعلان آنی' : 'Instant alerts'} desc={fa ? 'هر ۲۰ ثانیه، حتی با برنامه‌ی بسته؛ یک اعلان کوچک ثابت نشان می‌دهد' : 'Every 20 seconds, even when closed; shows a small ongoing notice'}>
          <Toggle on={!!st.instant} onChange={async (v) => {
            if (v && !st.notifGranted) { const g = await native.askNotify(); if (!g) { toast(t('notifDeniedToast')); refresh(); return } }
            if (v && !st.notify) set('notify', true)
            set('instant', v); native.haptic('ok'); toast(v ? (fa ? 'اعلان آنی روشن شد' : 'Instant alerts on') : (fa ? 'اعلان آنی خاموش شد' : 'Instant alerts off'))
          }} />
        </Line>
        {!st.instant && <Line title={fa ? 'چک در پس‌زمینه هر' : 'Check in background every'}>
          <GlassTabs aria-label="interval" size="sm" value={String(st.interval) as any} onValueChange={(v) => set('interval', Number(v))}
            options={[{ value: '1', label: num(1) + (fa ? ' د' : 'm') }, { value: '5', label: num(5) + (fa ? ' د' : 'm') }, { value: '15', label: num(15) + (fa ? ' د' : 'm') }, { value: '30', label: num(30) + (fa ? ' د' : 'm') }, { value: '60', label: fa ? '۱ س' : '1h' }]} />
        </Line>}
        <Line title={t('notifTest')}><Btn size="sm" onClick={() => { native.haptic('ok'); native.test() }}>{fa ? 'ارسال' : 'Send'}</Btn></Line>
      </Card>
      <Card title={fa ? 'پنل' : 'Panel'}>
        <Line title={fa ? 'آدرس پنل' : 'Panel address'} desc={<span dir="ltr">{st.url.replace(/^https?:\/\//, '')}</span>}><button className="g-icon" onClick={() => copyText(st.url)}><Icon i={Copy01Icon} className="size-5" /></button></Line>
        <Line title={fa ? 'پنل کلاسیک وب' : 'Classic web panel'} desc={fa ? 'همان پنل وب، داخل برنامه' : 'The web panel, inside the app'}><Btn size="sm" onClick={() => native.classic('')}><Icon i={ComputerIcon} className="size-4" />{fa ? 'باز کن' : 'Open'}</Btn></Line>
        <Line title={fa ? 'اتصال به پنل دیگر' : 'Use another panel'}><Btn size="sm" onClick={() => native.leavePanel()}><Icon i={Link01Icon} className="size-4" />{fa ? 'تغییر' : 'Change'}</Btn></Line>
      </Card>
      <p className="px-6 text-center text-[11.5px] leading-6 text-[var(--muted)]" dir="ltr">Cmail Android v{st.version} · Erfan-8910/Cmail</p>
      <NotifHealth open={health} onClose={() => { setHealth(false); refresh() }} />
    </>
  )
}

// ───────── health ─────────
function Health({ go }: { go: (s: string) => void }) {
  const S = useStore()
  const [h, setH] = useState<any>(null)
  const [fail, setFail] = useState(false)
  const [drop, setDrop] = useState('')
  const [busy, setBusy] = useState('')
  const load = () => api.get('/api/admin/health').then((r) => { setH(r); setFail(false) }).catch(() => setFail(true))
  useEffect(() => { load(); const iv = setInterval(() => { if (!document.hidden && !document.querySelector('[data-sheet-open]')) load() }, 30000); return () => clearInterval(iv) }, [])
  const run = async (key: string, f: () => Promise<any>, ok: string) => { setBusy(key); try { await f(); toast(ok); load() } catch (e) { toast(err(e)) } setBusy('') }
  if (fail) return <Card title={t('error')} sub={t('healthAdminOnly')} />
  if (!h) return <div className="flex justify-center py-16"><Spinner /></div>
  const okT = h.tables.filter((x: any) => x.exists && !x.missing_cols?.length).length
  const score = Math.round((100 * okT) / Math.max(1, h.tables.length))
  const tone = h.status === 'ok' ? '#30d158' : h.status === 'warn' ? '#f5b400' : '#ff453a'
  const bad = h.tables.some((x: any) => !x.exists || x.missing_cols?.length)
  return (
    <>
      <Card>
        <div className="flex items-center gap-4 py-3">
          <div className="relative size-20 shrink-0">
            <svg viewBox="0 0 36 36" className="size-20 -rotate-90"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" strokeWidth="3.4" /><circle cx="18" cy="18" r="15" fill="none" stroke={tone} strokeWidth="3.4" strokeLinecap="round" strokeDasharray={`${score * 0.942} 94.2`} /></svg>
            <b className="absolute inset-0 flex items-center justify-center text-lg">{num(score)}</b>
          </div>
          <div className="min-w-0 flex-1">
            <b className="text-[16px]">{t(h.status === 'ok' ? 'healthStateOk' : h.status === 'warn' ? 'healthStateWarn' : 'healthStateErr')}</b>
            <p className="text-[12.5px] leading-6 text-[var(--muted)]">{t(h.status === 'ok' ? 'healthStateOkSub' : h.status === 'warn' ? 'healthStateWarnSub' : 'healthStateErrSub')}</p>
            <Tag>{t('healthVersion')} {h.version}</Tag>
          </div>
        </div>
        <div className="flex gap-2 pb-3"><Btn size="sm" disabled={!!busy} onClick={() => run('c', () => api.post('/api/admin/cleanup'), t('cleanupDone'))}>{t('runCleanup')}</Btn><Btn size="sm" onClick={load}><Icon i={Refresh01Icon} className="size-4" />{t('refresh')}</Btn></div>
      </Card>
      <Card title={t('healthCardD1')}>
        <Line title={t('healthDbBinding')}><Tag tone={h.db.binding ? 'ok' : 'err'}>{h.db.binding ? t('healthDbConnected') : t('healthDbDown')}</Tag></Line>
        <Line title={t('healthDbConnected')}><Tag tone={h.db.connected ? 'ok' : 'err'}>{h.db.connected ? t('yes') : t('no')}</Tag></Line>
        <Line title={t('healthLatency')}><span dir="ltr">{h.db.latency_ms != null ? `${h.db.latency_ms} ms` : '—'}</span></Line>
      </Card>
      <Card title={t('healthCardTables')} action={bad && <Btn size="sm" kind="primary" disabled={!!busy} onClick={() => run('r', () => api.post('/api/admin/health/repair'), t('healthRepaired'))}>{t('healthRepairAll')}</Btn>}>
        {h.tables.map((x: any) => (
          <Line key={x.name} title={<span dir="ltr" className="font-mono text-[13px]">{x.name}</span>} desc={x.rows != null ? `${num(x.rows)} ${t('d1Rows')}` : undefined}>
            {!x.exists ? <Tag tone="err">{t('d1MissingShort')}</Tag> : x.missing_cols?.length ? <Tag tone="warn">{num(x.missing_cols.length)} {t('healthColsMissing')}</Tag> : <Tag tone="ok">{t('healthColsOk')}</Tag>}
            {(!x.exists || x.missing_cols?.length > 0) && <Btn size="sm" onClick={() => run(x.name, () => api.post(`/api/setup/tables/${x.name}/create`), t('d1Built'))}>{x.exists ? t('alertRepair') : t('d1CreateOne')}</Btn>}
          </Line>
        ))}
        {(h.extras ?? []).length > 0 && <>
          <div className="pt-3 text-[13px] font-bold">{t('d1ExtraT')} · {num(h.extras.length)}</div>
          {h.extras.map((n: string) => <Line key={n} title={<span dir="ltr" className="font-mono text-[13px]">{n}</span>} desc={t('d1NotOurs')}><Btn size="sm" kind="ghost" className="text-[var(--danger)]" onClick={() => setDrop(n)}>{t('d1Drop')}</Btn></Line>)}
        </>}
      </Card>
      <Card title={t('cronCardTitle')} action={<Tag tone={h.cron.ok === true ? 'ok' : h.cron.ok === false ? 'err' : 'n'}>{h.cron.ok === true ? t('cronOk') : h.cron.ok === false ? t('cronFail') : t('healthCronNever')}</Tag>}>
        <Line title={t('healthCronLast')}>{h.cron.last_run ? timeAgo(h.cron.last_run) : t('healthCronNever')}{h.cron.dead && <Tag tone="err">{t('healthCronDead')}</Tag>}</Line>
        <Line title={t('cronLastMs')}><span dir="ltr">{h.cron.last_ms != null ? `${h.cron.last_ms} ms` : '—'}</span></Line>
        <Line title={t('cronEveryHour')}>{h.cron.last_run ? (() => { const m = Math.round((h.cron.last_run + 3600000 - Date.now()) / 60000); return m <= 0 ? t('cronNextSoon') : `≈ ${num(m)} ${t('minShort')}` })() : '—'}</Line>
        {h.cron.dead && <p className="py-2 text-[12.5px] leading-6 text-[var(--muted)]">{t('healthCronDeadHint')}</p>}
        <div className="py-3"><Btn size="sm" disabled={!!busy} onClick={async () => { setBusy('m'); try { const r = await api.post('/api/admin/maintenance/run'); toast(r.ok ? t('cronRanOk') : t('cronRanFail')); load() } catch { toast(t('cronRanFail')) } setBusy('') }}>{busy === 'm' ? <Spinner className="size-4" /> : null}{t('alertRunNow')}</Btn></div>
      </Card>
      <Card title={t('healthCardMail')}>
        <Line title={t('healthLastMail')}>{h.mail.last_mail ? timeAgo(h.mail.last_mail) : t('healthNever')}</Line>
        <Line title={t('navMail')}>{num(h.mail.emails_total)}</Line>
        <Line title={t('navAddresses')}>{num(h.mail.addresses_total)}</Line>
        <Line title={t('healthReadyDomains')} desc={<span dir="ltr">{(h.mail.ready_domains ?? []).join('، ') || '—'}</span>} />
        {h.mail.stuck_domains?.length > 0 && <Line title={t('healthStuckDomains')}><Btn size="sm" onClick={() => S.go('domains')}>{num(h.mail.stuck_domains.length)}</Btn></Line>}
      </Card>
      <Card title={t('healthCardSend')}>
        <Line title={t('healthSendProvider')}>{h.sending?.provider || '—'}</Line>
        <Line title={t('healthSendState')}><Tag tone={h.sending?.ready ? 'ok' : 'warn'}>{h.sending?.ready ? t('sendOpenTitle') : t('sendLockedTitle')}</Tag></Line>
        <div className="py-3"><Btn size="sm" onClick={() => go('sending')}>{t('healthSendGo')}</Btn></div>
      </Card>
      <p className="px-6 text-center text-[11.5px] text-[var(--muted)]">{t('healthAutoRefresh')}</p>
      <Confirm open={!!drop} title={t('d1DropConfirm')} yes={t('d1Drop')} onNo={() => setDrop('')} onYes={() => { const n = drop; setDrop(''); run(n, () => api.del('/api/setup/tables/' + n), t('d1Dropped')) }} />
    </>
  )
}

// ───────── appearance ─────────
function Appearance() {
  const S = useStore()
  const [lite, setLite] = useState(() => document.documentElement.dataset.lite === '1')
  const [st, setSt] = useState<AppState>(native.state())
  const [logo, setLogo] = useState<string | null>(null)
  const live = useTheme()
  const applyTheme = (v: 'dark' | 'light' | 'system', ev?: { currentTarget: Element }) => { const r = ev?.currentTarget.getBoundingClientRect(); setTheme(v, r ? r.left + r.width / 2 : undefined, r ? r.top + r.height / 2 : undefined); setSt(native.state()) }
  useEffect(() => { if (S.isAdmin) api.get('/api/admin/settings').then((r) => setLogo(r.settings?.print_logo ?? null)).catch(() => {}) }, [])
  const pickLogo = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/png,image/jpeg,image/webp'
    i.onchange = () => {
      const f = i.files?.[0]; if (!f) return
      const r = new FileReader(); r.onload = () => {
        const d = String(r.result); if (d.length > 550000) { toast(t('printLogoInvalid')); return }
        api.put('/api/admin/settings', { print_logo: d }).then(() => { setLogo(d); toast(t('printLogoSaved')) }).catch((e) => toast(err(e)))
      }; r.readAsDataURL(f)
    }; i.click()
  }
  const P = usePrefs()
  const fa = lang() === 'fa'
  const themes: ['light' | 'dark' | 'system', string][] = [['light', t('light')], ['dark', t('dark')], ['system', fa ? 'خودکار' : 'Auto']]
  return (
    <>
      <div className="pz-hero on-dark mx-4 mb-3">
        <span className="pz-blob" style={{ width: 120, height: 120, right: -30, top: -40 }} /><span className="pz-blob" style={{ width: 70, height: 70, left: 20, bottom: -30, animationDelay: '-3s' }} />
        <div className="relative flex items-center gap-4">
          <ThemeSwitch className="!size-16 shrink-0 [&_.ts-svg]:!size-11" />
          <div className="min-w-0 flex-1">
            <b className="block text-[19px] leading-7">{t('personalizeT')}</b>
            <p className="text-[12.5px] leading-6 opacity-85">{t('personalizeD')}</p>
          </div>
        </div>
      </div>
      <Card title={t('lookThemeT')} sub={t('lookThemeD')}>
        <div className="grid grid-cols-3 gap-2.5 py-3">
          {themes.map(([v, label]) => (
            <button key={v} className={`theme-card ${live.pref === v ? 'is-on' : ''}`} onClick={(ev) => { native.haptic('tick'); applyTheme(v, ev) }}>
              <span className="tc-check"><Icon i={Tick02Icon} className="size-3.5" /></span>
              <div className={`mini-ph is-${v === 'system' ? 'auto' : v}`}>
                <span className="mp-bar" />
                {[0, 1, 2].map((k) => <span key={k} className="mp-row"><i style={{ background: ['#E53935', '#1E88E5', '#2E7D32'][k] }} /><b style={{ opacity: k ? 0.7 : 1 }} /></span>)}
                <span className="mp-fab" />
              </div>
              <div className="pt-2 text-center text-[12.5px] font-bold">{label}</div>
            </button>
          ))}
        </div>
      </Card>
      <Card title={t('accentT')} sub={t('accentD')}>
        <div className="flex flex-wrap justify-between gap-2 py-3">
          {ACCENTS.map((x) => (
            <button key={x.id} className="flex flex-col items-center gap-1.5" onClick={() => { setPref('accent', x.id); native.haptic('ok') }}>
              <span className={`acc-dot ${P.accent === x.id ? 'is-on' : ''}`} style={{ ['--c' as any]: x.c }}>{P.accent === x.id && <Icon i={Tick02Icon} className="size-5" />}</span>
              <span className="text-[11px] font-bold text-[var(--muted)]">{fa ? x.fa : x.en}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card title={t('lookLangT')} sub={t('lookLangD')}>
        <div className="grid grid-cols-2 gap-2.5 py-3">
          {([['fa', 'فارسی', 'ف', 'راست به چپ'], ['en', 'English', 'A', 'Left to right']] as const).map(([v, name, ch, sub]) => (
            <button key={v} className={`lang-card text-start ${(st.lang || 'fa') === v ? 'is-on' : ''}`} onClick={() => { if ((st.lang || 'fa') === v) return; native.set('lang', v); localStorage.setItem('cmail_lang', v); native.haptic('ok'); setTimeout(() => location.reload(), 180) }}>
              <span className="lc-badge">{ch}</span><span className="min-w-0"><b className="block text-[14px]">{name}</b><span className="text-[11px] text-[var(--muted)]">{sub}</span></span>
            </button>
          ))}
        </div>
      </Card>
      <Card title={t('facesT')}>
        <Line title={t('senderPhotosT')} desc={t('senderPhotosD')}>
          <Toggle on={P.senderPics} onChange={(v) => setPref('senderPics', v)} />
        </Line>
        <div className="flex items-center gap-2 pb-3">{['nova@cmail.dev', 'sara@example.org', 'team@github.com', 'news@cloudflare.com', 'ali@gmail.com'].map((x) => <SenderAvatar key={x} addr={x} name={x} size={38} />)}
          <button className="ms-auto text-[12px] font-bold text-[var(--accent)]" onClick={() => { clearPictures(); toast(fa ? 'حافظه‌ی عکس‌ها پاک شد' : 'Photo cache cleared') }}>{fa ? 'پاک کردن حافظه' : 'Clear cache'}</button></div>
        <Line title={t('calmT')} desc={t('calmD')}><Toggle on={P.calm} onChange={(v) => setPref('calm', v)} /></Line>
        <Line title={lang() === 'fa' ? 'حالت سبک (گوشی‌های ضعیف)' : 'Lite mode (slower phones)'} desc={lang() === 'fa' ? 'بدون محوشدگی شیشه و نورهای متحرک؛ روان روی هر گوشی. خودکار تشخیص داده می‌شود.' : 'No live blur or moving light; smooth on any phone. Picked automatically.'}><Toggle on={lite} onChange={(v) => { setLite(v); localStorage.setItem('cmail_lite', v ? '1' : '0'); if (v) document.documentElement.dataset.lite = '1'; else delete document.documentElement.dataset.lite; toast(lang() === 'fa' ? 'با باز کردن دوباره‌ی برنامه کامل اعمال می‌شود' : 'Fully applied next launch') }} /></Line>
      </Card>
      {S.isAdmin && (
        <Card title={t('printCardTitle')} sub={t('printCardD')}>
          <div className="flex items-center gap-3 py-3">
            <div className="flex size-16 items-center justify-center overflow-hidden rounded-2xl bg-white">{logo ? <img src={logo} className="size-full object-contain" alt="" /> : <img src="/assets/img/mark-dark.png" className="size-10 object-contain opacity-60" alt="" />}</div>
            <div className="flex flex-wrap gap-2"><Btn size="sm" onClick={pickLogo}>{t('printLogoPick')}</Btn>{logo && <Btn size="sm" kind="ghost" className="text-[var(--danger)]" onClick={() => api.put('/api/admin/settings', { print_logo: null }).then(() => { setLogo(null); toast(t('printLogoRemoved')) })}>{t('printLogoRemove')}</Btn>}</div>
          </div>
        </Card>
      )}
    </>
  )
}

// ───────── notifications ─────────
function Notifs() {
  const [st, setSt] = useState<AppState>(native.state())
  const on = st.notify && st.notifGranted
  return (
    <Card title={t('notifCardTitle')} sub={t('notifCardD')}>
      <Line title={t('notifToggleT')} desc={t('notifToggleD')}>
        <Toggle on={on} onChange={async (v) => {
          if (v) { const g = st.notifGranted || (await native.askNotify()); if (!g) { toast(t('notifDeniedToast')); setSt(native.state()); return } native.set('notify', true); toast(t('notifEnabledToast')) }
          else { native.set('notify', false); toast(t('notifDisabledToast')) }
          setSt(native.state())
        }} />
      </Line>
      <Line title={t('notifPermGranted').split(' ')[0]}><Tag tone={st.notifGranted ? 'ok' : 'warn'}>{st.notifGranted ? t('notifPermGranted') : t('notifPermDefault')}</Tag></Line>
      <Line title={t('notifTestT')} desc={t('notifTestD')}><Btn size="sm" disabled={!on} onClick={() => { native.test(); toast(t('notifTestSent')) }}>{t('notifTest')}</Btn></Line>
    </Card>
  )
}

// ───────── security ─────────
function Security() {
  const S = useStore()
  const [set, setSet] = useState<any>(null)
  const [totp, setTotp] = useState<null | { secret: string; uri: string; qr?: string }>(null)
  const [code, setCode] = useState('')
  const [disable, setDisable] = useState(false)
  const [pw, setPw] = useState('')
  const [cur, setCur] = useState(''), [next, setNext] = useState('')
  const [grace, setGrace] = useState('')
  const [sessions, setSessions] = useState<any[] | null>(null)
  const [ask, setAsk] = useState<null | { text: string; run: () => void; yes?: string }>(null)
  const loadS = () => api.get('/api/admin/sessions').then((r) => setSessions(r.sessions ?? [])).catch(() => setSessions([]))
  useEffect(() => {
    api.get('/api/auth/me').then((r) => S.setUser(r.user)).catch(() => {})
    if (S.isAdmin) { api.get('/api/admin/settings').then((r) => { setSet(r.settings); setGrace(String(r.settings.totp_grace_min ?? 0)) }).catch(() => {}); loadS() }
  }, [])
  const on = !!S.user.totp_enabled
  const [bad, setBad] = useState(false)
  const [al, setAl] = useState(() => Number(localStorage.getItem('cmail_autolock') ?? -1))
  const enable = (c: string) => api.post('/api/auth/totp/enable', { secret: totp!.secret, code: c }).then(() => { toast(t('saved')); native.haptic('ok'); S.setUser({ ...S.user, totp_enabled: 1 }); setTotp(null) }).catch((e) => { setBad(true); setCode(''); native.haptic('heavy'); toast(err(e)) })
  const start = async () => {
    try {
      const r = await api.post('/api/auth/totp/start')
      let qr = ''
      try { const q = await fetch('/api/auth/totp/qr', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret: r.secret, name: S.user.username }) }); qr = URL.createObjectURL(await q.blob()) } catch { /* */ }
      setTotp({ secret: r.secret, uri: r.uri, qr }); setCode('')
    } catch (e) { toast(err(e)) }
  }
  const device = (ua: string) => {
    const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : (lang() === 'fa' ? 'دستگاه ناشناس' : 'Unknown device')
    const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : (lang() === 'fa' ? 'مرورگر' : 'Browser')
    return `${br} · ${os}`
  }
  return (
    <>
      {S.isAdmin && set && (
        <Card title={t('accessTitle')} sub={t('accessSub')}>
          <Line title={t('loginUsernameToggle')} desc={t('loginUsernameD')}>
            <Toggle on={!!set.login_username} onChange={(v) => setAsk({ text: t('loginUsernameConfirm'), yes: v ? t('enable') : t('disable'), run: () => api.put('/api/admin/settings', { login_username: v }).then(() => { setSet({ ...set, login_username: v }); toast(t('saved')) }).catch((e) => toast(err(e))) })} />
          </Line>
        </Card>
      )}
      <Card title={t('twoFa')}>
        <div className="twofa-card -mx-4 my-1 flex items-center gap-4 px-4 py-4">
          <ShieldMark on={on} size={78} />
          <div className="min-w-0 flex-1">
            <b className="text-[15.5px]">{on ? t('twoFaOn') : t('twoFaOff')}</b>
            <p className="pt-0.5 text-[12.5px] leading-6 text-[var(--muted)]">{on ? (lang() === 'fa' ? 'ورود به این حساب علاوه بر رمز، کد ۶ رقمی اپ احراز هویت را می‌خواهد.' : 'Signing in now needs the 6-digit code from your authenticator too.') : t('twoFaLockHint')}</p>
            <div className="pt-2">{on ? <Btn size="sm" kind="danger" onClick={() => { setDisable(true); setPw(''); setCode('') }}>{t('disable2fa')}</Btn> : <Btn size="sm" kind="primary" onClick={start}>{t('enable2fa')}</Btn>}</div>
          </div>
        </div>
      </Card>
      <Card title={lang() === 'fa' ? 'قفل خودکار برنامه' : 'Auto-lock'} sub={lang() === 'fa' ? 'وقتی برنامه این مدت در پس‌زمینه بماند، قفل می‌شود و برای باز کردن، کد دومرحله‌ای (یا گذرواژه) پرسیده می‌شود.' : 'When the app stays in the background this long it locks itself, and asks for your two-step code (or password) to open.'}>
        <div className="py-3">
          <div className="scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {([[-1, lang() === 'fa' ? 'خاموش' : 'Off'], [0, lang() === 'fa' ? 'فوراً' : 'At once'], [1, num(1) + (lang() === 'fa' ? ' دقیقه' : ' min')], [5, num(5) + (lang() === 'fa' ? ' دقیقه' : ' min')], [15, num(15) + (lang() === 'fa' ? ' دقیقه' : ' min')], [30, num(30) + (lang() === 'fa' ? ' دقیقه' : ' min')], [60, lang() === 'fa' ? '۱ ساعت' : '1 hour']] as [number, string][]).map(([v, l]) => (
              <button key={v} className={`g-chip ${al === v ? 'is-on' : ''}`} onClick={() => { localStorage.setItem('cmail_autolock', String(v)); native.set('lockon' as any, v >= 0); setAl(v); native.haptic('tick'); toast(t('saved')) }}>{l}</button>
            ))}
          </div>
          {!on && set?.lock_mode !== 'password' && al >= 0 && <p className="pt-2 text-[12px] leading-6 text-amber-500">{lang() === 'fa' ? 'ورود دومرحله‌ای خاموش است؛ برای باز کردن قفل گذرواژه پرسیده می‌شود.' : 'Two-step is off, so the password will be asked to unlock.'}</p>}
          <div className="pt-3"><Btn size="sm" onClick={() => window.dispatchEvent(new CustomEvent('cmail:lock'))}><Icon i={LockIcon} className="size-4" />{lang() === 'fa' ? 'همین الان قفل کن' : 'Lock now'}</Btn></div>
        </div>
      </Card>
      {S.isAdmin && set && (
        <Card title={t('lockCard')} sub={t('lockCardSub')}>
          <div className="py-3"><div className="mb-2 text-[13.5px]">{t('lockAsk')}</div>
            <Seg value={set.lock_mode} onChange={(v) => { setSet({ ...set, lock_mode: v }); api.put('/api/admin/settings', { lock_mode: v }).then(() => toast(t('saved'))) }} options={[['totp', t('lockModeTotp')], ['password', t('lockModePw')]]} />
            <p className="pt-2 text-[12px] leading-6 text-[var(--muted)]">{set.lock_mode === 'password' ? t('lockModePwD') : on ? t('lockModeTotpD') : t('lockModeTotpNeed')}</p>
          </div>
        </Card>
      )}
      {!S.isShare && (
        <Card title={t('changePassword')}>
          <div className="flex flex-col gap-3 py-3">
            <Field label={t('currentPassword')} value={cur} onChange={setCur} type="password" dir="ltr" />
            <Field label={t('newPassword')} value={next} onChange={setNext} type="password" dir="ltr" />
            <Btn kind="primary" disabled={!cur || !next} onClick={() => api.post('/api/auth/password', { current: cur, next }).then(() => { toast(t('passwordChanged')); setCur(''); setNext('') }).catch((e) => toast(err(e)))}>{t('changePassword')}</Btn>
          </div>
        </Card>
      )}
      {S.isAdmin && (
        <Card title={t('devTitle')} sub={t('devSub')} action={<button className="g-icon !size-9" onClick={loadS}><Icon i={Refresh01Icon} className="size-4" /></button>}>
          {sessions === null ? <div className="flex justify-center py-4"><Spinner /></div> : !sessions.length ? <p className="py-3 text-[13px] text-[var(--muted)]">{t('devEmpty')}</p> : sessions.map((x, k) => (
            <Line key={k} icon={SmartPhone01Icon} title={<>{device(x.ua || '')} {x.current && <Tag tone="acc">{t('devThis')}</Tag>}</>} desc={<span dir="ltr">{x.username} · {x.ip} · {timeAgo(x.created_at)}</span>}>
              {!x.current && <Btn size="sm" kind="ghost" className="text-[var(--danger)]" onClick={() => setAsk({ text: t('devKickConfirm'), run: () => api.post('/api/admin/sessions/revoke', { created_at: x.created_at, ip: x.ip, user_id: x.user_id }).then(() => { toast(t('devKicked')); loadS() }).catch((e) => toast(err(e))) })}>{t('devKick')}</Btn>}
            </Line>
          ))}
          {sessions && sessions.length > 1 && <div className="py-3"><Btn size="sm" onClick={() => setAsk({ text: t('devKickOthersConfirm'), run: () => api.post('/api/admin/sessions/revoke-others', {}).then((r) => { toast(`${num(r.removed ?? 0)} ${t('devKickedN')}`); loadS() }).catch((e) => toast(err(e))) })}>{t('devKickOthers')}</Btn></div>}
        </Card>
      )}
      <Sheet open={!!totp} onClose={() => setTotp(null)}>
        <div className="flex flex-col items-center gap-2 text-center"><ShieldMark on={false} size={72} /><h3 className="text-[19px] font-bold">{t('enable2fa')}</h3>
          <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--muted)]">{[1, 2, 3].map((n) => <span key={n} className={`flex size-5 items-center justify-center rounded-full text-[10.5px] font-bold ${n === (code.length ? 3 : 1) ? 'bg-[var(--accent)] text-[var(--accent-on)]' : 'bg-[var(--surface-2)]'}`}>{num(n)}</span>)}</div></div>
        <div className="flex flex-col gap-1"><b className="text-[13.5px]">{num(1)} · {lang() === 'fa' ? 'اسکن کن' : 'Scan'}</b><p className="text-[12.5px] leading-6 text-[var(--muted)]">{t('scanQr')}</p></div>
        {totp?.qr && <div className="qr-frame mx-auto rounded-[26px] p-[3px]"><img src={totp.qr} alt="QR" className="block w-52 rounded-[23px] bg-white p-3" /></div>}
        <div className="flex flex-col gap-1"><b className="text-[13.5px]">{num(2)} · {lang() === 'fa' ? 'یا کلید را دستی وارد کن' : 'Or type the key'}</b>
          <button className="flex items-center gap-2 rounded-[14px] bg-[var(--surface-2)] p-3 text-start font-mono text-[13px] tracking-wider break-all" dir="ltr" onClick={() => copyText(totp!.secret, t('copied'))}><span className="flex-1">{totp?.secret.replace(/(.{4})/g, '$1 ')}</span><Icon i={Copy01Icon} className="size-4 shrink-0 opacity-60" /></button>
          <Btn size="sm" onClick={() => native.external(totp!.uri)}><Icon i={Key01Icon} className="size-4" />{lang() === 'fa' ? 'باز کردن در اپ احراز هویت' : 'Open in authenticator'}</Btn></div>
        <div className="flex flex-col gap-2"><b className="text-[13.5px]">{num(3)} · {lang() === 'fa' ? 'کد ۶ رقمی را بزن' : 'Enter the 6-digit code'}</b>
          <OtpInput value={code} onChange={(v) => { setCode(v); setBad(false) }} error={bad} onDone={(v) => enable(v)} /></div>
        <Btn kind="primary" disabled={code.length < 6} onClick={() => enable(code)}>{t('verify')}</Btn>
      </Sheet>
      <Sheet open={disable} onClose={() => setDisable(false)}>
        <div className="flex flex-col items-center gap-2 text-center"><ShieldMark on size={72} /><h3 className="text-[19px] font-bold">{t('disable2fa')}</h3><p className="text-[12.5px] leading-6 text-[var(--muted)]">{t('totpSub')}</p></div>
        <Field label={t('disable2faPw')} value={pw} onChange={setPw} type="password" dir="ltr" />
        <OtpInput value={code} onChange={(v) => { setCode(v); setBad(false) }} error={bad} />
        <Btn kind="danger" disabled={!pw || code.length < 6} onClick={() => api.post('/api/auth/totp/disable', { code, current: pw }).then(() => { toast(t('saved')); native.haptic('ok'); S.setUser({ ...S.user, totp_enabled: 0 }); setDisable(false) }).catch((e) => { setBad(true); native.haptic('heavy'); toast(err(e)) })}>{t('disable2fa')}</Btn>
      </Sheet>
      <Confirm open={!!ask} title={ask?.text ?? ''} yes={ask?.yes ?? t('yes')} onNo={() => setAsk(null)} onYes={() => { const a = ask!; setAsk(null); a.run() }} />
    </>
  )
}

// ───────── share ─────────
const PERMS = ['read', 'star', 'archive', 'delete', 'compose', 'notes'] as const
const PERM_KEY: Record<string, string> = { read: 'sharePermRead', star: 'sharePermStar', archive: 'sharePermArchive', delete: 'sharePermDelete', compose: 'sharePermCompose', notes: 'sharePermNotes' }
const POOL = 'abcdefghjkmnpqrstuvwxyz23456789'
const rnd = (n: number) => Array.from({ length: n }, () => POOL[Math.floor(Math.random() * POOL.length)]).join('')
const genUser = () => 'guest-' + rnd(5)
const genPass = () => `Cm-${rnd(4)}-${rnd(4)}-${2 + Math.floor(Math.random() * 8)}${rnd(3)}`
const EXP: [number, string][] = [[1, 'shareH1'], [8, 'shareH8'], [24, 'shareD1'], [72, 'shareD3'], [168, 'shareD7'], [0, 'shareNever']]
const dhms = (ms: number) => {
  if (ms <= 0) return t('expired')
  const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000)
  const p = (x: number) => String(x).padStart(2, '0')
  return num(`${d ? d + (lang() === 'fa' ? ' روز و ' : 'd ') : ''}${p(h)}:${p(m)}:${p(s)}`)
}
const toLocalInput = (ms: number | null) => { if (!ms) return ''; const d = new Date(ms); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16) }

function Share() {
  const S = useStore()
  const [list, setList] = useState<any[] | null>(null)
  const [, tick] = useState(0)
  const [form, setForm] = useState(() => ({ ids: [] as string[], label: '', perms: ['read', 'star', 'archive', 'notes'], user: genUser(), pass: genPass(), dev: 0, note: '', exp: 24, custom: '' }))
  const [creds, setCreds] = useState<null | { title: string; username: string; password: string; addresses?: string[] }>(null)
  const [edit, setEdit] = useState<any>(null)
  const [susp, setSusp] = useState<any>(null)
  const [ask, setAsk] = useState<null | { text: string; run: () => void }>(null)
  const load = () => api.get('/api/share').then((r) => setList(r.shares ?? [])).catch(() => setList([]))
  useEffect(() => { load(); setForm((f) => ({ ...f, ids: S.addresses[0] ? [S.addresses[0].id] : [] })); const iv = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(iv) }, [])
  const togg = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  const create = async () => {
    if (!S.addresses.length) return toast(t('shareNoAddress'))
    if (!form.ids.length) return toast(t('sharePickOne'))
    const exp = form.custom ? new Date(form.custom).getTime() : form.exp ? Date.now() + form.exp * 3600000 : null
    try {
      const r = await api.post('/api/share', { address_ids: form.ids, username: form.user, password: form.pass, label: form.label || undefined, perms: form.perms, expires_at: exp, max_devices: form.dev, guest_note: form.note || undefined })
      setCreds({ title: t('shareCreated'), username: r.share.username, password: r.share.password, addresses: r.share.addresses })
      setForm((f) => ({ ...f, user: genUser(), pass: genPass(), note: '', label: '' })); load()
    } catch (e) { toast(err(e)) }
  }
  return (
    <>
      <Card title={t('shareNewTitle')} sub={t('shareNewSub')}>
        <div className="flex flex-col gap-3 py-3">
          <div><div className="mb-1.5 text-[12.5px] font-bold text-[var(--muted)]">{t('shareMailboxes')}</div>
            {!S.addresses.length ? <p className="text-[13px]">{t('shareNoAddress')}</p> : <div className="flex flex-wrap gap-2">{S.addresses.map((a) => <Chip key={a.id} on={form.ids.includes(a.id)} onClick={() => setForm({ ...form, ids: togg(form.ids, a.id) })}><span dir="ltr">{a.label || a.address}</span></Chip>)}</div>}
            <p className="pt-1 text-[11.5px] text-[var(--muted)]">{t('shareMailboxesHint')}</p></div>
          <Field label={t('shareLabel')} value={form.label} onChange={(v) => setForm({ ...form, label: v.slice(0, 60) })} placeholder={t('shareLabelPh')} />
          <div><div className="mb-1.5 text-[12.5px] font-bold text-[var(--muted)]">{t('sharePerms')}</div>
            <div className="flex flex-wrap gap-2">{PERMS.map((p) => <Chip key={p} on={form.perms.includes(p)} onClick={() => p !== 'read' && setForm({ ...form, perms: togg(form.perms, p) })}>{t(PERM_KEY[p])}</Chip>)}</div></div>
          <div className="flex items-end gap-2"><div className="flex-1"><Field label={t('username')} value={form.user} onChange={(v) => setForm({ ...form, user: v.slice(0, 32) })} dir="ltr" /></div><button className="g-icon mb-1" title={t('shareDice')} onClick={() => setForm({ ...form, user: genUser() })}><Icon i={Dice} className="size-5" /></button></div>
          <div className="flex items-end gap-2"><div className="flex-1"><Field label={t('password')} value={form.pass} onChange={(v) => setForm({ ...form, pass: v.slice(0, 64) })} dir="ltr" /></div><button className="g-icon mb-1" title={t('shareDice')} onClick={() => setForm({ ...form, pass: genPass() })}><Icon i={Dice} className="size-5" /></button></div>
          <div><div className="mb-1.5 text-[12.5px] font-bold text-[var(--muted)]">{t('shareDevices')}</div><Seg value={form.dev} onChange={(v) => setForm({ ...form, dev: v })} options={[[0, t('shareDev0')], [1, num(1)], [2, num(2)], [3, num(3)]]} /></div>
          <Field label={t('shareNote')} value={form.note} onChange={(v) => setForm({ ...form, note: v.slice(0, 240) })} area rows={2} placeholder={t('shareNotePh')} />
          <div><div className="mb-1.5 text-[12.5px] font-bold text-[var(--muted)]">{t('shareExpiry')}</div><Seg value={form.exp} onChange={(v) => setForm({ ...form, exp: v, custom: '' })} options={EXP.map(([h, k]) => [h, t(k)] as [number, string])} />
            <div className="pt-2 text-[12px] text-[var(--muted)]">{t('shareCustom')}</div><input type="datetime-local" dir="ltr" value={form.custom} onChange={(e) => setForm({ ...form, custom: e.target.value })} className="g-input mt-1 h-11 w-full rounded-[12px] px-3" /></div>
          <Btn kind="primary" onClick={create}><Icon i={PlusSignIcon} className="size-4" />{t('shareCreate')}</Btn>
        </div>
      </Card>
      <Card title={t('shareListTitle')} sub={t('shareListSub')} action={<button className="g-icon !size-9" onClick={load}><Icon i={Refresh01Icon} className="size-4" /></button>}>
        {list === null ? <div className="flex justify-center py-4"><Spinner /></div> : !list.length ? <p className="py-3 text-[13px] text-[var(--muted)]">{t('shareEmpty')}</p> : list.map((x) => {
          const left = x.expires_at ? (x.time_frozen && x.frozen_at ? x.expires_at - x.frozen_at : x.expires_at - Date.now()) : null
          return (
            <div key={x.id} className="border-b border-[var(--line)] py-3 last:border-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {x.online && x.active && <span className="size-2 rounded-full bg-[#30d158]" title={t('shareOnline')} />}
                <b className="text-[14.5px]">{x.label || x.username}</b>
                <Tag tone={x.revoked_at ? 'err' : x.active ? 'ok' : 'warn'}>{x.revoked_at ? t('shareRevoked') : x.active ? t('shareActive') : t('shareExpired')}</Tag>
                {x.suspended && <Tag tone="warn">{t('shareSuspendedChip')}</Tag>}
                {x.time_frozen && x.suspended && <Tag>{t('shareFrozenTag')}</Tag>}
                {x.max_devices > 0 && <Tag>{num(x.max_devices)} 📱</Tag>}
                <Tag tone="acc">{left === null ? t('shareNoLimit') : dhms(left)}</Tag>
              </div>
              <p className="pt-1 text-[12px] text-[var(--muted)]" dir="auto">{(x.addresses ?? []).slice(0, 3).join(' · ')}{x.addresses?.length > 3 ? ` +${num(x.addresses.length - 3)}` : ''} · {t('shareInside')}: {num(x.live_sessions ?? 0)}{x.last_seen_at ? ` · ${t('shareSeen')}: ${timeAgo(x.last_seen_at)}` : ''}</p>
              <div className="flex flex-wrap gap-1 pt-1.5">{String(x.perms || '').split(',').filter(Boolean).map((p: string) => <Tag key={p}>{t(PERM_KEY[p] ?? p)}</Tag>)}</div>
              <div className="scroll -mx-1 flex gap-1.5 overflow-x-auto px-1 pt-2">
                <Btn size="sm" onClick={() => setEdit(x)}>{t('shareEdit')}</Btn>
                {x.active && (x.suspended && x.suspended_at ? <Btn size="sm" onClick={() => api.post(`/api/share/${x.id}/unsuspend`, {}).then(() => { toast(t('shareUnsuspendedDone')); load() }).catch((e) => toast(err(e)))}>{t('shareUnsuspendBtn')}</Btn> : <Btn size="sm" onClick={() => setSusp(x)}>{t('shareSuspendBtn')}</Btn>)}
                {x.live_sessions > 0 && <Btn size="sm" onClick={() => setAsk({ text: t('shareKickConfirm'), run: () => api.post(`/api/share/${x.id}/kick`, {}).then(() => { toast(t('devKicked')); load() }) })}>{t('shareKick')}</Btn>}
                {!x.revoked_at && x.active && <Btn size="sm" kind="ghost" className="text-[var(--danger)]" onClick={() => setAsk({ text: t('shareRevokeConfirm'), run: () => api.post(`/api/share/${x.id}/revoke`, {}).then(() => { toast(t('shareRevokedDone')); load() }) })}>{t('shareRevoke')}</Btn>}
                <Btn size="sm" kind="ghost" className="text-[var(--danger)]" onClick={() => setAsk({ text: t('shareDeleteConfirm'), run: () => api.del(`/api/share/${x.id}`).then(() => { toast(t('shareDeletedDone')); load() }) })}><Icon i={Delete02Icon} className="size-4" /></Btn>
              </div>
            </div>
          )
        })}
      </Card>
      <Sheet open={!!creds} onClose={() => setCreds(null)} title={creds?.title}>
        <p className="text-[13px] leading-7 text-[var(--muted)]">{t('shareOnce')}</p>
        {creds?.addresses && <div className="flex flex-wrap gap-1.5">{creds.addresses.map((a) => <Tag key={a}><span dir="ltr">{a}</span></Tag>)}</div>}
        <button className="flex items-center justify-between rounded-[14px] bg-[var(--surface-2)] p-3 font-mono" dir="ltr" onClick={() => copyText(creds!.username)}>{creds?.username}<Icon i={Copy01Icon} className="size-4" /></button>
        <button className="flex items-center justify-between rounded-[14px] bg-[var(--surface-2)] p-3 font-mono" dir="ltr" onClick={() => copyText(creds!.password)}>{creds?.password}<Icon i={Copy01Icon} className="size-4" /></button>
        <Btn kind="primary" onClick={() => copyText(`${t('username')}: ${creds!.username}\n${t('password')}: ${creds!.password}`)}>{t('shareCopyBoth')}</Btn>
        <Btn onClick={() => setCreds(null)}>{t('done')}</Btn>
      </Sheet>
      <Sheet open={!!susp} onClose={() => setSusp(null)} title={`${t('shareSuspendBtn')} — ${susp?.label || susp?.username || ''}`}>
        <p className="text-[13px] leading-7">{t('shareSuspendDesc')}</p>
        <SuspendForm onGo={(freeze) => { const x = susp; setSusp(null); api.post(`/api/share/${x.id}/suspend`, { freeze_time: freeze }).then(() => { toast(t('shareSuspendedDone')); load() }).catch((e) => toast(err(e))) }} />
      </Sheet>
      {edit && <ShareEdit share={edit} onClose={() => { setEdit(null); load() }} onCreds={setCreds} />}
      <Confirm open={!!ask} title={ask?.text ?? ''} yes={t('yes')} onNo={() => setAsk(null)} onYes={() => { const a = ask!; setAsk(null); a.run() }} />
    </>
  )
}
function SuspendForm({ onGo }: { onGo: (freeze: boolean) => void }) {
  const [f, setF] = useState(true)
  return <><div className="text-[13px] font-bold">{t('shareSuspendTimeQ')}</div><Seg value={f ? 1 : 0} onChange={(v) => setF(!!v)} options={[[1, t('shareSuspendFreeze')], [0, t('shareSuspendTick')]]} /><p className="text-[12px] leading-6 text-[var(--muted)]">{t('shareSuspendTimeHint')}</p><Btn kind="primary" onClick={() => onGo(f)}>{t('shareSuspendBtn')}</Btn></>
}
function ShareEdit({ share, onClose, onCreds }: { share: any; onClose: () => void; onCreds: (c: any) => void }) {
  const S = useStore()
  const [ids, setIds] = useState<string[]>(share.address_ids ?? [])
  const [perms, setPerms] = useState<string[]>(String(share.perms || 'read').split(',').filter(Boolean))
  const [ap, setAp] = useState<Record<string, string[] | null>>(() => Object.fromEntries(Object.entries(share.address_perms ?? {}).map(([k, v]: any) => [k, v ? String(v).split(',') : null])))
  const [dev, setDev] = useState(share.max_devices ?? 0)
  const [note, setNote] = useState(share.guest_note ?? '')
  const [exp, setExp] = useState<number | null>(share.expires_at ?? null)
  const [exact, setExact] = useState(toLocalInput(share.expires_at))
  const [sess, setSess] = useState<any[] | null>(null)
  const [regen, setRegen] = useState(false)
  const [ru, setRu] = useState(share.username), [rp, setRp] = useState(genPass()), [rk, setRk] = useState(true)
  const [shown, setShown] = useState('')
  const loadSess = () => api.get(`/api/share/${share.id}/sessions`).then((r) => setSess(r.sessions ?? [])).catch(() => setSess([]))
  useEffect(() => { loadSess() }, [])
  const togg = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  const save = () => {
    if (!ids.length) return toast(t('sharePickOne'))
    const e = exact ? new Date(exact).getTime() : exp
    api.patch(`/api/share/${share.id}`, { perms, address_ids: ids, address_perms: Object.fromEntries(ids.map((id) => [id, ap[id] ? ap[id]!.join(',') : null])), max_devices: dev, guest_note: note, expires_at: e })
      .then(() => { toast(t('saved')); onClose() }).catch((x) => toast(err(x)))
  }
  return (
    <Sheet open onClose={onClose} title={`${t('shareEdit')} — ${share.label || share.username}`}>
      <div className="text-[13px] font-bold">{t('shareCredTitle')}</div>
      <div className="flex flex-wrap items-center gap-2"><Tag><span dir="ltr">{share.username}</span></Tag><Tag>{shown || '••••••••'}</Tag>
        <Btn size="sm" onClick={() => api.get(`/api/share/${share.id}/credential`).then((r) => setShown(r.password)).catch((e) => toast(e?.code === 'no_stored_password' ? t('shareCredNoStore') : err(e)))}><Icon i={ViewIcon} className="size-4" />{t('shareCredReveal')}</Btn>
        <Btn size="sm" onClick={() => setRegen(true)}>{t('shareRegen')}</Btn></div>
      <div className="text-[13px] font-bold">{t('shareMailboxes')}</div>
      <div className="flex flex-wrap gap-2">{S.addresses.map((a) => <Chip key={a.id} on={ids.includes(a.id)} onClick={() => setIds(togg(ids, a.id))}><span dir="ltr">{a.label || a.address}</span></Chip>)}</div>
      <div className="text-[13px] font-bold">{t('sharePerms')}</div>
      <div className="flex flex-wrap gap-2">{PERMS.map((p) => <Chip key={p} on={perms.includes(p)} onClick={() => p !== 'read' && setPerms(togg(perms, p))}>{t(PERM_KEY[p])}</Chip>)}</div>
      {ids.length > 0 && <><div className="text-[13px] font-bold">{t('shareAddrPerm')}</div><p className="-mt-2 text-[11.5px] text-[var(--muted)]">{t('shareAddrPermHint')}</p>
        {ids.map((id) => { const a = S.addresses.find((x) => x.id === id); const v = ap[id] ?? null; return (
          <div key={id} className="rounded-[14px] bg-[var(--surface-2)] p-2.5"><div className="pb-1.5 font-mono text-[12px]" dir="ltr">{a?.address ?? id}</div>
            <div className="flex flex-wrap gap-1.5"><Chip on={v === null} onClick={() => setAp({ ...ap, [id]: null })}>{t('sharePermInherit')}</Chip>
              {PERMS.map((p) => <Chip key={p} on={!!v?.includes(p)} onClick={() => { if (p === 'read') return; const base = v ?? [...perms]; setAp({ ...ap, [id]: Array.from(new Set(['read', ...togg(base, p)])) }) }}>{t(PERM_KEY[p])}</Chip>)}</div></div>) })}</>}
      <div className="text-[13px] font-bold">{t('shareDevices')}</div>
      <Seg value={dev} onChange={setDev} options={[[0, t('shareDev0')], [1, num(1)], [2, num(2)], [3, num(3)]]} />
      <div className="flex items-center gap-2"><b className="flex-1 text-[13px]">{t('shareDevicesTitle')} · {num(sess?.length ?? 0)}</b><button className="g-icon !size-9" onClick={loadSess}><Icon i={Refresh01Icon} className="size-4" /></button></div>
      {sess && !sess.length && <p className="text-[12px] text-[var(--muted)]">{t('shareDevicesEmpty')}</p>}
      {sess?.map((x) => <Line key={x.token} title={<span dir="ltr" className="text-[13px]">{x.ip}</span>} desc={`${timeAgo(x.created_at)} · ${dhms(x.left_ms)}`}><Btn size="sm" kind="ghost" className="text-[var(--danger)]" onClick={() => api.del(`/api/share/${share.id}/sessions/${x.token}`).then(() => { toast(t('shareDeviceDisabled')); loadSess() })}>{t('shareDeviceDisable')}</Btn></Line>)}
      <Field label={t('shareNote')} value={note} onChange={(v) => setNote(v.slice(0, 240))} area rows={2} />
      <div className="text-[13px] font-bold">{t('shareExpiry')}</div>
      <div className="scroll flex gap-2 overflow-x-auto">{EXP.map(([h, k]) => <Chip key={k} onClick={() => { setExp(h ? Date.now() + h * 3600000 : null); setExact(''); toast(`${t('sharePicked')} ${t(k)}`) }}>{t(k)}</Chip>)}</div>
      <div className="text-[12px] text-[var(--muted)]">{t('shareCustomExact')}</div>
      <input type="datetime-local" dir="ltr" value={exact} onChange={(e) => setExact(e.target.value)} className="g-input h-11 rounded-[12px] px-3" />
      <div className="flex gap-2"><Btn className="flex-1" onClick={onClose}>{t('cancel')}</Btn><Btn kind="primary" className="flex-1" onClick={save}>{t('save')}</Btn></div>
      <Sheet open={regen} onClose={() => setRegen(false)} title={`${t('shareRegen')} — ${share.label || share.username}`}>
        <p className="text-[12.5px] leading-6 text-[var(--muted)]">{t('shareRegenHint')}</p>
        <div className="flex items-end gap-2"><div className="flex-1"><Field label={t('username')} value={ru} onChange={setRu} dir="ltr" /></div><button className="g-icon mb-1" onClick={() => setRu(genUser())}><Icon i={Dice} className="size-5" /></button></div>
        <div className="flex items-end gap-2"><div className="flex-1"><Field label={t('password')} value={rp} onChange={setRp} dir="ltr" /></div><button className="g-icon mb-1" onClick={() => setRp(genPass())}><Icon i={Dice} className="size-5" /></button></div>
        <Line title={t('shareRegenKick')}><Toggle on={rk} onChange={setRk} /></Line>
        <Btn kind="primary" onClick={() => api.post(`/api/share/${share.id}/regenerate`, { username: ru, password: rp, kick: rk }).then((r) => { setRegen(false); onCreds({ title: t('shareRegenDone'), username: r.username, password: r.password }); onClose() }).catch((e) => toast(err(e)))}>{t('shareRegen')}</Btn>
      </Sheet>
    </Sheet>
  )
}

// ───────── general ─────────
function General() {
  const S = useStore()
  const [set, setSet] = useState<any>(null)
  const [ov, setOv] = useState<any>(null)
  const [st, setSt] = useState<any>(null)
  const [quota, setQuota] = useState('')
  const [del, setDel] = useState<any>(null)
  const loadSt = () => api.get('/api/storage').then((r) => { setSt(r.storage); setQuota(String(r.storage.quota_mb)) }).catch(() => setSt(false))
  useEffect(() => {
    api.get('/api/admin/settings').then((r) => setSet(r.settings)).catch((e) => toast(err(e)))
    api.get('/api/admin/overview').then((r) => setOv(r.overview)).catch(() => {})
    loadSt()
  }, [])
  const KIND: Record<string, string> = { body: '#8fb8d8', image: '#93c793', video: '#dd9a9a', audio: '#b3a1d1', pdf: '#e57373', doc: '#dcb567', archive: '#a1887f', other: '#9e9e9e' }
  return (
    <>
      {ov && (
        <div className="mx-4 mb-3 grid grid-cols-3 gap-2">
          {[[t('navAddresses'), ov.addresses], [t('temporary'), ov.temp_addresses], [t('navMail'), ov.emails], [t('noted'), ov.notes], [t('navVault'), ov.totp_entries], [t('storageUsed'), fmtBytes(ov.storage_bytes)]].map(([l, v], k) => (
            <div key={k} className="g-card flex flex-col items-center rounded-[16px] py-3"><b className="text-[17px]">{typeof v === 'number' ? num(v) : v}</b><span className="text-center text-[10.5px] text-[var(--muted)]">{l}</span></div>
          ))}
        </div>
      )}
      {st && (
        <Card title={t('storageTitle')} action={<Tag tone={st.full ? 'err' : st.low ? 'warn' : 'ok'}>{st.full ? t('storageStateFull') : st.low ? t('storageStateLow') : t('storageStateOk')}</Tag>}>
          {(st.low || st.full) && <p className="my-2 rounded-[12px] bg-amber-400/15 p-2.5 text-[12.5px] leading-6">{st.full ? t('storageFullWarn') : t('storageLowWarn')}</p>}
          <div className="flex items-center gap-3 py-3">
            <b className="text-[22px]">{num(st.pct)}٪</b>
            <div className="min-w-0 flex-1"><div className="text-[13px]">{fmtBytes(st.used_bytes)} {t('storageOf')} {fmtBytes(st.quota_bytes)}</div>
              <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-[var(--surface-2)]" dir="ltr">{(st.kinds ?? []).map((k: any) => <span key={k.kind} style={{ width: `${(k.bytes / Math.max(1, st.quota_bytes)) * 100}%`, background: KIND[k.kind] }} />)}</div></div>
          </div>
          {(st.kinds ?? []).filter((k: any) => k.bytes).map((k: any) => <Line key={k.kind} title={<span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: KIND[k.kind] }} />{t('stKind_' + k.kind)}</span>} desc={`${num(k.count)} ×`}>{fmtBytes(k.bytes)}</Line>)}
          <Line title={t('storageQuota')}><NumIn value={quota} onChange={setQuota} min={10} max={10000} /><Btn size="sm" onClick={() => api.post('/api/storage/quota', { quota_mb: +quota }).then(() => { toast(t('settingsSaved')); loadSt() }).catch((e) => toast(err(e)))}>{t('save')}</Btn></Line>
          <Line title={t('storageAutoCleanT')} desc={t('storageAutoCleanD')}><Toggle on={!!st.auto_clean} onChange={(v) => api.post('/api/storage/autoclean', { on: v }).then(() => { setSt({ ...st, auto_clean: v }); toast(t('settingsSaved')) })} /></Line>
          <Line title={t('storageManualT')} desc={t('storageManualD')}><Btn size="sm" onClick={() => api.post('/api/storage/clean').then((r) => { toast(r.deleted > 0 ? t('storageCleaned', { n: num(r.deleted), s: fmtBytes(r.freed) }) : t('storageCleanNone')); loadSt() }).catch((e) => toast(err(e)))}>{t('storageCleanNow')}</Btn></Line>
          {st.biggest?.length > 0 && <><div className="pt-3 text-[13px] font-bold">{t('storageBiggest')}</div>
            {st.biggest.map((b: any) => <Line key={b.id} title={<span className="line-clamp-1" dir="auto">{b.subject || '(no subject)'}</span>} desc={fmtBytes(b.size)}><Btn size="sm" onClick={() => S.openMail(b.id)}>{t('openMail')}</Btn><button className="g-icon !size-9 text-[var(--danger)]" onClick={() => setDel(b)}><Icon i={Delete02Icon} className="size-4" /></button></Line>)}</>}
        </Card>
      )}
      {set && <GeneralForm set={set} />}
      <Confirm open={!!del} title={t('delOneConfirm')} yes={t('delete')} onNo={() => setDel(null)} onYes={() => { const b = del; setDel(null); api.del('/api/emails/' + b.id).then(() => { toast(t('deletedN')); loadSt() }) }} />
    </>
  )
}
function GeneralForm({ set }: { set: any }) {
  const [v, setV] = useState({ temp_ttl_default: String(set.temp_ttl_default), max_addresses: String(set.max_addresses), session_days: String(set.session_days), retention_days: String(set.retention_days) })
  const row = (k: keyof typeof v, key: string, min: number, max: number) => <Line title={t(key)}><NumIn value={v[k]} onChange={(x) => setV({ ...v, [k]: x })} min={min} max={max} /></Line>
  return (
    <Card title={t('general')}>
      {row('temp_ttl_default', 'defaultTtl', 1, 8760)}
      {row('max_addresses', 'maxAddresses', 1, 1000)}
      {row('session_days', 'sessionDays', 1, 365)}
      {row('retention_days', 'retention', 0, 3650)}
      <div className="flex flex-wrap gap-2 py-3">
        <Btn kind="primary" onClick={() => api.put('/api/admin/settings', Object.fromEntries(Object.entries(v).map(([a, b]) => [a, +b]))).then(() => toast(t('settingsSaved'))).catch((e) => toast(err(e)))}>{t('saveSettings')}</Btn>
        <Btn onClick={() => api.post('/api/admin/cleanup').then(() => toast(t('cleanupDone'))).catch((e) => toast(err(e)))}>{t('runCleanup')}</Btn>
      </div>
    </Card>
  )
}

// ───────── sending ─────────
type Ident = { id?: string; provider: 'brevo' | 'resend'; api_key: string; from_email: string; from_name: string; key_set: boolean; fresh?: boolean; check?: any; checking?: boolean }
function Sending() {
  const S = useStore()
  const [rows, setRows] = useState<Ident[] | null>(null)
  const [testAs, setTestAs] = useState('')
  const [testTo, setTestTo] = useState('')
  const load = () => api.get('/api/admin/settings').then((r) => { const l = (r.settings.sending_identities ?? []).map((x: any) => ({ ...x, api_key: '' })); setRows(l); setTestAs(l[0]?.id ?? '') }).catch((e) => { toast(err(e)); setRows([]) })
  useEffect(() => { load() }, [])
  if (!rows) return <div className="flex justify-center py-16"><Spinner /></div>
  const upd = (i: number, p: Partial<Ident>) => setRows(rows.map((r, k) => (k === i ? { ...r, ...p } : r)))
  const ready = rows.some((r) => r.key_set)
  const EM = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const check = async (i: number) => {
    const r = rows[i]; upd(i, { checking: true, check: null })
    try { const x = await api.post('/api/admin/send-check', { identity_id: r.fresh ? undefined : r.id, provider: r.provider, from_email: r.from_email, api_key: r.api_key || undefined }); upd(i, { checking: false, check: x.check }) }
    catch (e) { upd(i, { checking: false, check: { ran: false, detail: err(e) } }) }
  }
  const save = async () => {
    const payload = rows.filter((r) => r.from_email && (r.api_key || r.key_set)).map((r) => ({ ...(r.fresh ? {} : { id: r.id }), provider: r.provider, from_email: r.from_email.toLowerCase(), from_name: r.from_name || 'Cmail', ...(r.api_key ? { api_key: r.api_key } : {}) }))
    try {
      await api.put('/api/admin/settings', { sending_identities: payload })
      const s = await api.get('/api/setup/status'); S.setSendReady(!!s.sending_ready)
      toast(t('settingsSaved')); load()
    } catch (e) { toast(err(e)) }
  }
  return (
    <>
      <Card title={t('sending')} action={<Tag tone={ready ? 'ok' : 'warn'}>{ready ? t('sendOpenTitle') : t('sendLockedTitle')}</Tag>}
        sub={lang() === 'fa' ? 'هر سرویس ارسال = یک فرستنده + یک کلید API. فقط صندوق‌هایی روی دامنه‌ی همین فرستنده‌ها می‌توانند ایمیل بفرستند. با «بررسی API» ببین کلید معتبر است و فرستنده واقعاً ثبت شده.' : 'Each sending service is one sender plus one API key. Only mailboxes on those senders\u2019 domains can send. "Check API" shows the key is valid and the sender is registered.'}>
        <div className="py-2 text-[13px] font-bold">{t('sendGuideTitle')}</div>
        {['sendGuide1', 'sendGuide2', 'sendGuide3'].map((k, n) => <p key={k} className="flex gap-2 pb-1.5 text-[12.5px] leading-6"><b className="text-[var(--accent)]">{num(n + 1)}</b><span>{t(k)}</span></p>)}
        <div className="flex flex-wrap gap-2 pb-3">
          {[['Brevo — Senders', 'https://help.brevo.com/hc/en-us/articles/12163873383186'], ['Resend — Domains', 'https://app.resend.com/domains'], ['Brevo — API keys', 'https://app.brevo.com/settings/keys/api'], ['Resend — API keys', 'https://app.resend.com/api-keys']].map(([l, u]) => <Chip key={u} onClick={() => native.external(u)}>{l}</Chip>)}
        </div>
      </Card>
      {!rows.length && <p className="px-6 pb-3 text-center text-[13px] text-[var(--muted)]">{t('sendIdentNone')}</p>}
      {rows.map((r, i) => {
        const d = r.from_email.split('@')[1]
        return (
          <Card key={r.id ?? 'n' + i}>
            <div className="flex items-center gap-2 pt-2">
              <Seg value={r.provider} onChange={(v) => upd(i, { provider: v })} options={[['brevo', 'Brevo'], ['resend', 'Resend']]} className="flex-1" />
              <Tag tone={r.key_set ? 'ok' : 'warn'}>{r.key_set ? t('identKeySet') : t('identKeyMissing')}</Tag>
              <button className="g-icon !size-9 text-[var(--danger)]" title={t('sendIdentRemove')} onClick={() => setRows(rows.filter((_, k) => k !== i))}><Icon i={Delete02Icon} className="size-4" /></button>
            </div>
            <div className="flex flex-col gap-3 py-3">
              <Field label={t('sendFieldEmail')} value={r.from_email} onChange={(v) => upd(i, { from_email: v.toLowerCase().trim() })} dir="ltr" placeholder="mail@your-domain.com" inputMode="email" />
              <p className="-mt-2 text-[11.5px] leading-5 text-[var(--muted)]">{!r.from_email ? t('sendGuide2Hint') : !EM.test(r.from_email) ? t('sendEmailBad') : t('sendEmailOk', { d })}</p>
              <Field label={t('sendFieldName')} value={r.from_name} onChange={(v) => upd(i, { from_name: v })} placeholder="Cmail" />
              <Field label={t('sendFieldKey')} value={r.api_key} onChange={(v) => upd(i, { api_key: v })} type="password" dir="ltr" placeholder={r.key_set ? t('identKeySaved') : 'API key'} />
              <Btn size="sm" disabled={!r.from_email || (!r.api_key && !r.key_set) || r.checking} onClick={() => check(i)}>{r.checking ? <><Spinner className="size-4" />{t('checkRunning')}</> : <><Icon i={Shield01Icon} className="size-4" />{t('checkApi')}</>}</Btn>
              {r.check && (
                <div className="rounded-[12px] bg-[var(--surface-2)] p-3 text-[12.5px] leading-6">
                  {!r.check.ran ? <p className="text-[var(--danger)]">{t('checkFail')}{r.check.detail ? ' — ' + r.check.detail : ''}</p> : <>
                    <p className={r.check.key_valid ? 'text-[#30d158]' : 'text-[var(--danger)]'}>{r.check.key_valid ? t('checkKeyOk') : t('checkKeyBad')}{!r.check.key_valid && r.check.detail ? ' — ' + r.check.detail : ''}</p>
                    {r.check.key_valid && <p className={r.check.registered ? 'text-[#30d158]' : 'text-amber-500'}>{r.check.registered ? t('checkRegistered') : t('checkNotRegistered')}</p>}
                    {(r.check.items ?? []).slice(0, 10).map((it: any, k: number) => <p key={k} dir="ltr" className="text-[var(--muted)]">{it.label} · {it.state}</p>)}
                  </>}
                </div>
              )}
            </div>
          </Card>
        )
      })}
      <div className="mx-4 mb-3 flex flex-col gap-2">
        <Btn onClick={() => setRows([...rows, { provider: 'brevo', api_key: '', from_email: '', from_name: 'Cmail', key_set: false, fresh: true, id: 'new-' + Date.now() }])}><Icon i={PlusSignIcon} className="size-4" />{t('sendIdentAdd')}</Btn>
        <Btn kind="primary" onClick={save}>{t('saveSettings')}</Btn>
        <p className="text-center text-[11.5px] leading-5 text-[var(--muted)]">{t('sendSaveHint')}</p>
      </div>
      <Card title={t('testSend')}>
        <div className="flex flex-col gap-3 py-3">
          <div className="text-[12.5px] text-[var(--muted)]">{t('sendTestAs')}</div>
          {rows.filter((r) => r.from_email && !r.fresh).length ? <Seg value={testAs} onChange={setTestAs} options={rows.filter((r) => r.from_email && !r.fresh).map((r) => [r.id!, `${r.provider} — ${r.from_email}`] as [string, string])} /> : <p className="text-[12.5px]">{t('sendIdentNone')}</p>}
          <Field label={t('testTo')} value={testTo} onChange={setTestTo} dir="ltr" inputMode="email" />
          <Btn disabled={!testTo} onClick={() => api.post('/api/admin/test-send', { to: testTo, identity_id: testAs || undefined }).then(() => toast(t('testOk'))).catch((e) => toast(err(e)))}><Icon i={MailSend01Icon} className="size-4" />{t('testSend')}</Btn>
        </div>
      </Card>
      <Card title={t('delivTitle')} sub={t('delivIntro')}>
        <div className="py-2 text-[13px] font-bold">{t('delivDmarcHead')}</div>
        <button className="w-full rounded-[12px] bg-[var(--surface-2)] p-3 text-start font-mono text-[12px]" dir="ltr" onClick={() => copyText('v=DMARC1; p=none;', t('delivCopied'))}>_dmarc.your-domain.com TXT v=DMARC1; p=none;</button>
        <p className="py-2 text-[12px] leading-6 text-[var(--muted)]">{t('delivDmarcHint')}</p>
        <div className="py-1 text-[13px] font-bold">{t('delivTipsHead')}</div>
        {[1, 2, 3, 4, 5].map((n) => <p key={n} className="pb-1.5 text-[12.5px] leading-6">• {t('delivTip' + n)}</p>)}
      </Card>
    </>
  )
}

export { LockIcon, HardDriveIcon }

// ───────── how mail looks and behaves on this phone ─────────
function MailPrefs() {
  const P = usePrefs()
  const fa = lang() === 'fa'
  const acts: { value: SwipeAct; label: string }[] = [{ value: 'delete', label: fa ? 'حذف' : 'Delete' }, { value: 'read', label: fa ? 'خوانده' : 'Read' }, { value: 'archive', label: fa ? 'بایگانی' : 'Archive' }, { value: 'star', label: fa ? 'ستاره' : 'Star' }, { value: 'none', label: fa ? 'هیچ' : 'None' }]
  const Chips = <K extends keyof Prefs>({ k, opts }: { k: K; opts: { value: Prefs[K]; label: string }[] }) => (
    <div className="scroll -mx-1 flex gap-1.5 overflow-x-auto px-1 py-1">{opts.map((o) => <button key={String(o.value)} className={`g-chip ${P[k] === o.value ? 'is-on' : ''}`} onClick={() => { setPref(k, o.value); native.haptic('tick') }}>{o.label}</button>)}</div>
  )
  return (
    <>
      <div className="mx-4 mb-3 overflow-hidden rounded-[20px] border border-[var(--line)]">
        <div className="pointer-events-none bg-[var(--surface)] py-1">
          {[0, 1].map((n) => (
            <div key={n} className={`flex gap-3 px-4 ${P.density === 'compact' ? 'py-2' : 'py-3'}`}>
              {P.avatars ? <Avatar name={n ? 'Sara' : 'GitHub'} size={P.density === 'compact' ? 32 : 40} /> : <span className={`mt-2 size-2 rounded-full ${n ? 'bg-transparent' : 'bg-[var(--accent)]'}`} />}
              <div className="min-w-0 flex-1">
                <div className="flex justify-between"><b className="text-[14.5px]">{n ? 'Sara' : 'GitHub'}</b><span className="text-[12px] text-[var(--muted)]">{n ? num(9) + ':' + num(41) : num(12) + ':' + num(5)}</span></div>
                <p className={`truncate text-[14px] ${n ? '' : 'font-bold'}`}>{n ? (fa ? 'عکس‌های سفر' : 'Trip photos') : (fa ? 'کد ورود شما' : 'Your sign-in code')}</p>
                {P.preview > 0 && <p className={`${P.preview === 2 ? 'line-clamp-2' : 'truncate'} text-[13.5px] text-[var(--muted)]`}>{fa ? 'این یک پیش‌نمایش از متن نامه است تا ببینی فهرست چطور دیده می‌شود و چند خط از آن پیداست.' : 'This is a preview of the letter so you can see how the list reads and how many lines show.'}</p>}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-[var(--line)] px-4 py-1.5 text-center text-[11.5px] text-[var(--muted)]">{fa ? 'پیش‌نمایش زنده' : 'Live preview'}</div>
      </div>
      <Card title={fa ? 'فهرست نامه‌ها' : 'Mail list'}>
        <Line title={fa ? 'تراکم' : 'Density'}><Chips k="density" opts={[{ value: 'comfy', label: fa ? 'راحت' : 'Comfy' }, { value: 'compact', label: fa ? 'فشرده' : 'Compact' }]} /></Line>
        <Line title={fa ? 'خطوط پیش‌نمایش' : 'Preview lines'}><Chips k="preview" opts={[{ value: 0, label: fa ? 'هیچ' : 'None' }, { value: 1, label: num(1) }, { value: 2, label: num(2) }]} /></Line>
        <Line title={fa ? 'چهره‌ی فرستنده در فهرست' : 'Sender faces in the list'}><Toggle on={P.avatars} onChange={(v) => setPref('avatars', v)} /></Line>
        <Line title={fa ? 'بخش‌بندی امروز و دیروز' : 'Today / yesterday sections'}><Toggle on={P.sections} onChange={(v) => setPref('sections', v)} /></Line>
      </Card>
      <Card title={fa ? 'کشیدن نامه' : 'Swipe actions'} sub={fa ? 'هر سمت، کاری که آیکونش پیدا می‌شود را انجام می‌دهد.' : 'Each side does what its icon shows.'}>
        <div className="py-2"><b className="text-[13.5px]">{fa ? 'کشیدن به راست' : 'Swipe right'}</b><Chips k="swipeR" opts={acts} /></div>
        <div className="py-2"><b className="text-[13.5px]">{fa ? 'کشیدن به چپ' : 'Swipe left'}</b><Chips k="swipeL" opts={acts} /></div>
        <Line title={fa ? 'پرسیدن پیش از حذف' : 'Ask before deleting'}><Toggle on={P.confirmDelete} onChange={(v) => setPref('confirmDelete', v)} /></Line>
      </Card>
      <Card title={fa ? 'صفحه‌ی نامه' : 'The letter page'}>
        <Line title={fa ? 'اندازه‌ی متن نامه' : 'Letter text size'}><Chips k="readerSize" opts={[{ value: 90, label: fa ? 'کوچک' : 'S' }, { value: 100, label: fa ? 'عادی' : 'M' }, { value: 115, label: fa ? 'بزرگ' : 'L' }, { value: 130, label: fa ? 'خیلی بزرگ' : 'XL' }]} /></Line>
        <Line title={fa ? 'جا شدن در عرض صفحه' : 'Fit to screen width'} desc={fa ? 'خبرنامه‌های پهن کوچک می‌شوند تا کامل دیده شوند' : 'Wide newsletters shrink to show whole'}><Toggle on={P.readerFit} onChange={(v) => setPref('readerFit', v)} /></Line>
        <Line title={fa ? 'جزئیات فرستنده باز باشد' : 'Show sender details open'}><Toggle on={P.readerDetails} onChange={(v) => setPref('readerDetails', v)} /></Line>
      </Card>
      <Card title={fa ? 'حساب‌ها' : 'Accounts'}>
        <Line title={fa ? 'صندوق شروع' : 'Open on'}><Chips k="startBox" opts={[{ value: 'inbox', label: fa ? 'همه' : 'All' }, { value: 'unread', label: fa ? 'نخوانده' : 'Unread' }, { value: 'last', label: fa ? 'آخرین' : 'Last' }]} /></Line>
        <Line title={fa ? 'شمار نخوانده روی نوار پایین' : 'Unread count on the tab bar'}><Toggle on={P.unreadBadge} onChange={(v) => setPref('unreadBadge', v)} /></Line>
      </Card>
    </>
  )
}


/** 1.0.6 — the alert health report: what the phone needs for mail to ring with the app closed, each link live, each fixable in one tap. */
function NotifHealth({ open, onClose }: { open: boolean; onClose: () => void }) {
  const fa = lang() === 'fa'
  const [r, setR] = useState<any>(null)
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!open) return
    const read = () => { try { setR(JSON.parse((window as any).Native?.notifReport?.() || 'null')) } catch { setR(null) } setTick((x) => x + 1) }
    try { (window as any).Native?.checkNow?.() } catch { /* */ }
    read(); const iv = setInterval(read, 1500)
    return () => clearInterval(iv)
  }, [open])
  const ago = (at: number) => { if (!at) return fa ? 'هنوز نه' : 'not yet'; const s = Math.max(0, Math.round((Date.now() - at) / 1000)); return s < 60 ? `${num(s)} ${fa ? 'ثانیه پیش' : 's ago'}` : `${num(Math.round(s / 60))} ${fa ? 'دقیقه پیش' : 'min ago'}` }
  const chk = r ? (r.chkCode === 200 ? 'ok' : r.chkCode === 0 ? 'wait' : 'bad') : 'wait'
  const chkWhy = r && r.chkCode !== 200 && r.chkCode !== 0 ? (r.chkCode === -2 ? (fa ? 'نشست پیدا نشد؛ یک بار دوباره وارد شو' : 'No session; sign in again') : r.chkCode === -1 ? (fa ? 'اینترنت یا پنل در دسترس نیست' : 'No connection to your panel') : r.chkCode === 401 ? (fa ? 'نشست منقضی شده؛ دوباره وارد شو' : 'Session expired; sign in again') : `HTTP ${r.chkCode}`) : ''
  const rows: { k: string; t: string; d: string; s: 'ok' | 'bad' | 'wait'; fix?: () => void; fixT?: string }[] = r ? [
    { k: 'perm', t: fa ? 'اجازه‌ی اعلان' : 'Notification permission', d: fa ? 'اندروید اجازه‌ی نشان دادن اعلان را داده' : 'Android lets Cmail show alerts', s: r.granted ? 'ok' : 'bad', fix: () => native.askNotify(), fixT: fa ? 'اجازه بده' : 'Allow' },
    { k: 'chan', t: fa ? 'کانال «نامه‌های تازه»' : '“New mail” channel', d: fa ? 'صدا و نمایش روی صفحه روشن است' : 'Sound and heads-up are on', s: r.channel ? 'ok' : 'bad', fix: () => native.test(), fixT: fa ? 'آزمایش' : 'Test' },
    { k: 'watch', t: fa ? 'نگهبان آنی (هر ۲۰ ثانیه)' : 'Instant watcher (every 20 s)', d: r.watching ? (fa ? 'در حال کار، حتی با برنامه‌ی بسته' : 'Running, even with the app closed') : (fa ? 'خاموش است؛ فقط بررسی‌های دوره‌ای انجام می‌شود' : 'Off; only periodic checks run'), s: r.watching ? 'ok' : 'bad', fix: () => { native.set('notify', true); native.set('instant', true) }, fixT: fa ? 'روشن کن' : 'Turn on' },
    { k: 'bat', t: fa ? 'بدون محدودیت باتری' : 'No battery restriction', d: fa ? 'تا اندروید برنامه‌ی بسته را نکشد' : 'So Android never kills the closed app', s: r.batteryOk ? 'ok' : 'bad', fix: () => native.askBattery(), fixT: fa ? 'اجازه بده' : 'Allow' },
    { k: 'sess', t: fa ? 'نشست ورود' : 'Signed-in session', d: fa ? 'برای خواندن نامه‌ها در پس‌زمینه' : 'Used to read mail in the background', s: r.session ? 'ok' : 'bad' },
    { k: 'chk', t: fa ? 'آخرین بررسی با پنل' : 'Last check with your panel', d: chk === 'ok' ? ago(r.chkAt) : chk === 'wait' ? (fa ? 'در حال بررسی…' : 'Checking…') : chkWhy, s: chk, fix: () => (window as any).Native?.checkNow?.(), fixT: fa ? 'دوباره' : 'Retry' },
  ] : []
  const good = rows.filter((x) => x.s === 'ok').length
  const all = rows.length && good === rows.length
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="flex flex-col items-center gap-2 pb-1 text-center">
        <div className={`nh-ring ${all ? 'is-ok' : ''}`} style={{ ['--p' as any]: rows.length ? good / rows.length : 0 }}><Icon i={Notification03Icon} className="size-7" /></div>
        <h3 className="text-[19px] font-black">{all ? (fa ? 'اعلان‌ها آماده‌اند ✨' : 'Alerts are ready ✨') : (fa ? 'وضعیت اعلان‌ها' : 'Alert status')}</h3>
        <p className="text-[12.5px] text-[var(--muted)]">{fa ? `${num(good)} از ${num(rows.length || 6)} مورد درست است` : `${good} of ${rows.length || 6} links are healthy`}{r?.lockon ? (fa ? ' · قفل روشن: اعلان‌ها خصوصی‌اند' : ' · Lock on: alerts are private') : ''}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        {rows.map((x, k) => (
          <div key={x.k} className={`nh-row is-${x.s}`} style={{ animationDelay: k * 60 + 'ms' }}>
            <span className="nh-dot">{x.s === 'ok' ? '✓' : x.s === 'wait' ? <Spinner className="size-3.5" /> : '!'}</span>
            <div className="min-w-0 flex-1"><b className="block text-[13.5px]">{x.t}</b><span className="block truncate text-[11.5px] text-[var(--muted)]">{x.d}</span></div>
            {x.s !== 'ok' && x.fix && <Btn size="sm" kind="primary" onClick={() => { native.haptic('tick'); x.fix!() }}>{x.fixT}</Btn>}
          </div>
        ))}
      </div>
      <Btn kind={all ? 'primary' : 'ghost'} onClick={() => { native.haptic('ok'); native.test(); toast(t('notifTestSent')) }}>{fa ? 'ارسال اعلان آزمایشی' : 'Send a test alert'}</Btn>
    </Sheet>
  )
}
