import { useEffect, useMemo, useRef, useState } from 'react'
import { UserGroupIcon, Clock01Icon, Mail01Icon, Copy01Icon, StickyNote01Icon, Logout01Icon, HelpCircleIcon, Cancel01Icon, SnowIcon, Refresh01Icon, Shield01Icon } from '@hugeicons/core-free-icons'
import { t } from '../i18n'
import { native } from '../native'
import { Btn, Icon, copyText, lang, num, toast } from '../ui'

// The guest side of shared access, exactly like the web panel (v3.x): a Dynamic-Island pill with the shared
// mailboxes, the live countdown, the admin's note and the way out; the frozen winter room when the share is
// suspended (it rechecks by itself and melts the moment the admin lifts it); an honest goodbye when it expires.

export type Share = {
  id: string; username: string; label?: string | null; address?: string; addresses?: string[]; address_ids?: string[]
  perms?: string[] | string; addr_perms?: Record<string, string[]>; note?: string | null; expires_at?: number | null
  suspended?: boolean; time_frozen?: boolean; frozen_at?: number | null; max_devices?: number
}

export function dhms(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(s / 86400)
  const p = (x: number) => String(x).padStart(2, '0')
  const core = `${p(Math.floor((s % 86400) / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`
  const iso = '\u2066' + num(core) + '\u2069'
  return lang() === 'fa' ? `${d ? num(d) + ' روز و ' : ''}${iso}` : lang() === 'zh' ? `${d ? d + ' 天 ' : ''}${iso}` : `${d ? d + 'd ' : ''}${iso}`
}
/** What is left of the share: frozen time stands still at frozen_at, no expiry is «no limit». */
export function shareLeft(sh?: Share | null): number | null {
  if (!sh?.expires_at) return null
  if (sh.time_frozen && sh.frozen_at) return Math.max(0, Number(sh.expires_at) - Number(sh.frozen_at))
  return Number(sh.expires_at) - Date.now()
}

/** The guest's island: compact pill, opens to the essentials. */
export function ShareIsland({ share, onLogout, onExpired }: { share: Share; onLogout: () => void; onExpired: () => void }) {
  const [open, setOpen] = useState(false)
  const [, tick] = useState(0)
  const boxes = useMemo(() => (share.addresses?.length ? share.addresses : [share.address]).filter(Boolean) as string[], [share])
  const frozen = !!(share.time_frozen && share.frozen_at)
  const left = shareLeft(share)
  useEffect(() => {
    if (frozen || left === null) return
    const iv = setInterval(() => tick((x) => x + 1), 1000)
    return () => clearInterval(iv)
  }, [frozen, left === null])
  const fired = useRef(false)
  useEffect(() => { if (left !== null && !frozen && left <= 0 && !fired.current) { fired.current = true; onExpired() } })
  const local = (a: string) => a.split('@')[0] || a
  const cd = left === null ? t('shareNoLimit') : dhms(left)
  return (
    <div className={`sisland on-dark ${open ? 'is-open' : ''}`} dir={lang() === 'fa' ? 'rtl' : 'ltr'}>
      <button className="sisland__pill mx-auto" aria-expanded={open} aria-label={t('shareIslandTitle')} onClick={() => { setOpen(!open); native.haptic('tick') }}>
        <span className="sisland__icn"><Icon i={UserGroupIcon} className="size-4" /></span>
        <span className="max-w-[34vw] truncate" dir="ltr">{boxes.length === 1 ? local(boxes[0]) : t('shareIslandCount', { n: num(boxes.length) })}</span>
        <span className="flex items-center gap-1 opacity-90"><Icon i={Clock01Icon} className="size-3.5" /><span className="sisland__cd">{cd}</span></span>
        <span className="flex size-7 items-center justify-center rounded-full bg-white/10"><Icon i={open ? Cancel01Icon : HelpCircleIcon} className="size-4" /></span>
      </button>
      <div className="sisland__body mx-auto">
        <div className="flex flex-col gap-2.5 p-3.5">
          <div className="flex items-center gap-2 text-[12.5px]"><Icon i={Clock01Icon} className="size-4 opacity-80" /><span className="opacity-80">{t('shareFrozenLeft')}:</span><b className="sisland__cd">{cd}</b>{frozen && <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[10.5px] text-sky-200">{t('shareFrozenTag')}</span>}</div>
          <div className="flex flex-col gap-1.5">
            {boxes.map((a) => (
              <button key={a} className="sisland__box" onClick={() => copyText(a, t('copied'))}>
                <Icon i={Mail01Icon} className="size-4 shrink-0 opacity-80" /><span className="min-w-0 flex-1 truncate text-start font-mono" dir="ltr">{a}</span><Icon i={Copy01Icon} className="size-3.5 shrink-0 opacity-60" />
              </button>
            ))}
          </div>
          {share.note && <div className="flex gap-2 rounded-[14px] bg-amber-300/12 p-2.5 text-[12.5px] leading-6 text-amber-100"><Icon i={StickyNote01Icon} className="mt-1 size-4 shrink-0" /><span dir="auto">{share.note}</span></div>}
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {(Array.isArray(share.perms) ? share.perms : String(share.perms || 'read').split(',')).filter(Boolean).map((p) => <span key={p} className="rounded-full bg-white/10 px-2 py-0.5">{t(PERM_KEY[p] ?? p)}</span>)}
          </div>
          <button className="flex h-10 items-center justify-center gap-2 rounded-[14px] bg-[#ff453a]/18 text-[13px] font-bold text-[#ff8a80]" onClick={onLogout}><Icon i={Logout01Icon} className="size-4" />{t('logout')}</button>
        </div>
      </div>
    </div>
  )
}
export const PERM_KEY: Record<string, string> = { read: 'sharePermRead', star: 'sharePermStar', archive: 'sharePermArchive', delete: 'sharePermDelete', compose: 'sharePermCompose', notes: 'sharePermNotes' }

/** The winter room: a suspended share keeps its guest signed in, behind falling snow, until the admin lifts it. */
export function FrozenRoom({ share, onResumed, onLogout }: { share: Share | null; onResumed: () => void; onLogout: () => void }) {
  const [leaving, setLeaving] = useState(false)
  const [, tick] = useState(0)
  const [busy, setBusy] = useState(false)
  const flakes = useMemo(() => Array.from({ length: 34 }, () => {
    const s = 4 + Math.random() * 10
    return { left: `${(Math.random() * 100).toFixed(2)}%`, width: s, height: s, opacity: 0.35 + Math.random() * 0.55, animationDuration: `${(7 + Math.random() * 9).toFixed(1)}s`, animationDelay: `${(-Math.random() * 14).toFixed(1)}s`, ['--drift' as any]: `${(Math.random() * 160 - 80).toFixed(0)}px` }
  }), [])
  const reason = !share ? 'shareFrozenDesc' : (share.time_frozen || share.address_ids?.length || share.address) ? 'shareFrozenManual' : 'shareFrozenNoMailbox'
  const left = shareLeft(share)
  const ticking = left !== null && !(share?.time_frozen && share?.frozen_at)
  useEffect(() => { if (!ticking) return; const iv = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(iv) }, [ticking])
  const recheck = async (manual = false) => {
    if (manual) { setBusy(true); native.haptic('tick') }
    try {
      const r = await fetch('/api/emails?limit=1', { headers: { accept: 'application/json' }, credentials: 'same-origin' })
      const d = await r.json().catch(() => null)
      if (r.ok && d?.ok && d.suspended === false) { setLeaving(true); native.haptic('ok'); setTimeout(() => { toast(t('shareResumed')); onResumed() }, 380); return }
    } catch { /* offline: stay frozen, the timer tries again */ }
    if (manual) { setBusy(false); toast(t('shareFrozenTitle')) }
  }
  useEffect(() => { const iv = setInterval(() => recheck(), 45000); return () => clearInterval(iv) }, [])
  return (
    <div className={`share-frozen on-dark ${leaving ? 'is-leaving' : ''}`} role="alertdialog" aria-modal="true" aria-label={t('shareFrozenTitle')}>
      {flakes.map((st, i) => <span key={i} className="share-frozen__flake" aria-hidden style={st} />)}
      <div className="share-frozen__top"><Icon i={Clock01Icon} className="size-4" />{left !== null ? <span>{t('shareFrozenLeft')}: <b>{left > 0 ? dhms(left) : t('soon')}</b></span> : <span>{t('shareFrozenTitle')}</span>}</div>
      <div className="share-frozen__card">
        <span className="share-frozen__sigil"><Icon i={SnowIcon} className="size-9" /></span>
        <h2 className="mt-4 text-[20px] font-black">{t('shareFrozenTitle')}</h2>
        <p className="mt-2 text-[13.5px] leading-7 opacity-80">{t(reason)}</p>
        <div className="mt-5 flex flex-col gap-2">
          <Btn kind="primary" onClick={() => recheck(true)} disabled={busy}><Icon i={Refresh01Icon} className={`size-4 ${busy ? 'animate-spin' : ''}`} />{t('shareFrozenRetry')}</Btn>
          <Btn kind="ghost" onClick={onLogout}><Icon i={Logout01Icon} className="size-4" />{t('lockLogout')}</Btn>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] opacity-60"><Icon i={Shield01Icon} className="size-3.5" />{t('frozenAuto')}</p>
      </div>
    </div>
  )
}
