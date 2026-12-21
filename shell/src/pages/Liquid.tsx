import { useEffect, useRef, useState } from 'react'
import { prefs } from '../prefs'

/**
 * v1.6.1 — the About page's liquid sky.
 * A WebGL fragment shader: a slowly flowing, domain-warped colour field with gooey metaballs on top
 * (glossy surface from the field's gradient, a soft glow around each drop). Colours come from the
 * app's own accent, so it is green by default and follows any accent, in day and in night.
 * Cheap on phones: drawn at ~half resolution and upscaled (the picture is soft anyway), capped at 30 fps,
 * paused when the page is hidden. Calm motion / reduced motion: one still frame. No WebGL: CSS blobs.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`
const FRAG = `
precision mediump float;
uniform vec2 u_res; uniform float u_t; uniform float u_scroll;
uniform vec3 u_a; uniform vec3 u_b; uniform vec3 u_c; uniform vec3 u_bg; uniform float u_dark;
uniform vec3 u_touch; // xy in 0..1 (y up), z = strength 0..1
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / u_res;
  float asp = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  float t = u_t * .055;
  // the flowing liquid underneath (domain warping)
  vec2 q = vec2(fbm(p * 1.5 + vec2(0., t)), fbm(p * 1.5 + vec2(5.2, -t * 1.3)));
  vec2 r = vec2(fbm(p * 1.3 + 2. * q + vec2(1.7, 9.2) + t * 1.4), fbm(p * 1.3 + 2. * q + vec2(8.3, 2.8) - t));
  float f = fbm(p * 1.15 + 2.4 * r + u_scroll * .25);
  float k1 = u_dark > .5 ? .62 : .42;
  vec3 col = mix(u_bg, u_a, smoothstep(.28, .95, f) * k1);
  col = mix(col, u_b, smoothstep(.45, 1.05, length(q)) * k1 * .7);
  col = mix(col, u_c, smoothstep(.55, 1., r.x) * k1 * .55);
  // gooey drops
  float field = 0.; vec2 grad = vec2(0.);
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec2 c = vec2(.5 * asp + .44 * asp * sin(u_t * (.11 + fi * .021) + fi * 1.9),
                  .5 + .42 * cos(u_t * (.085 + fi * .027) + fi * 2.7) + .12 * sin(u_scroll * 2.2 + fi * 1.3));
    float rad = .085 + .035 * sin(fi * 3.1 + u_t * .33) + .02 * mod(fi, 3.);
    vec2 d = p - c; float dd = dot(d, d) + 1e-4;
    float k = rad * rad / dd; field += k; grad += -2. * k * d / dd;
  }
  if (u_touch.z > .001) {
    vec2 d = p - vec2(u_touch.x * asp, u_touch.y); float dd = dot(d, d) + 1e-4;
    float rr = .11 * u_touch.z; float k = rr * rr / dd; field += k; grad += -2. * k * d / dd;
  }
  float edge = smoothstep(.85, 1.12, field);
  vec3 n = normalize(vec3(-grad * .05, 1.));
  vec3 L = normalize(vec3(-.45, .6, .75));
  float diff = clamp(dot(n, L), 0., 1.);
  float spec = pow(clamp(dot(reflect(-L, n), vec3(0., 0., 1.)), 0., 1.), 28.);
  vec3 drop = mix(u_a, u_b, clamp(uv.y + .35 * sin(u_t * .21 + uv.x * 3.), 0., 1.));
  drop = mix(drop, u_c, smoothstep(1.3, 3.2, field) * .55);
  drop *= .72 + .38 * diff;
  drop += spec * (u_dark > .5 ? .55 : .7);
  col = mix(col, drop, edge * (u_dark > .5 ? .82 : .5));
  col += u_a * smoothstep(.42, .88, field) * (1. - edge) * (u_dark > .5 ? .22 : .10);
  // a soft vignette keeps the edges calm and the text readable
  float v = smoothstep(1.25, .35, length(uv - vec2(.5, .55)));
  col = mix(u_bg, col, .55 + .45 * v);
  gl_FragColor = vec4(col, 1.);
}`

const hex = (s: string) => { const m = s.trim().match(/^#?([0-9a-f]{6})$/i); if (!m) return null; const n = parseInt(m[1], 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] }
const parseColor = (s: string): number[] | null => {
  const h = hex(s); if (h) return h
  const m = s.match(/rgba?\(([^)]+)\)/); if (m) { const [r, g, b] = m[1].split(/[ ,/]+/).map(Number); return [r / 255, g / 255, b / 255] }
  return null
}
function rgb2hsl([r, g, b]: number[]) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn; const s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l] }
function hsl2rgb(h: number, s: number, l: number) { h = ((h % 360) + 360) % 360 / 360; const f = (n: number) => { const k = (n + h * 12) % 12; const a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)) }; return [f(0), f(8), f(4)] }

/** palette from the live accent: the accent, a teal step and a sky step around it */
function palette() {
  const cs = getComputedStyle(document.documentElement)
  const dark = document.documentElement.dataset.theme !== 'light'
  const acc = parseColor(cs.getPropertyValue('--accent')) || [0.18, 0.75, 0.44]
  const bg = parseColor(cs.getPropertyValue('--bg')) || (dark ? [0.06, 0.07, 0.07] : [0.95, 0.96, 0.96])
  const [h, s] = rgb2hsl(acc)
  const sat = Math.max(0.55, s)
  const a = dark ? hsl2rgb(h, sat, 0.5) : hsl2rgb(h, sat * 0.9, 0.62)
  const b = dark ? hsl2rgb(h + 34, sat, 0.46) : hsl2rgb(h + 34, sat * 0.85, 0.66)
  const c = dark ? hsl2rgb(h + 72, sat * 0.9, 0.58) : hsl2rgb(h + 72, sat * 0.8, 0.74)
  const base = dark ? bg.map((x, i) => x * 0.75 + [0.01, 0.04, 0.03][i]) : bg
  return { a, b, c, bg: base, dark }
}

export function LiquidSky({ scroller }: { scroller?: React.RefObject<HTMLElement | null> }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const [gl, setGl] = useState<'try' | 'on' | 'off'>('try')
  useEffect(() => {
    const canvas = cv.current!
    const ctx = (canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false }) || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null
    if (!ctx) { setGl('off'); return }
    const sh = (type: number, src: string) => { const s = ctx.createShader(type)!; ctx.shaderSource(s, src); ctx.compileShader(s); if (!ctx.getShaderParameter(s, ctx.COMPILE_STATUS)) throw new Error(ctx.getShaderInfoLog(s) || 'shader'); return s }
    let prog: WebGLProgram
    try {
      prog = ctx.createProgram()!
      ctx.attachShader(prog, sh(ctx.VERTEX_SHADER, VERT)); ctx.attachShader(prog, sh(ctx.FRAGMENT_SHADER, FRAG)); ctx.linkProgram(prog)
      if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) throw new Error('link')
    } catch (e) { try { (window as any).Native?.log?.('liquid: ' + e) } catch { /* */ } setGl('off'); return }
    ctx.useProgram(prog)
    const buf = ctx.createBuffer(); ctx.bindBuffer(ctx.ARRAY_BUFFER, buf)
    ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), ctx.STATIC_DRAW)
    const loc = ctx.getAttribLocation(prog, 'p'); ctx.enableVertexAttribArray(loc); ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0)
    const U = (n: string) => ctx.getUniformLocation(prog, n)
    const uRes = U('u_res'), uT = U('u_t'), uScroll = U('u_scroll'), uA = U('u_a'), uB = U('u_b'), uC = U('u_c'), uBg = U('u_bg'), uDark = U('u_dark'), uTouch = U('u_touch')
    const setPal = () => { const p = palette(); ctx.uniform3fv(uA, p.a); ctx.uniform3fv(uB, p.b); ctx.uniform3fv(uC, p.c); ctx.uniform3fv(uBg, p.bg); ctx.uniform1f(uDark, p.dark ? 1 : 0) }
    setPal()
    // ~half resolution: the liquid is soft, and this keeps phones cool
    const size = () => {
      const r = canvas.getBoundingClientRect(); const q = Math.min(window.devicePixelRatio || 1, 2) * 0.42
      const w = Math.max(64, Math.round(r.width * q)), h = Math.max(64, Math.round(r.height * q))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; ctx.viewport(0, 0, w, h) }
      ctx.uniform2f(uRes, w, h)
    }
    size()
    setGl('on')
    const still = () => prefs().calm || matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = { x: 0.5, y: 0.5, z: 0, want: 0 }
    let t0 = performance.now() - 40000 * Math.random(), last = 0, raf = 0, alive = true, scrollY = 0
    const draw = (now: number) => {
      const t = still() ? 37 : (now - t0) / 1000
      touch.z += (touch.want - touch.z) * 0.12
      ctx.uniform1f(uT, t); ctx.uniform1f(uScroll, scrollY); ctx.uniform3f(uTouch, touch.x, touch.y, touch.z)
      ctx.drawArrays(ctx.TRIANGLES, 0, 6)
    }
    const loop = (now: number) => {
      if (!alive) return
      raf = requestAnimationFrame(loop)
      if (document.hidden) return
      if (now - last < 33) return // 30 fps is plenty for a slow liquid
      last = now
      draw(now)
      if (still() && touch.z < 0.01) { cancelAnimationFrame(raf); raf = 0 }
    }
    const kick = () => { if (!raf && alive) { last = 0; raf = requestAnimationFrame(loop) } }
    raf = requestAnimationFrame(loop)
    const ro = new ResizeObserver(() => { size(); draw(performance.now()) }); ro.observe(canvas)
    const mo = new MutationObserver(() => { setPal(); draw(performance.now()); kick() })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent', 'data-calm', 'style'] })
    // scrolling sways the drops; a finger leaves a drop that follows it
    const sc = scroller?.current
    const onScroll = () => { scrollY = (sc?.scrollTop || 0) / Math.max(1, innerHeight); if (still()) draw(performance.now()) }
    const host = canvas.parentElement?.parentElement || window
    const onMove = (e: Event) => { const pe = e as PointerEvent; const r = canvas.getBoundingClientRect(); touch.x = (pe.clientX - r.left) / r.width; touch.y = 1 - (pe.clientY - r.top) / r.height; touch.want = 1; kick() }
    const onUp = () => { touch.want = 0 }
    sc?.addEventListener('scroll', onScroll, { passive: true })
    host.addEventListener('pointerdown', onMove, { passive: true }); host.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true }); window.addEventListener('pointercancel', onUp, { passive: true })
    const lost = (e: Event) => { e.preventDefault(); setGl('off') }
    canvas.addEventListener('webglcontextlost', lost)
    return () => {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect()
      sc?.removeEventListener('scroll', onScroll); host.removeEventListener('pointerdown', onMove); host.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); canvas.removeEventListener('webglcontextlost', lost)
      try { ctx.getExtension('WEBGL_lose_context')?.loseContext() } catch { /* */ }
    }
  }, [])
  return (
    <div className={`liquid-sky is-${gl}`} aria-hidden>
      <canvas ref={cv} className="liquid-sky__gl" />
      {/* no WebGL: the same idea in CSS — gooey blobs melting into each other */}
      {gl === 'off' && (
        <div className="liquid-css"><div className="liquid-css__goo">{Array.from({ length: 6 }, (_, k) => <i key={k} />)}</div></div>
      )}
      <div className="liquid-sky__veil" />
    </div>
  )
}
