import { type Attachment, type Email } from '../api'
import { t } from '../i18n'
import { toast } from '../ui'
import { openPrint } from './printdoc'
import { sanitizeEmailHtml, rewriteCidRefs, mailFrameCss, detectDir, MAIL_FRAME_CSP } from './mailtext'

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

/** The letter as the web panel renders it: same sanitizer, same cid rewriting, same frame CSS and CSP. */
export function letterDoc(e: Email, atts: Attachment[], mode: 'html' | 'text', dark = false) {
  const cids = new Map<string, string>()
  for (const a of atts) { const k = String(a.content_id ?? '').toLowerCase().replace(/(^\s*cid:)|[<>\s]/g, ''); if (k && a.available !== 0) cids.set(k, `/api/emails/attachment/${a.id}?disp=inline`) }
  let body = '', dir = 'ltr'
  if (mode === 'html' && e.html_body) {
    const doc = rewriteCidRefs(sanitizeEmailHtml(e.html_body), cids)
    dir = detectDir(doc)
    doc.querySelectorAll('a[href]').forEach((a: any) => a.setAttribute('target', '_blank'))
    body = (doc.head?.innerHTML ?? '').replace(/<meta[^>]*>/gi, '') + '</head><body>' + doc.body.innerHTML
  } else {
    const txt = esc(e.text_body || e.preview || '—').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank">$1</a>')
    dir = /[\u0600-\u06FF]/.test(e.text_body || '') ? 'rtl' : 'ltr'
    body = `</head><body><div style="white-space:pre-wrap;word-break:break-word">${txt}</div>`
  }
  return `<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${MAIL_FRAME_CSP}"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>${mailFrameCss()} body{padding:4px 16px 20px;${dark ? '' : ''}} html{background:#fff}
/* the frame is sized to the letter by the app: it never scrolls itself, so a drag on the letter always moves the page */
html,body{height:auto!important;min-height:0!important;max-height:none!important;overscroll-behavior:auto!important} html{overflow-y:hidden!important} body{overflow:visible!important}</style>${body}</body></html>`
}

export const printLetter = (id: string) => openPrint(id).catch(() => toast(t('error')))
