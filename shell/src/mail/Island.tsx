import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { SenderAvatar, T } from '../ui'
import { native } from '../native'

type M = { id: string; from_name?: string | null; from_addr?: string; subject?: string | null; preview?: string | null; address?: string }

/** New mail while the app is open: a dynamic island drops from the top, grows into the letter's card, then folds away. */
export function Island({ onOpen }: { onOpen: (id: string) => void }) {
  const [q, setQ] = useState<M[]>([])
  const [m, setM] = useState<M | null>(null)
  const el = useRef<HTMLDivElement>(null)
  const tl = useRef<gsap.core.Timeline | null>(null)
  useEffect(() => {
    const on = (ev: Event) => { const d = (ev as CustomEvent).detail as M; if (d?.id) setQ((x) => (x.some((y) => y.id === d.id) || m?.id === d.id ? x : [...x, d])) }
    window.addEventListener('cmail:island', on)
    return () => window.removeEventListener('cmail:island', on)
  }, [m])
  useEffect(() => { if (!m && q.length) { setM(q[0]); setQ((x) => x.slice(1)) } }, [q, m])
  const hide = (fast = false) => {
    tl.current?.kill()
    if (!el.current) { setM(null); return }
    gsap.to(el.current, { width: 120, height: 34, borderRadius: 20, opacity: 0, y: -18, duration: fast ? 0.22 : 0.42, ease: 'power3.in', onComplete: () => setM(null) })
  }
  useEffect(() => {
    if (!m || !el.current) return
    const node = el.current
    const w = Math.min(innerWidth - 20, 420)
    tl.current = gsap.timeline()
      .fromTo(node, { width: 120, height: 34, borderRadius: 20, y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, ease: 'power3.out' })
      .to(node, { width: w, height: 76, borderRadius: 28, duration: 0.55, ease: 'elastic.out(1, 0.78)' })
      .fromTo(node.querySelector('.isl-in'), { opacity: 0, y: 6, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.3, ease: 'power2.out' }, '-=0.38')
    native.haptic('ok')
    const tm = setTimeout(() => hide(), 4800)
    return () => clearTimeout(tm)
  }, [m])
  // a flick up sends it away early
  const y0 = useRef(0)
  if (!m) return null
  const who = m.from_name || m.from_addr || 'Cmail'
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[95] flex justify-center" style={{ paddingTop: 'calc(var(--sat, 0px) + 8px)' }}>
      <div ref={el} role="button" className="island pointer-events-auto overflow-hidden" style={{ width: 120, height: 34 }}
        onTouchStart={(e) => { y0.current = e.touches[0].clientY }} onTouchEnd={(e) => { if (y0.current - e.changedTouches[0].clientY > 24) hide(true) }}
        onClick={() => { const id = m.id; hide(true); onOpen(id) }}>
        <div className="isl-in flex h-full items-center gap-3 px-3.5 opacity-0">
          <SenderAvatar addr={m.from_addr || who} name={who} size={42} />
          <div className="min-w-0 flex-1 text-start">
            <div className="flex items-center gap-2"><b className="min-w-0 flex-1 truncate text-[14.5px]" dir="auto">{who}</b><span className="isl-dot" /><span className="shrink-0 text-[11px] opacity-60">{T('الان', 'now', '刚刚')}</span></div>
            <p className="truncate text-[13px] opacity-90" dir="auto">{m.subject || '(no subject)'}</p>
            {m.preview && <p className="truncate text-[12px] opacity-55" dir="auto">{m.preview}</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
