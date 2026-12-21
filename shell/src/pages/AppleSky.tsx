import { useEffect, useRef } from 'react'

/**
 * 1.0.5 — the About page's sky, in the manner of Apple's glass wallpapers.
 * Five soft orbs of colour drift on their own; drag a finger and they lean toward it, the nearest
 * swelling and brightening, while a light sheen follows the finger across every glass card (--mx/--my).
 * Plain radial gradients moved by transform: no canvas, no filter, smooth even on weak phones.
 */
const ORBS = [
  { c: 'var(--accent)', s: 0.95, x: 0.15, y: 0.12, k: 0.55, sp: 0.00021 },
  { c: '#38d3ff', s: 0.85, x: 0.85, y: 0.3, k: 0.4, sp: 0.00017 },
  { c: '#b38cff', s: 0.8, x: 0.25, y: 0.62, k: 0.65, sp: 0.00024 },
  { c: '#ff8fb8', s: 0.7, x: 0.8, y: 0.82, k: 0.35, sp: 0.00019 },
  { c: '#ffd36e', s: 0.55, x: 0.55, y: 0.45, k: 0.8, sp: 0.00028 },
]

export function AppleSky() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current!
    const host = el.parentElement!
    const orbs = [...el.querySelectorAll<HTMLElement>('.as-orb')]
    const calm = document.documentElement.hasAttribute('data-calm') || matchMedia('(prefers-reduced-motion: reduce)').matches
    const lite = document.documentElement.dataset.lite === '1'
    let tx = 0.5, ty = 0.4, px = 0.5, py = 0.4, power = 0, want = 0, raf = 0, last = 0
    const pos = orbs.map((_, i) => ({ x: ORBS[i].x, y: ORBS[i].y, sc: 1 }))
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; want = 1
      host.style.setProperty('--mx', (e.clientX - r.left) + 'px'); host.style.setProperty('--my', (e.clientY - r.top) + 'px')
      host.querySelectorAll<HTMLElement>('.about-glass, .card-glass').forEach((c) => { const b = c.getBoundingClientRect(); c.style.setProperty('--lx', (e.clientX - b.left) + 'px'); c.style.setProperty('--ly', (e.clientY - b.top) + 'px') })
    }
    const up = () => { want = 0 }
    host.addEventListener('pointerdown', move, { passive: true }); host.addEventListener('pointermove', move, { passive: true })
    host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up); host.addEventListener('pointerleave', up)
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame)
      if (lite && t - last < 50) return // ~20 fps is plenty for soft light on a weak phone
      last = t
      if (document.hidden) return
      px += (tx - px) * 0.08; py += (ty - py) * 0.08; power += (want - power) * 0.06
      const w = el.clientWidth, h = el.clientHeight
      orbs.forEach((o, i) => {
        const O = ORBS[i]
        const dx = calm ? 0 : Math.sin(t * O.sp + i * 1.7) * 0.12, dy = calm ? 0 : Math.cos(t * O.sp * 1.3 + i * 2.3) * 0.1
        const bx = O.x + dx + (px - O.x) * O.k * power, by = O.y + dy + (py - O.y) * O.k * power
        const near = Math.max(0, 1 - Math.hypot(px - bx, py - by) * 2.2) * power
        const p = pos[i]; p.x += (bx - p.x) * 0.12; p.y += (by - p.y) * 0.12; p.sc += (1 + near * 0.35 - p.sc) * 0.1
        o.style.transform = `translate3d(${(p.x * w).toFixed(1)}px, ${(p.y * h).toFixed(1)}px, 0) translate(-50%, -50%) scale(${p.sc.toFixed(3)})`
        o.style.opacity = String(0.55 + near * 0.4)
      })
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); host.removeEventListener('pointerdown', move); host.removeEventListener('pointermove', move); host.removeEventListener('pointerup', up); host.removeEventListener('pointercancel', up); host.removeEventListener('pointerleave', up) }
  }, [])
  return (
    <div ref={root} className="apple-sky pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {ORBS.map((o, i) => <span key={i} className="as-orb" style={{ ['--c' as any]: o.c, width: `${o.s * 130}vmax`, height: `${o.s * 130}vmax` }} />)}
      <span className="as-grain" />
      <span className="as-touch" />
    </div>
  )
}
