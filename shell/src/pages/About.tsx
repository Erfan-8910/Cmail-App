import { useEffect, useRef, useState } from 'react'
import { GithubIcon, BookOpen01Icon, Rocket01Icon, Refresh01Icon, CloudIcon, StickyNote01Icon, Key01Icon, Globe02Icon, Mail01Icon, Shield01Icon, ArrowLeft01Icon, FavouriteIcon, Clock01Icon, CommandIcon } from '@hugeicons/core-free-icons'
import GlassIcons from '@/components/farsify/glass-icons'
import { api } from '../api'
import { t } from '../i18n'
import { native } from '../native'
import { useStore } from '../store'
import { Btn, Icon, Spinner, Tag, num, lang, useTheme } from '../ui'
import { AppleSky } from './AppleSky'
import logo from '../img/logo.png'

const cmp = (a: string, b: string) => { const x = a.replace(/^v/, '').split('.').map(Number), y = b.replace(/^v/, '').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0) } return 0 }

export function Bar({ title, back }: { title: string; back?: () => void }) {
  const S = useStore()
  return (
    <div className="safe-top g-appbar flex shrink-0 items-center gap-1 px-1.5 pb-1">
      <button className="g-icon" onClick={back ?? S.openDrawer}><Icon i={ArrowLeft01Icon} className={`size-[22px] ${lang() === 'fa' ? 'rotate-180' : ''}`} /></button>
      <h2 className="flex-1 truncate px-1 text-[20px] font-medium">{title}</h2>
    </div>
  )
}

export function AboutPage() {
  const S = useStore()
  const V0 = S.version || '3.3.3'
  const V = (typeof window !== 'undefined' && (window as any).__cmailWorkerV) || V0
  const [upd, setUpd] = useState<'idle' | 'run' | { latest: string } | 'err'>('idle')
  const check = async () => {
    setUpd('run')
    try { const r = await api.get('/api/update-check?force=1'); setUpd({ latest: r.latest || r.current }) }
    catch { try { const r = await fetch('https://api.github.com/repos/Erfan-8910/Cmail/releases/latest').then((x) => x.json()); setUpd({ latest: r.tag_name }) } catch { setUpd('err') } }
  }
  const [cur, setCur] = useState<string>('')
  useEffect(() => { let hit = false; try { const c = JSON.parse(localStorage.getItem('cmail_upd_check') || 'null'); if (c && Date.now() - c.at < 600000) { setUpd({ latest: c.latest }); hit = true } } catch { /* */ } if (!hit) check(); api.get('/api/update-check').then((r) => r.current && setCur(r.current)).catch(() => {}) }, [])
  useEffect(() => { if (typeof upd === 'object') localStorage.setItem('cmail_upd_check', JSON.stringify({ at: Date.now(), latest: upd.latest })) }, [upd])
  const feats: [any, string][] = [[Mail01Icon, 'f8'], [Clock01Icon, 'f1'], [StickyNote01Icon, 'f2'], [Key01Icon, 'f3'], [Globe02Icon, 'f4'], [CommandIcon, 'f7'], [Mail01Icon, 'f5'], [Shield01Icon, 'f6']]
  const { dark } = useTheme()
  const sc = useRef<HTMLDivElement>(null)
  const palette = ['#2fbf71', '#f59e0b', '#8b5cf6', '#3b82f6', '#ec4899', '#14b8a6', '#2fbf71', '#ef4444']
  return (
    <div className="about-page apple-about relative flex h-full flex-col overflow-hidden">
      <AppleSky />
      <div className="relative z-[1]"><Bar title={t('navAbout')} back={() => S.go('mail')} /></div>
      <div ref={sc} className="scroll relative z-[1] flex-1 overflow-y-auto px-4 pb-36">
        <section className="about-glass mt-2 flex flex-col items-center gap-3 rounded-[30px] px-5 pt-8 pb-6 text-center">
          <div className="relative">
            {/* liquid drops orbiting the logo, melting into each other (SVG goo) */}
            <svg className="about-goo" viewBox="0 0 200 200" aria-hidden>
              <defs><filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" /><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" /></filter></defs>
              <g filter="url(#goo)">{[0, 1, 2, 3, 4].map((k) => <circle key={k} className={`ag-drop d${k}`} cx="100" cy="100" r={k % 2 ? 11 : 15} />)}<circle className="ag-core" cx="100" cy="100" r="50" /></g>
            </svg>
            <span className="about-ring" /><span className="about-ring r2" />
            <img src={logo} alt="Cmail" className="about-logo relative size-28" />
          </div>
          <h1 className="about-title mt-2 text-[34px] leading-none font-black tracking-tight">Cmail</h1>
          <div className="text-[11px] font-bold tracking-[.2em] text-[var(--accent)] uppercase">{t('eyebrowAbout')}</div>
          <p className="max-w-sm text-[14px] leading-7 text-[var(--on-2)]">{t('aboutLead')}</p>
          <div className="flex flex-wrap justify-center gap-1.5"><Tag tone="acc">Worker v{num(cur || V)}</Tag><Tag tone="ok">Android v{num(native.state().version)}</Tag><Tag>{t('aboutOpen')}</Tag></div>
        </section>

        <div className="mt-5 flex justify-center">
          <GlassIcons theme={dark ? 'dark' : 'light'} size={64} columns={4} labels="always" items={[
            { icon: <Icon i={GithubIcon} className="size-7" />, label: 'GitHub', color: 'graphite', onClick: () => native.external('https://github.com/Erfan-8910/CMail') },
            { icon: <Icon i={Rocket01Icon} className="size-7" />, label: 'Releases', color: 'green', onClick: () => native.external('https://github.com/Erfan-8910/Cmail/releases') },
            { icon: <Icon i={BookOpen01Icon} className="size-7" />, label: t('navHelp'), color: 'blue', onClick: () => S.go('help') },
            { icon: <Icon i={CloudIcon} className="size-7" />, label: 'Climind-W', color: 'purple', onClick: () => native.external('https://github.com/Erfan-8910/Climind-W') },
          ]} />
        </div>

        <section className="about-glass mt-5 overflow-hidden rounded-[24px]">
          {([
            [CloudIcon, lang() === 'fa' ? 'ورکر Cmail (نسخه‌ی وب)' : 'Cmail Worker (web)', 'v' + num(cur || V), typeof upd === 'object' ? (cmp(upd.latest, cur || V) > 0 ? ['new', (lang() === 'fa' ? 'نسخه‌ی تازه: ' : 'New: ') + num(upd.latest)] : ['ok', lang() === 'fa' ? 'به‌روز است' : 'Up to date']) : upd === 'run' ? ['run', t('updChecking')] : upd === 'err' ? ['err', t('updErr')] : null],
            [Mail01Icon, lang() === 'fa' ? 'اپ اندروید' : 'Android app', 'v' + num(native.state().version), null],
          ] as const).map(([ic, l, v, st], k) => (
            <div key={k} className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3.5 last:border-0">
              <span className="feat-ic flex size-10 shrink-0 items-center justify-center rounded-[13px]" style={{ ['--fc' as any]: k ? '#3b82f6' : '#2fbf71' }}><Icon i={ic} className="size-5" /></span>
              <div className="min-w-0 flex-1"><div className="text-[12px] text-[var(--muted)]">{l}</div><b className="text-[16px]" dir="ltr">{v}</b></div>
              {st && <span className={`upd-pill is-${st[0]}`}>{st[0] === 'run' ? <Spinner className="size-3.5" /> : <i />}{st[1]}</span>}
            </div>
          ))}
        </section>

        <section className="about-glass mt-3 rounded-[24px] p-4">
          <b className="text-[15px]">{t('updTitle')}</b>
          <p className="text-[12.5px] leading-6 text-[var(--muted)]">{t('updSub')}</p>
          <div className="flex flex-wrap items-center gap-2 pt-3">
            <Tag>{t('updCurrent')} v{num(cur || V)}</Tag>
            {typeof upd === 'object' && <Tag tone="acc">{t('updLatest')} {num(upd.latest)}</Tag>}
          </div>
          {typeof upd === 'object' && (() => {
            const c = cmp(upd.latest, cur || V)
            return c > 0 ? <div className="pt-3"><b className="text-[var(--ok)]">{t('updNew')}</b><p className="text-[12.5px] leading-6">{t('updNewSub', { v: upd.latest })}</p>
              <div className="flex gap-2 pt-2"><Btn size="sm" kind="primary" onClick={() => native.external('https://github.com/Erfan-8910/Cmail/releases')}>{t('updReleaseBtn')}</Btn></div></div>
              : c < 0 ? <p className="pt-3 text-[12.5px] leading-6">{t('updAhead', { v: upd.latest })}</p>
                : <p className="pt-3 text-[13px]"><b>{t('updUpToDate')}</b> — {t('updUpToDateSub')}</p>
          })()}
          {upd === 'err' && <p className="pt-3 text-[12.5px] text-[var(--danger)]">{t('updErr')}</p>}
          <div className="pt-3"><Btn size="sm" disabled={upd === 'run'} onClick={check}>{upd === 'run' ? <><Spinner className="size-4" />{t('updChecking')}</> : <><Icon i={Refresh01Icon} className="size-4" />{t('updCheckBtn')}</>}</Btn></div>
        </section>

        <h3 className="px-1 pt-6 pb-2 text-[15px] font-black">{t('aboutFeatures')}</h3>
        <div className="grid grid-cols-2 gap-2.5">
          {feats.map(([ic, k], n) => (
            <div key={k} className="about-glass rise rounded-[20px] p-3.5" style={{ animationDelay: `${n * 0.05}s` }}>
              <span className="feat-ic flex size-10 items-center justify-center rounded-[13px]" style={{ ['--fc' as any]: palette[n % palette.length] }}><Icon i={ic} className="size-5" /></span>
              <b className="block pt-2.5 text-[13.5px]">{t(k + 'T')}</b><p className="pt-1 text-[11.5px] leading-5 text-[var(--muted)]">{t(k + 'D')}</p>
            </div>
          ))}
        </div>

        <h3 className="px-1 pt-6 pb-2 text-[15px] font-black">{t('aboutStack')}</h3>
        <div className="flex flex-wrap gap-1.5">{['Cloudflare Workers', 'Cloudflare D1', 'Hono', 'WebCrypto', 'postal-mime', 'Kotlin', 'React', 'Liquid Glass', 'GSAP', 'FarsifyUI'].map((x) => <Tag key={x}>{x}</Tag>)}</div>

        <section className="about-glass mt-6 flex items-center gap-4 rounded-[24px] p-4">
          <span className="maker-av flex size-14 shrink-0 items-center justify-center rounded-full text-2xl font-black text-white">E</span>
          <div className="min-w-0 flex-1"><b>Erfan</b> <Tag tone="acc">{t('aboutMakerRole')}</Tag><p className="pt-1 text-[12px] leading-6 text-[var(--muted)]">{t('aboutCreatorD')}</p>
            <div className="flex flex-wrap gap-2 pt-2"><Btn size="sm" onClick={() => native.external('https://github.com/Erfan-8910')}><Icon i={GithubIcon} className="size-4" />{t('viewGithub')}</Btn><Btn size="sm" onClick={() => native.external('https://github.com/Erfan-8910/CMail')}>{t('viewProject')}</Btn></div></div>
        </section>
        <p className="flex items-center justify-center gap-1 pt-6 text-[12px] text-[var(--muted)]">{t('madeBy')} <Icon i={FavouriteIcon} className="size-3.5 fill-[#ff453a] text-[#ff453a]" /> {t('madeByTail')} · Cmail v{num(V)} · Android v{num(native.state().version)}</p>
      </div>
    </div>
  )
}
