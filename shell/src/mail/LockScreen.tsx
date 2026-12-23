import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { api } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { native } from '../native'
import { Field, OtpInput, ShieldMark, Spinner, toast, lang, T, num } from '../ui'
import logo from '../img/logo-sm.png'

export const AUTOLOCK_KEY = 'cmail_autolock' // minutes in the background before the app locks itself; -1 = never
export const autolockMin = () => { const v = Number(localStorage.getItem(AUTOLOCK_KEY) ?? -1); return isFinite(v) ? v : -1 }

/** The app locked: a calm full screen with the shield, the code boxes (or the password), and a clock. */
export function LockScreen({ mode, onUnlocked, onSignOut }: { mode: 'totp' | 'password'; onUnlocked: () => void; onSignOut: () => void }) {
  const [code, setCode] = useState('')
  const [pw, setPw] = useState('')
  const [bad, setBad] = useState(false)
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(new Date())
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { const iv = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(iv) }, [])
  useEffect(() => { gsap.fromTo(root.current!.querySelectorAll('[data-in]'), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.07, ease: 'power3.out' }) }, [])
  const go = async (c = code) => {
    if (busy) return
    setBusy(true); setBad(false)
    try {
      await api.post('/api/auth/verify-unlock', mode === 'totp' ? { mode, code: c } : { mode, password: pw })
      native.haptic('ok'); toast(t('lockWelcome'))
      gsap.to(root.current, { opacity: 0, scale: 1.04, duration: 0.3, ease: 'power2.in', onComplete: onUnlocked })
    } catch (e: any) { setBad(true); setCode(''); native.haptic('heavy'); if (e?.code !== 'invalid_code' && e?.code !== 'invalid_credentials') toast(err(e)) }
    setBusy(false)
  }
  const fa = lang() === 'fa'
  const hh = now.toLocaleTimeString(fa ? 'fa-IR' : lang() === 'zh' ? 'zh-CN' : 'en-GB', { hour: '2-digit', minute: '2-digit' })
  const dd = now.toLocaleDateString(fa ? 'fa-IR' : lang() === 'zh' ? 'zh-CN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <div ref={root} data-sheet-open="" className="lock-screen safe-top safe-bottom fixed inset-0 z-[95] flex flex-col items-center px-7">
      <div className="flex flex-col items-center pt-[9vh]" data-in>
        <div className="text-[64px] leading-none font-black tracking-tight tabular-nums">{hh}</div>
        <div className="pt-2 text-[14px] opacity-70">{dd}</div>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 w-full max-w-sm">
        <div data-in className="relative"><ShieldMark on={false} size={96} /><img src={logo} alt="" className="absolute -end-1 -bottom-1 size-8 drop-shadow" /></div>
        <div data-in className="text-center"><h2 className="text-[22px] font-bold">{t('lockTitle')}</h2><p className="pt-1 text-[13px] leading-6 opacity-70">{mode === 'totp' ? t('lockSubTotp') : t('lockSubPw')}</p></div>
        <div data-in className="w-full">
          {mode === 'totp'
            ? <OtpInput value={code} onChange={(v) => { setCode(v); setBad(false) }} error={bad} autoFocus onDone={(v) => go(v)} />
            : <Field value={pw} onChange={(v) => { setPw(v); setBad(false) }} type="password" dir="ltr" placeholder="••••••••" autoFocus />}
          {bad && <p className="pt-2 text-center text-[13px] text-[var(--danger)]">{mode === 'totp' ? (T('کد درست نیست', 'Wrong code')) : (T('رمز درست نیست', 'Wrong password'))}</p>}
        </div>
        <button data-in className="send-btn flex h-13 w-full items-center justify-center gap-2 rounded-full py-3.5 text-[15.5px] font-bold" disabled={busy || (mode === 'totp' ? code.length < 6 : !pw)} onClick={() => go()}>
          {busy && <Spinner className="size-5" />}{t('lockUnlock')}
        </button>
        <button data-in className="text-[13px] opacity-60" onClick={onSignOut}>{t('lockLogout')}</button>
      </div>
      <p className="pb-4 text-[11px] opacity-40">Cmail · {num(native.state().version)}</p>
    </div>
  )
}
