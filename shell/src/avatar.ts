// v1.6 — faces: a distinct, deterministic colour per address, and the sender's real picture when one exists.

/**
 * Eighteen hues spread around the wheel, each deep enough for white letters in daylight and bright
 * enough to stand out at night. One solid hue per address (no two-colour mix), so neighbours never blur
 * into each other the way the old random gradients did.
 */
export const AVATAR_PALETTE = [
  '#E53935', // red
  '#D81B60', // pink
  '#AD1457', // raspberry
  '#8E24AA', // purple
  '#5E35B1', // deep purple
  '#3949AB', // indigo
  '#1E88E5', // blue
  '#0277BD', // ocean
  '#00838F', // cyan
  '#00897B', // teal
  '#2E7D32', // green
  '#558B2F', // olive
  '#9E7700', // mustard
  '#EF6C00', // orange
  '#D84315', // rust
  '#6D4C41', // brown
  '#546E7A', // slate
  '#C2185B', // magenta
] as const

/** FNV-1a: a stable, well-spread hash of the normalized key. */
export function hash32(s: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h >>> 0
}
/** The address (or name) that owns a colour: case, spaces and display-name noise never change it. */
export const colorKey = (s: string) => {
  const m = /<?([^\s<>]+@[^\s<>]+)>?/.exec(s || '')
  return (m ? m[1] : s || '?').trim().toLowerCase()
}
export function avatarColor(key: string) { return AVATAR_PALETTE[hash32(colorKey(key)) % AVATAR_PALETTE.length] }
/** The first real letter of a name or address (skips quotes, digits-only prefixes and emoji). */
export function initialOf(name: string) {
  const s = (name || '').replace(/^["'\s]+/, '').replace(/^out:/, '')
  const ch = Array.from(s).find((c) => /[\p{L}\p{N}]/u.test(c))
  return (ch || '?').toUpperCase()
}

// ─────────── MD5 (for Gravatar) — compact, dependency-free ───────────
export function md5(str: string): string {
  const bytes = new TextEncoder().encode(str)
  const n = bytes.length
  const words = new Uint32Array((((n + 8) >>> 6) + 1) * 16)
  for (let i = 0; i < n; i++) words[i >> 2] |= bytes[i] << ((i % 4) * 8)
  words[n >> 2] |= 0x80 << ((n % 4) * 8)
  words[words.length - 2] = n * 8
  const K = new Uint32Array(64).map((_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32))
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476
  for (let o = 0; o < words.length; o += 16) {
    let A = a0, B = b0, C = c0, D = d0
    for (let i = 0; i < 64; i++) {
      let F: number, g: number
      if (i < 16) { F = (B & C) | (~B & D); g = i }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16 }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16 }
      else { F = C ^ (B | ~D); g = (7 * i) % 16 }
      const tmp = D; D = C; C = B
      const x = (A + F + K[i] + words[o + g]) >>> 0
      const s = S[(i >> 4) * 4 + (i % 4)]
      B = (B + ((x << s) | (x >>> (32 - s)))) >>> 0
      A = tmp
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0
  }
  return [a0, b0, c0, d0].map((v) => Array.from({ length: 4 }, (_, i) => ((v >>> (i * 8)) & 255).toString(16).padStart(2, '0')).join('')).join('')
}

// ─────────── sender pictures: Gravatar → BIMI → the domain's icon, cached ───────────
/** Free-mail and relay domains: their icon is the provider's, never the person's — only Gravatar speaks for them. */
const PERSONAL = new Set(['gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'proton.me', 'protonmail.com', 'pm.me', 'gmx.com', 'gmx.de', 'mail.com', 'yandex.com', 'yandex.ru', 'mail.ru', 'zoho.com', 'tutanota.com', 'tuta.io', 'fastmail.com', 'hey.com', 'qq.com', '163.com', '126.com', 'chmail.ir', 'yahoo.co.uk', 'web.de', 'inbox.ru', 'bk.ru', 'list.ru', 'rambler.ru', 'duck.com', 'privaterelay.appleid.com', 'simplelogin.com', 'anonaddy.me'])

const LS = 'cmail_faces_v2'
const TTL_HIT = 14 * 86400000, TTL_MISS = 3 * 86400000
type Entry = { u: string; at: number }
let store: Record<string, Entry> = (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}') } catch { return {} } })()
let saveT = 0
const persist = () => { clearTimeout(saveT); saveT = window.setTimeout(() => { try { const keys = Object.keys(store); if (keys.length > 900) keys.sort((a, b) => store[a].at - store[b].at).slice(0, keys.length - 700).forEach((k) => delete store[k]); localStorage.setItem(LS, JSON.stringify(store)) } catch { /* quota */ } }, 800) }
const fresh = (e?: Entry) => !!e && Date.now() - e.at < (e.u ? TTL_HIT : TTL_MISS)

const inflight = new Map<string, Promise<string>>()
let running = 0
const queue: (() => void)[] = []
const slot = <T,>(fn: () => Promise<T>) => new Promise<T>((res) => {
  const go = () => { running++; fn().then(res, () => res('' as any)).finally(() => { running--; queue.shift()?.() }) }
  running < 4 ? go() : queue.push(go)
})

/** Loads an image and answers its url only if it really is a picture (and big enough to be one). */
function probe(url: string, minSize = 24, ms = 6000): Promise<string> {
  return new Promise((res) => {
    const img = new Image()
    const tm = setTimeout(() => { img.src = ''; res('') }, ms)
    img.referrerPolicy = 'no-referrer'
    img.onload = () => { clearTimeout(tm); res(img.naturalWidth >= minSize && img.naturalHeight >= minSize ? url : '') }
    img.onerror = () => { clearTimeout(tm); res('') }
    img.src = url
  })
}

async function bimi(domain: string): Promise<string> {
  try {
    const r = await fetch(`https://cloudflare-dns.com/dns-query?name=default._bimi.${encodeURIComponent(domain)}&type=TXT`, { headers: { accept: 'application/dns-json' } })
    const j = await r.json()
    for (const a of j.Answer ?? []) {
      const txt = String(a.data || '').replace(/"\s*"/g, '').replace(/"/g, '')
      const m = /(?:^|;)\s*l=([^;\s]+)/i.exec(txt)
      if (/v=BIMI1/i.test(txt) && m && /^https:\/\//i.test(m[1])) return probe(m[1], 1)
    }
  } catch { /* no DoH, no BIMI */ }
  return ''
}

async function resolve(email: string): Promise<string> {
  const domain = email.split('@')[1] || ''
  const g = await probe(`https://www.gravatar.com/avatar/${md5(email)}?s=240&d=404`, 24)
  if (g) return g
  if (!domain || PERSONAL.has(domain)) return ''
  const dk = '@' + domain
  if (fresh(store[dk])) return store[dk].u
  // the organisation's own mark: BIMI first (it is the brand's signed logo), then its site icon
  let u = await bimi(domain)
  if (!u) {
    const root = domain.split('.').slice(-2).join('.')
    u = await probe(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`, 32)
    if (!u && root !== domain) u = await probe(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(root)}&sz=128`, 32)
    if (!u) u = await probe(`https://icons.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`, 32)
  }
  store[dk] = { u, at: Date.now() }
  return u
}

/** The sender's picture url, or '' when none exists (cached for days, misses too). */
export function senderPicture(addr: string): Promise<string> {
  const email = colorKey(addr)
  if (!/^[^@\s]+@[^@\s]+\.[a-z0-9-]{2,}$/i.test(email)) return Promise.resolve('')
  const hit = store[email]
  if (fresh(hit)) return Promise.resolve(hit.u)
  const p0 = inflight.get(email)
  if (p0) return p0
  const p = slot(() => resolve(email)).then((u) => { store[email] = { u, at: Date.now() }; persist(); inflight.delete(email); return u })
  inflight.set(email, p)
  return p
}
/** What the cache already knows, synchronously — so a known face paints on the first frame. */
export const cachedPicture = (addr: string) => { const e = store[colorKey(addr)]; return fresh(e) ? e.u : undefined }
export function clearPictures() { store = {}; try { localStorage.removeItem(LS) } catch { /* */ } }

/** How a picture sits in the circle: a person's photo fills it, a brand mark or site icon floats on white. */
export const pictureKind = (u: string) => (/gravatar\.com/.test(u) ? 'photo' : /favicon|duckduckgo|gstatic/.test(u) ? 'icon' : 'mark')
