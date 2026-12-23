import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { MinusSignIcon, MailSend01Icon } from '@hugeicons/core-free-icons'
import { t } from '../i18n'
import { Icon, Spinner, num, size as fmtBytes, T } from '../ui'
import { getSend, onSend, setSend, type SendState } from '../upload'
import { listDrafts } from '../drafts'

const pctOf = (p: NonNullable<SendState>) => p.stage === 'done' || p.stage === 'deliver' ? 100 : p.stage === 'up' && p.total ? Math.round((p.sent / p.total) * 100) : p.stage === 'prep' ? 2 : 0
const pctTxt = (n: number) => `${num(n)}${T('٪', '%', '%')}`

/** The send in motion, app-wide: a full card that can shrink to a pill while you keep using the app. */
export function SendHost({ openDraft }: { openDraft: (id: string) => void }) {
  const [p, setP] = useState<SendState>(getSend())
  useEffect(() => onSend(setP), [])
  // a finished send fades on its own; a minimized one shows its tick a moment first
  useEffect(() => {
    if (p?.stage !== 'done') return
    const tm = setTimeout(() => setSend(null), p.min ? 1800 : 1100)
    return () => clearTimeout(tm)
  }, [p?.stage, p?.min])
  if (!p) return null
  return p.min ? <SendPill p={p} /> : <SendCard p={p} openDraft={openDraft} />
}

function SendPill({ p }: { p: NonNullable<SendState> }) {
  const el = useRef<HTMLButtonElement>(null)
  const pct = pctOf(p)
  useEffect(() => { gsap.fromTo(el.current, { y: 30, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.7)' }) }, [])
  const label = p.stage === 'done' ? t('sendStDone') : p.stage === 'fail' ? t('sendFailed') : p.stage === 'deliver' ? t('sendStDeliver') : p.stage === 'prep' ? t('sendStPrep') : `${T('در حال آپلود', 'Uploading', '正在上传')} ${pctTxt(pct)}`
  const C = 2 * Math.PI * 9
  return (
    <button ref={el} onClick={() => setSend((x) => (x ? { ...x, min: false } : x))}
      className={`send-pill safe-bottom fixed start-1/2 bottom-[158px] z-[85] flex h-11 -translate-x-1/2 items-center gap-2.5 rounded-full ps-2 pe-4 rtl:translate-x-1/2 ${p.stage === 'fail' ? 'is-fail' : p.stage === 'done' ? 'is-done' : ''}`}>
      <span className="relative flex size-8 items-center justify-center">
        {p.stage === 'done' ? <span className="text-[17px] font-black text-[var(--accent)]">✓</span> : p.stage === 'fail' ? <span className="text-[17px] font-black text-[var(--danger)]">!</span> : p.stage === 'deliver' || p.stage === 'prep' ? <Spinner className="size-5 text-[var(--accent)]" /> : (
          <svg viewBox="0 0 24 24" className="size-8 -rotate-90"><circle cx="12" cy="12" r="9" fill="none" stroke="var(--surface-2)" strokeWidth="3" /><circle cx="12" cy="12" r="9" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} style={{ transition: 'stroke-dashoffset .35s' }} /></svg>
        )}
      </span>
      <span className="max-w-[46vw] truncate text-[13.5px] font-bold tabular-nums">{label}</span>
      {p.subject && p.stage !== 'fail' && <span className="max-w-[24vw] truncate text-[12px] text-[var(--muted)]" dir="auto">{p.subject}</span>}
    </button>
  )
}

function SendCard({ p, openDraft }: { p: NonNullable<SendState>; openDraft: (id: string) => void }) {
  const ring = useRef<SVGCircleElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const pct = pctOf(p)
  const C = 2 * Math.PI * 52
  useEffect(() => { gsap.fromTo(box.current, { scale: 0.9, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(1.6)' }) }, [])
  useEffect(() => { if (ring.current) gsap.to(ring.current, { strokeDashoffset: C * (1 - pct / 100), duration: 0.35, ease: 'power2.out' }) }, [pct])
  useEffect(() => { if (p.stage === 'done') gsap.fromTo(box.current!.querySelector('.ok-ic'), { scale: 0, rotate: -40 }, { scale: 1, rotate: 0, duration: 0.5, ease: 'back.out(2.2)' }) }, [p.stage])
  const steps: [string, string][] = [['prep', t('sendStPrep')], ['up', t('sendStUp')], ['deliver', t('sendStDeliver')], ['done', t('sendStDone')]]
  const idx = Math.max(0, steps.findIndex((s) => s[0] === p.stage))
  const running = p.stage === 'prep' || p.stage === 'up' || p.stage === 'deliver'
  const minimize = () => { setSend((x) => (x ? { ...x, min: true } : x)); window.dispatchEvent(new CustomEvent('cmail:send-min')) }
  const hasDraft = !!p.draftId && listDrafts().some((d) => d.id === p.draftId)
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 px-8">
      <div ref={box} className="send-card relative w-full max-w-sm rounded-[30px] p-6 text-center">
        {running && <button className="g-icon absolute end-3 top-3 !size-10" title={T('کوچک کن', 'Minimize', '最小化')} aria-label={T('کوچک کن', 'Minimize', '最小化')} onClick={minimize}><Icon i={MinusSignIcon} className="size-5" /></button>}
        <div className="relative mx-auto size-[132px]">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90">
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-2)" strokeWidth="9" />
            <circle ref={ring} cx="60" cy="60" r="52" fill="none" stroke={p.stage === 'fail' ? 'var(--danger)' : 'url(#sg)'} strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C} />
            <defs><linearGradient id="sg" x1="0" x2="1"><stop offset="0" stopColor="#2fbf71" /><stop offset="1" stopColor="#38e1b0" /></linearGradient></defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {p.stage === 'done' ? <span className="ok-ic text-[46px] text-[var(--accent)]">✓</span>
              : p.stage === 'fail' ? <span className="text-[40px] text-[var(--danger)]">!</span>
                : p.stage === 'deliver' ? <Spinner className="size-7 text-[var(--accent)]" />
                  : <Icon i={MailSend01Icon} className="size-9 text-[var(--accent)]" />}
          </div>
        </div>
        <h3 className="pt-4 text-[18px] font-bold tabular-nums">
          {p.stage === 'done' ? t('sendStDone') : p.stage === 'fail' ? t('sendFailed') : p.stage === 'deliver' ? t('sendStDeliver') : p.stage === 'prep' ? t('sendStPrep') : `${T('در حال آپلود', 'Uploading', '正在上传')} ${pctTxt(pct)}`}
        </h3>
        {p.stage === 'up' && p.total > 0 && <p className="pt-1 text-[12.5px] text-[var(--muted)]" dir="ltr">{fmtBytes(p.sent)} / {fmtBytes(p.total)}{p.rate ? ` · ${fmtBytes(p.rate)}/s` : ''}</p>}
        {p.files > 0 && p.stage !== 'fail' && <p className="pt-1 text-[12px] text-[var(--muted)]">{t('sendFiles', { n: num(p.files) })}</p>}
        {p.err && <p className="pt-2 text-[13px] leading-6 text-[var(--danger)]">{p.err}</p>}
        {p.stage !== 'fail' ? (
          <div className="flex items-center justify-between gap-1 pt-5">
            {steps.map(([k, l], i) => (
              <div key={k} className="flex flex-1 flex-col items-center gap-1">
                <span className={`h-1.5 w-full rounded-full transition-colors duration-300 ${i <= idx ? 'bg-[var(--accent)]' : 'bg-[var(--surface-2)]'}`} />
                <span className={`text-[10.5px] ${i === idx ? 'font-bold text-[var(--on)]' : 'text-[var(--muted)]'}`}>{l}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5 flex gap-2">
            {hasDraft && <button className="g-outline flex-1" onClick={() => { const id = p.draftId!; setSend(null); openDraft(id) }}>{T('باز کردن پیش‌نویس', 'Open draft', '打开草稿')}</button>}
            <button className="g-outline flex-1" onClick={() => setSend(null)}>{t('close')}</button>
          </div>
        )}
      </div>
    </div>
  )
}
