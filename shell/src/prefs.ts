import { useSyncExternalStore } from 'react'

/** The phone's own choices for how mail looks and behaves — kept on the device, like Gmail's settings. */
export type SwipeAct = 'delete' | 'read' | 'archive' | 'star' | 'none'
export type Prefs = {
  density: 'comfy' | 'compact'
  avatars: boolean
  preview: 0 | 1 | 2
  sections: boolean
  swipeL: SwipeAct
  swipeR: SwipeAct
  confirmDelete: boolean
  readerSize: 90 | 100 | 115 | 130
  readerFit: boolean
  readerDetails: boolean
  unreadBadge: boolean
  startBox: 'inbox' | 'unread' | 'last'
  /** v1.6: real sender pictures (Gravatar, BIMI, the domain's icon) */
  senderPics: boolean
  /** v1.6: the app's accent colour */
  accent: Accent
  /** v1.6: calmer motion */
  calm: boolean
}
export type Accent = 'green' | 'blue' | 'violet' | 'rose' | 'amber' | 'teal'
export const ACCENTS: { id: Accent; c: string; fa: string; en: string }[] = [
  { id: 'green', c: '#2fbf71', fa: 'زمردی', en: 'Emerald' }, { id: 'teal', c: '#14b8a6', fa: 'فیروزه', en: 'Teal' }, { id: 'blue', c: '#3b82f6', fa: 'آبی', en: 'Ocean' },
  { id: 'violet', c: '#8b5cf6', fa: 'بنفش', en: 'Violet' }, { id: 'rose', c: '#f43f5e', fa: 'گلی', en: 'Rose' }, { id: 'amber', c: '#f59e0b', fa: 'کهربا', en: 'Amber' },
]
export function applyAccent(a: Accent) { document.documentElement.dataset.accent = a }
export function applyCalm(v: boolean) { document.documentElement.toggleAttribute('data-calm', v) }
const DEF: Prefs = { density: 'comfy', avatars: true, preview: 1, sections: true, swipeL: 'delete', swipeR: 'read', confirmDelete: false, readerSize: 100, readerFit: true, readerDetails: false, unreadBadge: true, startBox: 'inbox', senderPics: true, accent: 'green', calm: false }
const KEY = 'cmail_prefs'
let cur: Prefs = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return DEF } })()
const subs = new Set<() => void>()
export const prefs = () => cur
export function setPref<K extends keyof Prefs>(k: K, v: Prefs[K]) { cur = { ...cur, [k]: v }; if (k === 'accent') applyAccent(v as Accent); if (k === 'calm') applyCalm(!!v); localStorage.setItem(KEY, JSON.stringify(cur)); subs.forEach((f) => f()) }
export const usePrefs = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => cur)
