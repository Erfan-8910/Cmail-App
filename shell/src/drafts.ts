// Drafts live on this phone only (never on the server): a small list in localStorage.
export type LocalDraft = { id: string; from?: string; to?: string; cc?: string; bcc?: string; subject?: string; body?: string; at: number }
const KEY = 'cmail_drafts_v1'
const emit = () => window.dispatchEvent(new CustomEvent('cmail:drafts'))
export function listDrafts(): LocalDraft[] {
  try {
    const old = localStorage.getItem('cmail_draft') // the single draft of earlier builds joins the list once
    let l: LocalDraft[] = JSON.parse(localStorage.getItem(KEY) || '[]')
    if (old) { try { const d = JSON.parse(old); if (d && (d.to || d.subject || d.body)) l = [{ ...d, id: 'd' + (d.at || Date.now()), at: d.at || Date.now() }, ...l] } catch { /* */ } localStorage.removeItem('cmail_draft'); localStorage.setItem(KEY, JSON.stringify(l)) }
    return Array.isArray(l) ? l.sort((a, b) => b.at - a.at) : []
  } catch { return [] }
}
export function saveDraft(d: LocalDraft) {
  const l = listDrafts().filter((x) => x.id !== d.id)
  l.unshift({ ...d, at: Date.now() })
  try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 50))) } catch { /* full */ }
  emit()
}
export function deleteDraft(id: string) { try { localStorage.setItem(KEY, JSON.stringify(listDrafts().filter((x) => x.id !== id))) } catch { /* */ } emit() }
export const newDraftId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
