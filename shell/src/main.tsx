import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'
import { native } from './native'
import { setLang, resolveTheme, syncTheme } from './ui'
import { prefs, applyAccent, applyCalm } from './prefs'

const s = native.state()
setLang(s.lang === 'en' ? 'en' : s.lang === 'zh' ? 'zh' : 'fa')
document.documentElement.dataset.theme = resolveTheme(s.theme || 'dark')
applyAccent(prefs().accent); applyCalm(prefs().calm)
window.addEventListener('error', (e) => { try { (window as any).Native?.log?.(String(e.message) + ' @' + e.filename + ':' + e.lineno) } catch {} })
try { (window as any).Native?.set?.('lockon', JSON.stringify(Number(localStorage.getItem('cmail_autolock') ?? -1) >= 0)) } catch { /* */ }
// weak phones get the lite look: no live blur, no drifting light, no page sweeps; same app, smooth on any device
try {
  const pref = localStorage.getItem('cmail_lite') // '1' on, '0' off, null = decide by the phone
  const weak = !!(native.state() as any).lowEnd || (navigator.hardwareConcurrency || 8) <= 2 || ((navigator as any).deviceMemory || 8) <= 3
  if (pref === '1' || (pref === null && weak)) { document.documentElement.dataset.lite = '1'; document.documentElement.setAttribute('data-calm', '') }
  // a second opinion from the frames themselves: if the first second stutters, go lite from the next launch
  if (pref === null && !weak) { let n = 0, slow = 0, last = performance.now(); const f = (tm: number) => { if (tm - last > 34) slow++; last = tm; if (++n < 60) requestAnimationFrame(f); else if (slow > 32) localStorage.setItem('cmail_lite', '1') }; setTimeout(() => requestAnimationFrame(f), 7000) }
} catch { /* */ }
createRoot(document.getElementById('root')!).render(<App />)

// "Auto" follows the phone's own day and night, live (Android pushes uiMode changes; see ui.tsx)
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncTheme() })
// if anything ever nudges the document itself (a focused field, a stray scrollIntoView), put it straight back
const pin = () => { if (window.scrollY || window.scrollX || document.documentElement.scrollTop || document.body.scrollTop) { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0 } }
window.addEventListener('scroll', pin, { passive: true })
document.addEventListener('scroll', pin, { passive: true, capture: false })
