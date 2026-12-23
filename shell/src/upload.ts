// The one send in flight, outside the composer, so it keeps going (and stays visible) when minimized.
export type SendState = { draftId?: string; stage: 'prep' | 'up' | 'deliver' | 'done' | 'fail'; sent: number; total: number; rate?: number; err?: string; files: number; subject?: string; min?: boolean } | null
let cur: SendState = null
const subs = new Set<(s: SendState) => void>()
export const getSend = () => cur
export function setSend(s: SendState | ((p: SendState) => SendState)) { cur = typeof s === 'function' ? s(cur) : s; subs.forEach((f) => f(cur)) }
export function onSend(f: (s: SendState) => void) { subs.add(f); return () => { subs.delete(f) } }
