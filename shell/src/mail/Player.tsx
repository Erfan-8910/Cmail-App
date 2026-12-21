import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { gsap } from 'gsap'
import {
  NextIcon, PreviousIcon, RepeatIcon, RepeatOne01Icon, ShuffleIcon, ArrowDown01Icon, Cancel01Icon,
  Download04Icon, MusicNote01Icon, FullScreenIcon, VolumeHighIcon, VolumeMute02Icon, Playlist01Icon,
  GoForward10SecIcon, GoBackward10SecIcon, RotateClockwiseIcon, PictureInPictureOnIcon, HeadphonesIcon,
} from '@hugeicons/core-free-icons'
import { native } from '../native'
import { t } from '../i18n'
import { Icon, num, lang } from '../ui'

/** A full-screen viewer counts as a sheet: the back gesture closes it first. */
function useBack(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const f = useRef(onClose); f.current = onClose
  useEffect(() => {
    const h = (e: Event) => { const all = document.querySelectorAll('[data-sheet-open]'); if (all[all.length - 1] === ref.current) { e.stopImmediatePropagation(); f.current() } }
    window.addEventListener('cmail:close-sheet', h)
    return () => window.removeEventListener('cmail:close-sheet', h)
  }, [])
  return ref
}

export type Track = { id: string; name: string; url: string; size?: number; from?: string }
type Meta = { title?: string; artist?: string; album?: string; art?: string; c1: string; c2: string; dark: string; hue: number }

// ───────────── one player for the whole app: it keeps playing while you move between screens ─────────────
type St = { list: Track[]; i: number; playing: boolean; open: boolean; t: number; d: number; buf: number; rate: number; repeat: 0 | 1 | 2; shuffle: boolean; muted: boolean; dir: 1 | -1; loading: boolean }
let st: St = { list: [], i: 0, playing: false, open: false, t: 0, d: 0, buf: 0, rate: 1, repeat: 0, shuffle: false, muted: false, dir: 1, loading: false }
const subs = new Set<() => void>()
const emit = (p: Partial<St>) => { st = { ...st, ...p }; subs.forEach((f) => f()) }
const usePlayer = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => st)

let audio: HTMLAudioElement | null = null
let ctx: AudioContext | null = null
let analyser: AnalyserNode | null = null
function el() {
  if (audio) return audio
  audio = new Audio()
  audio.preload = 'metadata'
  audio.addEventListener('timeupdate', () => emit({ t: audio!.currentTime }))
  audio.addEventListener('durationchange', () => emit({ d: isFinite(audio!.duration) ? audio!.duration : 0 }))
  audio.addEventListener('progress', () => { try { const b = audio!.buffered; emit({ buf: b.length ? b.end(b.length - 1) : 0 }) } catch { /* */ } })
  audio.addEventListener('play', () => emit({ playing: true }))
  audio.addEventListener('pause', () => emit({ playing: false }))
  audio.addEventListener('waiting', () => emit({ loading: true }))
  audio.addEventListener('playing', () => emit({ loading: false }))
  audio.addEventListener('canplay', () => emit({ loading: false }))
  audio.addEventListener('ended', () => {
    if (st.repeat === 2) { audio!.currentTime = 0; audio!.play(); return }
    if (st.i < st.list.length - 1 || st.repeat === 1 || st.shuffle) player.next(); else emit({ playing: false })
  })
  return audio
}
function wire() {
  if (ctx || !audio) return
  try {
    ctx = new AudioContext()
    const src = ctx.createMediaElementSource(audio)
    analyser = ctx.createAnalyser(); analyser.fftSize = 128; analyser.smoothingTimeConstant = 0.82
    src.connect(analyser); analyser.connect(ctx.destination)
  } catch { /* the visualizer is a bonus */ }
}
function media() {
  const tr = st.list[st.i]
  if (!tr || !('mediaSession' in navigator)) return
  const m = metas.get(tr.id)
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: m?.title || clean(tr.name), artist: m?.artist || tr.from || 'Cmail', album: m?.album || 'Cmail', artwork: m?.art ? [{ src: m.art, sizes: '512x512' }] : [] })
    navigator.mediaSession.setActionHandler('play', () => player.toggle())
    navigator.mediaSession.setActionHandler('pause', () => player.toggle())
    navigator.mediaSession.setActionHandler('nexttrack', () => player.next())
    navigator.mediaSession.setActionHandler('previoustrack', () => player.prev())
    navigator.mediaSession.setActionHandler('seekto', (d: any) => d?.seekTime != null && player.seek(d.seekTime))
  } catch { /* */ }
}

export const player = {
  play(list: Track[], i = 0) {
    const a = el()
    emit({ list, i, open: true, t: 0, d: 0, buf: 0, dir: 1, loading: true })
    a.src = list[i].url; a.playbackRate = st.rate; wire(); ctx?.resume(); a.play().catch(() => {}); media()
    list.forEach((x) => loadMeta(x))
  },
  at(i: number, dir: 1 | -1 = i >= st.i ? 1 : -1) { if (!st.list[i]) return; const a = el(); emit({ i, t: 0, d: 0, buf: 0, dir, loading: true }); a.src = st.list[i].url; a.playbackRate = st.rate; a.play().catch(() => {}); media(); native.haptic('tick') },
  toggle() { const a = el(); if (a.paused) { ctx?.resume(); a.play().catch(() => {}) } else a.pause(); native.haptic('tick') },
  next() { const n = st.list.length; if (!n) return; const j = st.shuffle && n > 1 ? (st.i + 1 + Math.floor(Math.random() * (n - 1))) % n : (st.i + 1) % n; player.at(j, 1) },
  prev() { const a = el(); if (a.currentTime > 3) { a.currentTime = 0; return } player.at((st.i - 1 + st.list.length) % st.list.length, -1) },
  seek(s: number) { const a = el(); a.currentTime = Math.max(0, Math.min(st.d || 0, s)) },
  close() { audio?.pause(); emit({ list: [], open: false, playing: false }) },
  rate(r: number) { el().playbackRate = r; emit({ rate: r }) },
}

try { (window as any).__cmailPlayer = player } catch { /* */ }
const clock = (s: number) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return num(h ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`) }
const hue = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360 }
const clean = (n: string) => n.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_]+/g, ' ').trim()

// ───────────── the track's own face: ID3 tags + embedded artwork, and colours drawn from it ─────────────
const metas = new Map<string, Meta>()
const metaSubs = new Set<() => void>()
let metaVer = 0
const useMetaVer = () => useSyncExternalStore((f) => { metaSubs.add(f); return () => metaSubs.delete(f) }, () => metaVer)
const baseMeta = (tr: Track): Meta => { const h = hue(tr.name); return { c1: `hsl(${h} 85% 62%)`, c2: `hsl(${(h + 55) % 360} 80% 58%)`, dark: `hsl(${h} 55% 14%)`, hue: h } }
const metaOf = (tr?: Track) => (tr ? metas.get(tr.id) ?? baseMeta(tr) : null)

async function readHead(url: string, want: number): Promise<Uint8Array | null> {
  try {
    const r = await fetch(url, { headers: { Range: `bytes=0-${want - 1}` }, credentials: 'same-origin' })
    if (!r.ok || !r.body) return null
    const rd = r.body.getReader(); const parts: Uint8Array[] = []; let n = 0
    while (n < want) { const { value, done } = await rd.read(); if (done || !value) break; parts.push(value); n += value.length }
    rd.cancel().catch(() => {})
    const out = new Uint8Array(Math.min(n, want)); let o = 0
    for (const p of parts) { const k = Math.min(p.length, out.length - o); out.set(p.subarray(0, k), o); o += k; if (o >= out.length) break }
    return out
  } catch { return null }
}
const syncsafe = (b: Uint8Array, o: number) => (b[o] << 21) | (b[o + 1] << 14) | (b[o + 2] << 7) | b[o + 3]
function decodeText(b: Uint8Array): string {
  if (!b.length) return ''
  const enc = b[0], body = b.subarray(1)
  try {
    const s = enc === 0 ? new TextDecoder('latin1').decode(body) : enc === 1 ? new TextDecoder('utf-16').decode(body) : enc === 2 ? new TextDecoder('utf-16be').decode(body) : new TextDecoder('utf-8').decode(body)
    return s.replace(/\u0000+/g, ' ').trim()
  } catch { return '' }
}
function parseID3(b: Uint8Array): { title?: string; artist?: string; album?: string; pic?: Blob } {
  const out: { title?: string; artist?: string; album?: string; pic?: Blob } = {}
  if (b.length < 10 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return out
  const ver = b[3]; const size = syncsafe(b, 6); const end = Math.min(b.length, 10 + size)
  let o = 10
  if (b[5] & 0x40 && ver >= 3) o += ver === 4 ? syncsafe(b, 10) : ((b[10] << 24) | (b[11] << 16) | (b[12] << 8) | b[13]) + 4
  const short = ver === 2
  while (o + (short ? 6 : 10) < end) {
    const id = String.fromCharCode(...b.subarray(o, o + (short ? 3 : 4)))
    if (!/^[A-Z0-9]{3,4}$/.test(id)) break
    const fs = short ? (b[o + 3] << 16) | (b[o + 4] << 8) | b[o + 5] : ver === 4 ? syncsafe(b, o + 4) : (b[o + 4] << 24) | (b[o + 5] << 16) | (b[o + 6] << 8) | b[o + 7]
    const ds = o + (short ? 6 : 10), de = ds + fs
    if (fs <= 0 || de > end) break
    const d = b.subarray(ds, de)
    if (id === 'TIT2' || id === 'TT2') out.title = decodeText(d)
    else if (id === 'TPE1' || id === 'TP1') out.artist = decodeText(d)
    else if (id === 'TALB' || id === 'TAL') out.album = decodeText(d)
    else if ((id === 'APIC' || id === 'PIC') && !out.pic) {
      const enc = d[0]; let p = 1; let mime = 'image/jpeg'
      if (short) { mime = String.fromCharCode(...d.subarray(1, 4)).toLowerCase() === 'png' ? 'image/png' : 'image/jpeg'; p = 4 }
      else { const z = d.indexOf(0, p); mime = new TextDecoder('latin1').decode(d.subarray(p, z)) || 'image/jpeg'; p = z + 1 }
      p += 1 // picture type
      if (enc === 1 || enc === 2) { while (p + 1 < d.length && !(d[p] === 0 && d[p + 1] === 0)) p += 2; p += 2 } else { while (p < d.length && d[p] !== 0) p++; p += 1 }
      if (p < d.length) out.pic = new Blob([d.slice(p)], { type: /image\//.test(mime) ? mime : 'image/jpeg' })
    }
    o = de
  }
  return out
}
/** The artwork's own colours: the most vivid well-lit tone becomes the accent, its deep twin the stage. */
function colorsFrom(img: HTMLImageElement): { h: number; s: number; l: number } | null {
  try {
    const c = document.createElement('canvas'); c.width = 28; c.height = 28
    const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0, 28, 28)
    const px = g.getImageData(0, 0, 28, 28).data
    const bins = new Map<number, { n: number; s: number; l: number; w: number }>()
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, dlt = mx - mn
      if (dlt < 0.08 || l < 0.12 || l > 0.92) continue
      const s = dlt / (1 - Math.abs(2 * l - 1))
      let h = mx === r ? ((gg - b) / dlt) % 6 : mx === gg ? (b - r) / dlt + 2 : (r - gg) / dlt + 4
      h = Math.round(h * 60 + 360) % 360
      const k = Math.floor(h / 20), w = s * (1 - Math.abs(l - 0.5))
      const e = bins.get(k) ?? { n: 0, s: 0, l: 0, w: 0 }; e.n++; e.s += s; e.l += l; e.w += w; bins.set(k, e)
    }
    let best: [number, any] | null = null
    for (const [k, e] of bins) if (!best || e.w > best[1].w) best = [k, e]
    if (!best) return null
    return { h: best[0] * 20 + 10, s: best[1].s / best[1].n, l: best[1].l / best[1].n }
  } catch { return null }
}
function loadMeta(tr: Track) {
  if (metas.has(tr.id)) return
  metas.set(tr.id, baseMeta(tr))
  const bump = () => { metaVer++; metaSubs.forEach((f) => f()); if (st.list[st.i]?.id === tr.id) media() }
  readHead(tr.url, 10).then(async (h) => {
    if (!h || h[0] !== 0x49 || h[1] !== 0x44 || h[2] !== 0x33) return
    const need = Math.min(10 + syncsafe(h, 6) + 10, 6 * 1048576)
    const b = await readHead(tr.url, need)
    if (!b) return
    const tag = parseID3(b)
    const m: Meta = { ...metas.get(tr.id)!, title: tag.title || undefined, artist: tag.artist || undefined, album: tag.album || undefined }
    if (tag.pic) {
      m.art = URL.createObjectURL(tag.pic)
      await new Promise<void>((res) => {
        const img = new Image(); img.onload = () => {
          const c = colorsFrom(img)
          if (c) { const s = Math.round(Math.max(45, Math.min(90, c.s * 100))); m.hue = c.h; m.c1 = `hsl(${c.h} ${s}% 62%)`; m.c2 = `hsl(${(c.h + 30) % 360} ${s}% 54%)`; m.dark = `hsl(${c.h} ${Math.min(60, s)}% 13%)` }
          res()
        }; img.onerror = () => res(); img.src = m.art!
      })
    }
    metas.set(tr.id, m); bump()
  }).catch(() => {})
}

/** The artwork, or — when the file carries none — a generated cover in the track's own colours. */
function Art({ tr, m, className = '', big }: { tr: Track; m: Meta; className?: string; big?: boolean }) {
  if (m.art) return <img src={m.art} alt="" draggable={false} className={`size-full object-cover ${className}`} />
  const title = m.title || clean(tr.name)
  return (
    <div className={`art-gen relative size-full overflow-hidden ${className}`} style={{ ['--h' as any]: m.hue }}>
      <span className="art-gen__orb a" /><span className="art-gen__orb b" /><span className="art-gen__rings" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white">
        <Icon i={HeadphonesIcon} className={big ? 'size-[26%] opacity-95 drop-shadow-[0_8px_24px_rgba(0,0,0,.35)]' : 'size-1/2 opacity-90'} />
        {big && <span className="max-w-[80%] truncate text-[15px] font-black tracking-wide opacity-85" dir="auto">{title}</span>}
      </div>
    </div>
  )
}

/** Play ⇄ pause as one shape that morphs. */
function PlayGlyph({ playing, className = '' }: { playing: boolean; className?: string }) {
  const L = playing ? 'M6.5 5 L10 5 L10 19 L6.5 19 Z' : 'M7.5 4.5 L13 8 L13 16 L7.5 19.5 Z'
  const R = playing ? 'M14 5 L17.5 5 L17.5 19 L14 19 Z' : 'M13 8 L19.5 12 L19.5 12 L13 16 Z'
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d={L} style={{ d: `path("${L}")` } as any} className="pg-path" strokeLinejoin="round" />
      <path d={R} style={{ d: `path("${R}")` } as any} className="pg-path" strokeLinejoin="round" />
    </svg>
  )
}

/** A thin live spectrum under the artwork, in the track's colour. */
function Spectrum({ playing, color }: { playing: boolean; color: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const col = useRef(color); col.current = color
  useEffect(() => {
    const c = ref.current!; const g = c.getContext('2d')!
    const dpr = Math.min(2, devicePixelRatio || 1); const data = new Uint8Array(64); let raf = 0; const vals = new Float32Array(48)
    const draw = () => {
      const w = c.clientWidth, h = c.clientHeight
      if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h)
      if (analyser && playing) analyser.getByteFrequencyData(data)
      const n = 48, bw = w / n
      g.fillStyle = col.current
      for (let k = 0; k < n; k++) {
        const target = analyser && playing ? data[Math.floor((k / n) * 44) + 2] / 255 : 0.06 + 0.04 * Math.sin(Date.now() / 700 + k / 2)
        vals[k] += (target - vals[k]) * 0.35
        const bh = Math.max(2, vals[k] * h)
        g.globalAlpha = 0.35 + vals[k] * 0.65
        const x = k * bw + bw * 0.22, ww = bw * 0.56
        g.beginPath(); (g as any).roundRect ? (g as any).roundRect(x, (h - bh) / 2, ww, bh, ww / 2) : g.rect(x, (h - bh) / 2, ww, bh); g.fill()
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [playing])
  return <canvas ref={ref} className="h-full w-full" />
}

/** The fluid seek bar: grows under the finger, the thumb follows exactly, time previews while you drag. */
function Seek({ t: cur, d, buf, color }: { t: number; d: number; buf: number; color: string }) {
  const [drag, setDrag] = useState<number | null>(null)
  const bar = useRef<HTMLDivElement>(null)
  const v = drag ?? cur
  const pct = d ? Math.min(100, (v / d) * 100) : 0
  const at = (x: number) => { const r = bar.current!.getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left) / r.width)) * (d || 0) }
  return (
    <div className="flex flex-col gap-1" dir="ltr">
      <div ref={bar} className={`fseek ${drag != null ? 'is-drag' : ''}`} style={{ ['--pc' as any]: color }}
        onPointerDown={(e) => { if (!d) return; (e.target as Element).setPointerCapture?.(e.pointerId); setDrag(at(e.clientX)); native.haptic('tick') }}
        onPointerMove={(e) => { if (drag != null) setDrag(at(e.clientX)) }}
        onPointerUp={() => { if (drag != null) player.seek(drag); setDrag(null) }}
        onPointerCancel={() => setDrag(null)}>
        <div className="fseek__track"><div className="fseek__buf" style={{ width: (d ? Math.min(100, (buf / d) * 100) : 0) + '%' }} /><div className="fseek__fill" style={{ width: pct + '%' }} /></div>
        <div className="fseek__thumb" style={{ left: pct + '%' }} />
        {drag != null && <div className="fseek__tip" style={{ left: pct + '%' }}>{clock(drag)}</div>}
      </div>
      <div className="flex justify-between font-mono text-[11.5px] font-semibold opacity-70"><span>{clock(v)}</span><span>{d ? '-' + clock(Math.max(0, d - v)) : '--:--'}</span></div>
    </div>
  )
}

/** Mini bar above the tabs, and the full-screen player (Samsung Music in spirit). */
export function PlayerHost() {
  const p = usePlayer()
  useMetaVer()
  const [full, setFull] = useState(false)
  const [queue, setQueue] = useState(false)
  useEffect(() => { if (!p.list.length) { setFull(false); setQueue(false) } }, [p.list.length])
  const fullRef = useBack(() => (queue ? setQueue(false) : setFull(false)))
  useEffect(() => { document.body.dataset.playing = p.list.length ? '1' : '' }, [p.list.length])
  const tr = p.list[p.i]
  const m = metaOf(tr)
  const artBox = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  // the artwork slides in from the side the track came from
  useLayoutEffect(() => {
    if (!full || !artBox.current) return
    gsap.fromTo(artBox.current, { xPercent: 35 * p.dir, opacity: 0, rotate: 4 * p.dir }, { xPercent: 0, opacity: 1, rotate: 0, duration: 0.5, ease: 'power3.out' })
  }, [p.i, full])
  // swipe the artwork for the next / previous track
  const sw = useRef({ x: 0, dx: 0, on: false })
  const swDown = (e: React.PointerEvent) => { sw.current = { x: e.clientX, dx: 0, on: true }; (e.target as Element).setPointerCapture?.(e.pointerId) }
  const swMove = (e: React.PointerEvent) => { if (!sw.current.on || !artBox.current) return; sw.current.dx = e.clientX - sw.current.x; gsap.set(artBox.current, { x: sw.current.dx, rotate: sw.current.dx / 40 }) }
  const swUp = () => {
    const s = sw.current; s.on = false
    if (!artBox.current) return
    if (Math.abs(s.dx) > 80 && p.list.length > 1) {
      const fwd = s.dx < 0
      gsap.to(artBox.current, { x: s.dx * 3, opacity: 0, duration: 0.18, ease: 'power2.in', onComplete: () => { gsap.set(artBox.current, { x: 0 }); fwd ? player.next() : player.prev() } })
    } else if (Math.abs(s.dx) < 6) { gsap.to(artBox.current, { x: 0, rotate: 0, duration: 0.2 }); player.toggle() }
    else gsap.to(artBox.current, { x: 0, rotate: 0, duration: 0.45, ease: 'elastic.out(1,0.6)' })
  }
  // swipe the whole stage down to fold it back into the mini bar
  const dn = useRef({ y: 0, dy: 0, on: false })
  if (!tr || !m) return null
  const pct = p.d ? (p.t / p.d) * 100 : 0
  const title = m.title || clean(tr.name)
  const artist = m.artist || tr.from || 'Cmail'
  const rates = [0.75, 1, 1.25, 1.5, 2]

  return (
    <>
      {!full && (
        <div className="safe-bottom pointer-events-none fixed inset-x-0 bottom-[78px] z-[45] flex justify-center px-3">
          <div className="mini-player on-dark pointer-events-auto relative flex w-full max-w-md items-center gap-3 overflow-hidden rounded-[22px] p-2 pe-2.5" onClick={() => { native.haptic('tick'); setFull(true) }}
            style={{ ['--mc' as any]: m.c1, background: `linear-gradient(110deg, ${m.dark}, color-mix(in srgb, ${m.dark} 70%, #000))` }}>
            {m.art && <img src={m.art} alt="" className="pointer-events-none absolute inset-0 size-full scale-150 object-cover opacity-30 blur-2xl" />}
            <div className="relative size-12 shrink-0 overflow-hidden rounded-[14px] shadow-[0_6px_16px_rgba(0,0,0,.35)]"><Art tr={tr} m={m} /></div>
            <div className="relative min-w-0 flex-1 text-white"><div className="truncate text-[13.5px] font-bold" dir="auto">{title}</div><div className="truncate text-[11.5px] opacity-70" dir="auto">{artist}</div></div>
            <button className="mini-play relative flex size-11 shrink-0 items-center justify-center rounded-full text-white" aria-label="play" onClick={(e) => { e.stopPropagation(); player.toggle() }}
              style={{ background: `conic-gradient(${m.c1} ${pct * 3.6}deg, rgba(255,255,255,.18) 0)` }}>
              <span className="absolute inset-[3px] rounded-full" style={{ background: m.dark }} />
              <PlayGlyph playing={p.playing} className="relative size-5" />
            </button>
            <button className="relative p-1.5 text-white/85" aria-label="next" onClick={(e) => { e.stopPropagation(); player.next() }}><Icon i={NextIcon} className="size-5" /></button>
            <button className="relative p-1.5 text-white/55" aria-label="close" onClick={(e) => { e.stopPropagation(); player.close() }}><Icon i={Cancel01Icon} className="size-4" /></button>
          </div>
        </div>
      )}
      {full && (
        <div data-sheet-open="" ref={(n) => { (fullRef as any).current = n; (stage as any).current = n }}
          className={`full-player on-dark fixed inset-0 z-[70] flex flex-col overflow-hidden text-white ${p.playing ? 'is-playing' : 'is-paused'}`}
          style={{ ['--pa' as any]: m.c1, ['--pb' as any]: m.c2, ['--pd' as any]: m.dark, background: `linear-gradient(180deg, ${m.dark} 0%, color-mix(in srgb, ${m.dark} 55%, #000) 70%, #050608 100%)` }}
          onTouchStart={(e) => { const y = e.touches[0].clientY; if (y < innerHeight * 0.22) dn.current = { y, dy: 0, on: true } }}
          onTouchMove={(e) => { if (!dn.current.on || !stage.current) return; dn.current.dy = Math.max(0, e.touches[0].clientY - dn.current.y); gsap.set(stage.current, { y: dn.current.dy }) }}
          onTouchEnd={() => { if (!dn.current.on || !stage.current) return; dn.current.on = false; if (dn.current.dy > 130) gsap.to(stage.current, { y: innerHeight, duration: 0.25, onComplete: () => setFull(false) }); else gsap.to(stage.current, { y: 0, duration: 0.3, ease: 'power3.out' }) }}>
          {m.art ? <img src={m.art} alt="" className="fp-bgart pointer-events-none absolute inset-0 size-full object-cover" /> : <div className="fp-bggen pointer-events-none absolute inset-0" />}
          <div className="fp-veil pointer-events-none absolute inset-0" />
          <div className="safe-top relative flex items-center gap-2 px-3 pt-2">
            <button className="fp-btn" aria-label="close" onClick={() => setFull(false)}><Icon i={ArrowDown01Icon} className="size-6" /></button>
            <div className="min-w-0 flex-1 text-center"><div className="text-[10.5px] font-bold tracking-[.22em] uppercase opacity-70">{t('playerTitle')}</div><div className="truncate text-[12.5px] font-semibold opacity-90" dir="auto">{m.album || tr.from || 'Cmail'}</div></div>
            <button className="fp-btn" aria-label="download" onClick={() => native.download(location.origin + tr.url.replace('disp=inline', 'disp=attach'), tr.name)}><Icon i={Download04Icon} className="size-5" /></button>
          </div>

          <div className="relative flex flex-1 flex-col justify-center gap-5 px-7 pb-2">
            <div className="flex justify-center">
              <div ref={artBox} className="fp-art relative aspect-square w-[min(82vw,360px)] touch-pan-y select-none" onPointerDown={swDown} onPointerMove={swMove} onPointerUp={swUp} onPointerCancel={swUp}>
                <div className="fp-art__glow absolute inset-[6%] rounded-[34px]" />
                <div className="fp-art__card relative size-full overflow-hidden rounded-[30px]"><Art tr={tr} m={m} big /><span className="fp-art__shine" /></div>
              </div>
            </div>
            <div className="mx-auto h-7 w-[min(82vw,360px)] opacity-90"><Spectrum playing={p.playing} color={m.c1} /></div>
            <div className="mx-auto w-full max-w-[380px]">
              <div className="min-w-0">
                <div className="fp-title overflow-hidden text-[23px] leading-8 font-black" dir="auto" key={'t' + p.i}><span className={title.length > 26 ? 'fp-marquee' : 'block truncate'}>{title}{title.length > 26 && <span aria-hidden className="ps-12">{title}</span>}</span></div>
                <div className="fp-sub mt-0.5 flex items-center gap-2 text-[14px]" key={'a' + p.i}>
                  <span className="min-w-0 truncate opacity-70" dir="auto">{artist}</span>
                  <span className="shrink-0 rounded-full bg-white/12 px-2 py-0.5 text-[10.5px] font-bold uppercase opacity-80">{(tr.name.split('.').pop() || '').slice(0, 4)}{tr.size ? ` · ${num((tr.size / 1048576).toFixed(1))}MB` : ''}</span>
                </div>
              </div>
              <div className="mt-4"><Seek t={p.t} d={p.d} buf={p.buf} color={m.c1} /></div>
              <div className="mt-3 flex items-center justify-between" dir="ltr">
                <button className={`fp-sm ${p.shuffle ? 'is-on' : ''}`} aria-label="shuffle" onClick={() => { emit({ shuffle: !p.shuffle }); native.haptic('tick') }}><Icon i={ShuffleIcon} className="size-[22px]" /></button>
                <button className="fp-sm big" aria-label="previous" onClick={() => player.prev()}><Icon i={PreviousIcon} className="size-8" /></button>
                <button className="fp-play" aria-label="play" onClick={() => player.toggle()}>
                  {p.loading && p.playing ? <span className="fp-spin" /> : null}
                  <PlayGlyph playing={p.playing} className="size-9" />
                </button>
                <button className="fp-sm big" aria-label="next" onClick={() => player.next()}><Icon i={NextIcon} className="size-8" /></button>
                <button className={`fp-sm ${p.repeat ? 'is-on' : ''}`} aria-label="repeat" onClick={() => { emit({ repeat: ((p.repeat + 1) % 3) as 0 | 1 | 2 }); native.haptic('tick') }}><Icon i={p.repeat === 2 ? RepeatOne01Icon : RepeatIcon} className="size-[22px]" /></button>
              </div>
            </div>
          </div>

          <div className="safe-bottom relative mx-auto flex w-full max-w-[420px] items-center justify-between gap-1 px-5 pb-4" dir="ltr">
            <button className="fp-pill" onClick={() => { player.rate(rates[(rates.indexOf(p.rate) + 1) % rates.length]); native.haptic('tick') }}>{num(p.rate)}×</button>
            <button className="fp-sm" aria-label="-10" onClick={() => player.seek(p.t - 10)}><Icon i={GoBackward10SecIcon} className="size-[22px]" /></button>
            <button className="fp-sm" aria-label="+10" onClick={() => player.seek(p.t + 10)}><Icon i={GoForward10SecIcon} className="size-[22px]" /></button>
            <button className="fp-sm" aria-label="mute" onClick={() => { const a = el(); a.muted = !a.muted; emit({ muted: a.muted }); native.haptic('tick') }}><Icon i={p.muted ? VolumeMute02Icon : VolumeHighIcon} className="size-[22px]" /></button>
            <button className="fp-pill flex items-center gap-1.5" onClick={() => { setQueue(true); native.haptic('tick') }}><Icon i={Playlist01Icon} className="size-4" />{num(p.i + 1)}/{num(p.list.length)}</button>
          </div>

          {queue && (
            <div className="absolute inset-0 z-[2] flex flex-col justify-end" onClick={() => setQueue(false)}>
              <div className="absolute inset-0 bg-black/40 fp-fade" />
              <div className="fp-queue safe-bottom relative max-h-[62vh] overflow-y-auto rounded-t-[28px] px-3 pt-2 pb-4" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-center pb-2"><span className="h-1.5 w-10 rounded-full bg-white/30" /></div>
                <div className="flex items-center px-2 pb-2"><b className="flex-1 text-[16px]">{t('upNext')}</b><span className="text-[12px] opacity-60">{num(p.list.length)}</span></div>
                {p.list.map((x, k) => {
                  const mx = metaOf(x)!
                  return (
                    <button key={x.id} onClick={() => player.at(k)} className={`fp-qrow flex w-full items-center gap-3 rounded-[16px] px-2 py-2 text-start ${k === p.i ? 'is-on' : ''}`}>
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-[12px]"><Art tr={x} m={mx} />{k === p.i && <span className="eq absolute inset-0 flex items-end justify-center gap-[3px] bg-black/45 pb-2.5"><i /><i /><i /></span>}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-bold" dir="auto">{mx.title || clean(x.name)}</span><span className="block truncate text-[12px] opacity-60" dir="auto">{mx.artist || x.from || ''}</span></span>
                      {k === p.i && <Icon i={MusicNote01Icon} className="size-4 opacity-80" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}

// ───────────────────────────── the video theatre ─────────────────────────────
/** Tap for the controls, double-tap a side to skip 10 s, hold for 2×, drag sideways to scrub, swipe down to close. */
export function VideoViewer({ src, name, onClose }: { src: string; name: string; onClose: () => void }) {
  const v = useRef<HTMLVideoElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [dur, setDur] = useState(0)
  const [buf, setBuf] = useState(0)
  const [ui, setUi] = useState(true)
  const [rate, setRate] = useState(1)
  const [muted, setMuted] = useState(false)
  const [wait, setWait] = useState(true)
  const [fit, setFit] = useState<'contain' | 'cover'>('contain')
  const [skip, setSkip] = useState<{ side: 'l' | 'r'; n: number; k: number } | null>(null)
  const [fast, setFast] = useState(false)
  const [scrub, setScrub] = useState<number | null>(null)
  const hide = useRef(0)
  const poke = (keep = false) => { setUi(true); clearTimeout(hide.current); if (!keep) hide.current = window.setTimeout(() => v.current && !v.current.paused && setUi(false), 2800) }
  useEffect(() => { player.close(); poke(); gsap.fromTo(box.current, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power3.out' }); return () => clearTimeout(hide.current) }, [])
  const root = useBack(onClose)
  const toggle = () => { const x = v.current!; x.paused ? x.play() : x.pause(); native.haptic('tick'); poke() }
  const pct = dur ? ((scrub ?? time) / dur) * 100 : 0
  // gestures on the picture
  const g = useRef({ x: 0, y: 0, t0: 0, lastTap: 0, mode: '' as '' | 'h' | 'v', hold: 0, held: false, start: 0, tapT: 0 })
  const down = (e: React.PointerEvent) => {
    const s = g.current
    s.x = e.clientX; s.y = e.clientY; s.t0 = Date.now(); s.mode = ''; s.held = false; s.start = v.current?.currentTime ?? 0
    s.hold = window.setTimeout(() => { if (!s.mode && v.current && !v.current.paused) { s.held = true; v.current.playbackRate = 2; setFast(true); native.haptic('ok') } }, 480)
  }
  const move = (e: React.PointerEvent) => {
    const s = g.current; if (s.held) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (!s.mode) { if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) s.mode = 'h'; else if (dy > 14 && dy > Math.abs(dx)) s.mode = 'v'; if (s.mode) clearTimeout(s.hold) }
    if (s.mode === 'h' && dur) { setScrub(Math.max(0, Math.min(dur, s.start + (dx / innerWidth) * Math.min(dur, 180)))); poke(true) }
    if (s.mode === 'v' && box.current) { gsap.set(box.current, { y: Math.max(0, dy), scale: 1 - Math.max(0, dy) / 2400 }); (root.current as HTMLElement).style.backgroundColor = `rgba(0,0,0,${Math.max(0.2, 1 - dy / 500)})` }
  }
  const up = (e: React.PointerEvent) => {
    const s = g.current; clearTimeout(s.hold)
    if (s.held) { s.held = false; if (v.current) v.current.playbackRate = rate; setFast(false); return }
    if (s.mode === 'h') { if (scrub != null && v.current) v.current.currentTime = scrub; setScrub(null); poke(); s.mode = ''; return }
    if (s.mode === 'v') {
      const dy = e.clientY - s.y; s.mode = ''
      if (dy > 140) { gsap.to(box.current, { y: innerHeight, opacity: 0, duration: 0.22, onComplete: onClose }); return }
      gsap.to(box.current, { y: 0, scale: 1, duration: 0.3, ease: 'power3.out' }); (root.current as HTMLElement).style.backgroundColor = ''
      return
    }
    // tap or double tap
    const now = Date.now()
    const third = e.clientX < innerWidth / 3 ? 'l' : e.clientX > (innerWidth * 2) / 3 ? 'r' : 'c'
    if (now - s.lastTap < 300 && third !== 'c') {
      clearTimeout(s.tapT); s.lastTap = 0
      const side = third as 'l' | 'r'
      const ltr = side === 'r'
      if (v.current) v.current.currentTime = Math.max(0, Math.min(dur, v.current.currentTime + (ltr ? 10 : -10)))
      setSkip((k) => ({ side, n: k && k.side === side ? k.n + 10 : 10, k: now })); native.haptic('tick')
      window.setTimeout(() => setSkip((k) => (k && k.k === now ? null : k)), 700)
      return
    }
    s.lastTap = now
    s.tapT = window.setTimeout(() => { if (third === 'c' && ui) toggle(); else { setUi((u) => !u); if (!ui) poke() } }, 260)
  }
  const pip = () => { try { (v.current as any)?.requestPictureInPicture?.() } catch { /* */ } }
  const canPip = typeof document !== 'undefined' && (document as any).pictureInPictureEnabled
  const bar = useRef<HTMLDivElement>(null)
  const barAt = (x: number) => { const r = bar.current!.getBoundingClientRect(); return Math.max(0, Math.min(1, (x - r.left) / r.width)) * dur }
  return (
    <div ref={root} data-sheet-open="" className="vtheatre on-dark fixed inset-0 z-[80] flex flex-col bg-black text-white">
      <div ref={box} className="absolute inset-0" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { clearTimeout(g.current.hold); setScrub(null) }} style={{ touchAction: 'none' }}>
        <video ref={v} src={src} playsInline autoPlay className="h-full w-full transition-[object-fit]" style={{ objectFit: fit }}
          onPlay={() => { setPlaying(true); poke() }} onPause={() => { setPlaying(false); poke(true) }} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onDurationChange={(e) => setDur(e.currentTarget.duration || 0)}
          onProgress={(e) => { try { const b = e.currentTarget.buffered; setBuf(b.length ? b.end(b.length - 1) : 0) } catch { /* */ } }}
          onWaiting={() => setWait(true)} onPlaying={() => setWait(false)} onCanPlay={() => setWait(false)} />
        {skip && <div key={skip.k} className={`vskip ${skip.side === 'l' ? 'is-l' : 'is-r'}`}><span className="vskip__ripple" /><b>{skip.side === 'l' ? '−' : '+'}{num(skip.n)}</b></div>}
        {fast && <div className="vpill absolute top-[18%] left-1/2 -translate-x-1/2">2× ▸▸</div>}
        {scrub != null && <div className="vpill absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[20px]">{clock(scrub)} <span className="opacity-60">/ {clock(dur)}</span></div>}
        {wait && <span className="vspin absolute top-1/2 left-1/2 -mt-7 -ml-7" />}
      </div>
      <div className={`pointer-events-none absolute inset-0 flex flex-col justify-between transition-opacity duration-300 ${ui ? 'opacity-100' : 'opacity-0'}`}>
        <div className={`safe-top flex items-center gap-2 bg-gradient-to-b from-black/75 to-transparent px-3 pt-3 pb-10 ${ui ? 'pointer-events-auto' : ''}`}>
          <button className="vbtn" aria-label="close" onClick={onClose}><Icon i={Cancel01Icon} className="size-5" /></button>
          <div className="min-w-0 flex-1 truncate text-[14px] font-bold" dir="auto">{name}</div>
          {canPip && <button className="vbtn" aria-label="pip" onClick={pip}><Icon i={PictureInPictureOnIcon} className="size-5" /></button>}
          <button className="vbtn" aria-label="download" onClick={() => native.download(location.origin + src.replace('disp=inline', 'disp=attach'), name)}><Icon i={Download04Icon} className="size-5" /></button>
        </div>
        <div className={`flex items-center justify-center gap-10 ${ui ? 'pointer-events-auto' : ''}`} dir="ltr">
          <button className="vbtn big" aria-label="-10" onClick={() => { v.current!.currentTime -= 10; poke() }}><Icon i={GoBackward10SecIcon} className="size-7" /></button>
          <button className="vplay" aria-label="play" onClick={toggle}><PlayGlyph playing={playing} className="size-10" /></button>
          <button className="vbtn big" aria-label="+10" onClick={() => { v.current!.currentTime += 10; poke() }}><Icon i={GoForward10SecIcon} className="size-7" /></button>
        </div>
        <div className={`safe-bottom flex flex-col gap-2 bg-gradient-to-t from-black/85 to-transparent px-4 pt-12 pb-4 ${ui ? 'pointer-events-auto' : ''}`} dir="ltr">
          <div ref={bar} className={`fseek on-video ${scrub != null ? 'is-drag' : ''}`} style={{ ['--pc' as any]: '#7fd8ff' }}
            onPointerDown={(e) => { if (!dur) return; (e.target as Element).setPointerCapture?.(e.pointerId); setScrub(barAt(e.clientX)); poke(true) }}
            onPointerMove={(e) => { if (scrub != null) setScrub(barAt(e.clientX)) }}
            onPointerUp={() => { if (scrub != null && v.current) v.current.currentTime = scrub; setScrub(null); poke() }}>
            <div className="fseek__track"><div className="fseek__buf" style={{ width: (dur ? (buf / dur) * 100 : 0) + '%' }} /><div className="fseek__fill" style={{ width: pct + '%' }} /></div>
            <div className="fseek__thumb" style={{ left: pct + '%' }} />
          </div>
          <div className="flex items-center gap-1.5 text-[12px]">
            <span className="font-mono font-semibold">{clock(scrub ?? time)} <span className="opacity-55">/ {clock(dur)}</span></span>
            <div className="flex-1" />
            <button className="vchip" onClick={() => { const r = [1, 1.25, 1.5, 2, 0.5, 0.75]; const n = r[(r.indexOf(rate) + 1) % r.length]; v.current!.playbackRate = n; setRate(n); poke() }}>{num(rate)}×</button>
            <button className="vbtn sm" aria-label="mute" onClick={() => { v.current!.muted = !muted; setMuted(!muted); poke() }}><Icon i={muted ? VolumeMute02Icon : VolumeHighIcon} className="size-[18px]" /></button>
            <button className="vbtn sm" aria-label="fit" onClick={() => { setFit(fit === 'contain' ? 'cover' : 'contain'); poke() }}><Icon i={FullScreenIcon} className="size-[18px]" /></button>
            <button className="vbtn sm" aria-label="fullscreen" onClick={() => { const d: any = document; if (d.fullscreenElement) d.exitFullscreen?.(); else (root.current as any)?.requestFullscreen?.().then(() => (screen.orientation as any)?.lock?.('landscape').catch(() => {})).catch(() => {}); poke() }}><Icon i={RotateClockwiseIcon} className="size-[18px]" /></button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ───────────────────────────── the picture lightbox ─────────────────────────────
/** Swipe through, pinch to zoom around your fingers, double-tap to zoom where you tapped, swipe down to close. */
export function Lightbox({ items, start, onClose }: { items: { url: string; name: string }[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start)
  const [ui, setUi] = useState(true)
  const [rot, setRot] = useState(0)
  const [loaded, setLoaded] = useState<Record<string, boolean>>({})
  const root = useBack(onClose)
  const track = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement | null>(null)
  const bg = useRef<HTMLDivElement>(null)
  const z = useRef({ s: 1, x: 0, y: 0 })
  const W = () => innerWidth
  const apply = (anim = false) => { const el = img.current; if (!el) return; el.style.transition = anim ? 'transform .32s cubic-bezier(.23,1,.32,1)' : 'none'; el.style.transform = `translate3d(${z.current.x}px,${z.current.y}px,0) scale(${z.current.s}) rotate(${rot}deg)` }
  const setTrack = (dx: number, anim = false) => { const t = track.current; if (!t) return; t.style.transition = anim ? 'transform .38s cubic-bezier(.23,1,.32,1)' : 'none'; t.style.transform = `translate3d(${-i * W() + dx}px,0,0)` }
  useLayoutEffect(() => { z.current = { s: 1, x: 0, y: 0 }; setRot(0); setTrack(0, true); native.haptic('tick') }, [i])
  useEffect(() => { apply(true) }, [rot])
  useEffect(() => { gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 0.25 }); setTrack(0) }, [])
  const go = (n: number) => { if (n < 0 || n >= items.length) { setTrack(0, true); return } setI(n) }
  const clamp = () => {
    const el = img.current; if (!el) return
    const s = z.current.s
    if (s <= 1.01) { z.current = { s: 1, x: 0, y: 0 }; return }
    const r = el.getBoundingClientRect(); const bw = r.width, bh = r.height
    const mx = Math.max(0, (bw - innerWidth) / 2), my = Math.max(0, (bh - innerHeight) / 2)
    z.current.x = Math.max(-mx, Math.min(mx, z.current.x)); z.current.y = Math.max(-my, Math.min(my, z.current.y))
  }
  const g = useRef({ x: 0, y: 0, d: 0, s: 1, ox: 0, oy: 0, cx: 0, cy: 0, last: 0, mode: '' as '' | 'pinch' | 'pan' | 'swipe' | 'down', moved: false, tapT: 0 })
  const dist = (t: React.TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
  const onStart = (e: React.TouchEvent) => {
    const s = g.current
    if (e.touches.length === 2) { s.mode = 'pinch'; s.d = dist(e.touches); s.s = z.current.s; s.ox = z.current.x; s.oy = z.current.y; s.cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - innerWidth / 2; s.cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - innerHeight / 2; return }
    s.x = e.touches[0].clientX; s.y = e.touches[0].clientY; s.ox = z.current.x; s.oy = z.current.y; s.mode = ''; s.moved = false
  }
  const onMove = (e: React.TouchEvent) => {
    const s = g.current
    if (s.mode === 'pinch' && e.touches.length === 2) {
      const ns = Math.max(1, Math.min(6, s.s * dist(e.touches) / s.d)); const k = ns / s.s
      z.current = { s: ns, x: s.cx - (s.cx - s.ox) * k, y: s.cy - (s.cy - s.oy) * k }; apply(); return
    }
    if (e.touches.length !== 1) return
    const dx = e.touches[0].clientX - s.x, dy = e.touches[0].clientY - s.y
    if (!s.mode) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      s.moved = true
      s.mode = z.current.s > 1.01 ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'swipe' : dy > 0 ? 'down' : 'pan'
    }
    if (s.mode === 'pan') { z.current.x = s.ox + dx; z.current.y = s.oy + dy; apply() }
    if (s.mode === 'swipe') { const edge = (i === 0 && dx > 0) || (i === items.length - 1 && dx < 0); setTrack(edge ? dx * 0.35 : dx) }
    if (s.mode === 'down') { z.current.y = dy; z.current.s = 1 - Math.min(0.3, dy / 1500); apply(); if (bg.current) bg.current.style.opacity = String(Math.max(0.15, 1 - dy / 420)) }
  }
  const onEnd = (e: React.TouchEvent) => {
    const s = g.current
    if (s.mode === 'pinch') { if (e.touches.length === 0) { s.mode = ''; clamp(); apply(true) } return }
    if (s.mode === 'swipe') {
      const dx = e.changedTouches[0].clientX - s.x; s.mode = ''
      const fwd = dx < 0
      if (Math.abs(dx) > W() * 0.18) go(fwd ? i + 1 : i - 1); else setTrack(0, true)
      return
    }
    if (s.mode === 'down') {
      const dy = e.changedTouches[0].clientY - s.y; s.mode = ''
      if (dy > 120) { gsap.to(root.current, { opacity: 0, duration: 0.2, onComplete: onClose }); return }
      z.current = { s: 1, x: 0, y: 0 }; apply(true); if (bg.current) bg.current.style.opacity = '1'; return
    }
    if (s.mode === 'pan') { s.mode = ''; clamp(); apply(true); return }
    if (s.moved) return
    // taps: double zooms where you tapped, single shows / hides the chrome
    const now = Date.now(); const t0 = e.changedTouches[0]
    if (now - s.last < 280) {
      clearTimeout(s.tapT); s.last = 0
      if (z.current.s > 1.01) z.current = { s: 1, x: 0, y: 0 }
      else { const k = 2.6; const px = t0.clientX - innerWidth / 2, py = t0.clientY - innerHeight / 2; z.current = { s: k, x: -px * (k - 1), y: -py * (k - 1) }; clamp() }
      apply(true); native.haptic('tick'); return
    }
    s.last = now; s.tapT = window.setTimeout(() => setUi((u) => !u), 280)
  }
  const it = items[i]
  return (
    <div ref={root} data-sheet-open="" className="lbox on-dark fixed inset-0 z-[80] text-white" style={{ touchAction: 'none' }}>
      <div ref={bg} className="absolute inset-0 bg-black" />
      {loaded[it.url] && <img src={it.url} alt="" className="pointer-events-none absolute inset-0 size-full scale-125 object-cover opacity-25 blur-3xl" />}
      <div className="absolute inset-0 overflow-hidden" onTouchStart={onStart} onTouchMove={onMove} onTouchEnd={onEnd}>
        <div ref={track} className="flex h-full will-change-transform" dir="ltr" style={{ width: items.length * 100 + 'vw' }}>
          {items.map((x, k) => (
            <div key={x.url} className="relative flex h-full w-screen shrink-0 items-center justify-center">
              {Math.abs(k - i) <= 1 && (
                <>
                  {!loaded[x.url] && <span className="vspin absolute" />}
                  <img ref={k === i ? (n) => { img.current = n } : undefined} src={x.url} alt="" draggable={false} onLoad={() => setLoaded((l) => ({ ...l, [x.url]: true }))}
                    className={`lb-img max-h-full max-w-full object-contain ${loaded[x.url] ? 'is-on' : ''}`} style={k === i ? undefined : { transform: 'none' }} />
                </>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className={`pointer-events-none absolute inset-0 flex flex-col justify-between transition-opacity duration-300 ${ui ? 'opacity-100' : 'opacity-0'}`}>
        <div className={`safe-top flex items-center gap-2 bg-gradient-to-b from-black/70 to-transparent px-3 pt-3 pb-8 ${ui ? 'pointer-events-auto' : ''}`}>
          <button className="vbtn" aria-label="close" onClick={onClose}><Icon i={Cancel01Icon} className="size-5" /></button>
          <div className="min-w-0 flex-1"><div className="truncate text-[14px] font-bold" dir="auto">{it.name}</div></div>
          <span className="vchip" dir="ltr">{num(i + 1)} / {num(items.length)}</span>
          <button className="vbtn" aria-label="rotate" onClick={() => { setRot((r) => r + 90); native.haptic('tick') }}><Icon i={RotateClockwiseIcon} className="size-5" /></button>
          <button className="vbtn" aria-label="download" onClick={() => native.download(location.origin + it.url.replace('disp=inline', 'disp=attach'), it.name)}><Icon i={Download04Icon} className="size-5" /></button>
        </div>
        {items.length > 1 && (
          <div className={`safe-bottom bg-gradient-to-t from-black/75 to-transparent pt-8 pb-4 ${ui ? 'pointer-events-auto' : ''}`}>
            <div className="scroll flex justify-center gap-2 overflow-x-auto px-4">
              {items.map((x, k) => <button key={x.url} onClick={() => setI(k)} className={`lb-thumb size-14 shrink-0 overflow-hidden rounded-[14px] ${k === i ? 'is-on' : ''}`}><img src={x.url} alt="" className="size-full object-cover" loading="lazy" /></button>)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
if ((import.meta as any).env?.DEV) (window as any).__player = player
