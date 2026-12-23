import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Attachment01Icon, Cancel01Icon, Delete02Icon, LockIcon, MailSend01Icon, Note01Icon, PencilEdit02Icon, File01Icon, ArrowDown01Icon, ArrowUp01Icon, FloppyDiskIcon } from '@hugeicons/core-free-icons'
import { gsap } from 'gsap'
import { api } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { native } from '../native'
import { useStore, type Draft } from '../store'
import { Avatar, Btn, Confirm, Field, Icon, Sheet, num, size as fmtBytes, toast, Chip, Spinner, T } from '../ui'
import { saveDraft, deleteDraft, newDraftId } from '../drafts'
import { setSend, getSend } from '../upload'

const MAXB64 = 26666668
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
type Att = { filename: string; content_type: string; content_b64: string; size: number; thumb?: string }
let sendable: { domains: string[]; senders: { id: string; from_email: string; from_name: string; provider: string }[] } | null = null
let sigs: Record<string, string> | null = null

function LineIn({ label, children, end }: { label: string; children: any; end?: any }) {
  return (
    <div className="flex min-h-[52px] items-center gap-3 border-b border-[var(--line)] px-4"><span className="w-12 shrink-0 text-[14px] text-[var(--muted)]">{label}</span><div className="min-w-0 flex-1">{children}</div>{end}</div>
  )
}

export function Composer({ draft, close }: { draft: Draft; close: () => void }) {
  const S = useStore()
  const draftId = useRef(draft.id || newDraftId())
  const [from, setFrom] = useState(draft.from || S.cur)
  const [to, setTo] = useState(draft.to ?? '')
  const [cc, setCc] = useState(draft.cc ?? '')
  const [bcc, setBcc] = useState(draft.bcc ?? '')
  const [showCc, setShowCc] = useState(!!(draft.cc || draft.bcc))
  const [subject, setSubject] = useState(draft.subject ?? '')
  const [body, setBody] = useState(draft.body ?? '')
  const [atts, setAtts] = useState<Att[]>([])
  const [info, setInfo] = useState(sendable)
  const [identity, setIdentity] = useState('')
  const [errs, setErrs] = useState<{ from?: string; to?: string; gen?: string }>({})
  const [note, setNote] = useState(draft.id ? t('draftRestored') : '')
  const gone = useRef(false) // minimized away while the send goes on
  const sentOk = useRef(false)
  const [tpl, setTpl] = useState(false)
  const [templates, setTemplates] = useState<any[]>([])
  const [tplName, setTplName] = useState('')
  const [discard, setDiscard] = useState(false)
  const [fromOpen, setFromOpen] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  // the body grows with what you write, so the whole screen is ONE scroll (a fixed-height textarea with its own
  // scroll trapped the finger: you could not scroll the page while touching the letter)
  const area = useRef<HTMLTextAreaElement>(null)
  const grow = () => { const el = area.current; if (!el) return; const sc = el.closest('.scroll') as HTMLElement | null, top = sc?.scrollTop ?? 0; const min = Math.round(innerHeight * 0.5); el.style.height = 'auto'; el.style.height = Math.max(min, el.scrollHeight + 2) + 'px'; if (sc && sc.scrollTop !== top) sc.scrollTop = top }
  const sigDone = useRef(false)

  useEffect(() => {
    if (!sendable) api.get('/api/emails/sendable-domains').then((r) => { sendable = { domains: r.domains ?? [], senders: r.senders ?? [] }; setInfo(sendable) }).catch(() => setInfo({ domains: [], senders: [] }))
    const sigLoad = sigs ? Promise.resolve(sigs) : api.get('/api/emails/signatures').then((r) => (sigs = r.signatures ?? {})).catch(() => ({}))
    sigLoad.then((s: any) => { if (!sigDone.current && !draft.reply && !body && s[from]) { setBody('\n\n' + s[from]); sigDone.current = true } })
    api.get('/api/emails/templates').then((r) => setTemplates(r.templates ?? [])).catch(() => {})
  }, [])
  useEffect(() => {
    const tm = setTimeout(() => { if (sentOk.current) return; if (hasContent()) { saveDraft({ id: draftId.current, from, to, subject, body, cc, bcc, at: Date.now() }); setNote(t('draftSaved')) } }, 500)
    return () => clearTimeout(tm)
  }, [from, to, subject, body, cc, bcc])

  const hasContent = () => !!(to.trim() || subject.trim() || (body.trim() && body.trim() !== (sigs?.[from] || '').trim()))
  const leave = () => { if (!sentOk.current && hasContent()) { saveDraft({ id: draftId.current, from, to, subject, body, cc, bcc, at: Date.now() }); toast(T('در پیش‌نویس‌ها ماند', 'Kept in drafts', '已存入草稿')) } close() }
  const saveNow = () => { if (!hasContent()) { toast(T('چیزی برای ذخیره نیست', 'Nothing to save yet', '还没有可保存的内容')); return } saveDraft({ id: draftId.current, from, to, subject, body, cc, bcc, at: Date.now() }); native.haptic('ok'); toast(T('پیش‌نویس روی همین گوشی ذخیره شد', 'Draft saved on this phone', '草稿已保存在本机')); close() }
  // the upload card's minimize: the composer steps aside, the send keeps going
  useEffect(() => { const m = () => { if (getSend() && !gone.current) { gone.current = true; close() } }; window.addEventListener('cmail:send-min', m); return () => window.removeEventListener('cmail:send-min', m) }, [])
  // leaving by any road (back gesture, drawer, a notification) keeps what was written
  const latest = useRef({ from, to, subject, body, cc, bcc }); latest.current = { from, to, subject, body, cc, bcc }
  useEffect(() => () => { const v = latest.current; if (!sentOk.current && (v.to.trim() || v.subject.trim() || (v.body.trim() && v.body.trim() !== (sigs?.[v.from] || '').trim()))) saveDraft({ id: draftId.current, ...v, at: Date.now() }) }, [])
  useLayoutEffect(grow, [body])
  useEffect(() => { addEventListener('resize', grow); return () => removeEventListener('resize', grow) }, [])
  const domainOf = (addr?: string) => (addr || '').split('@')[1]?.toLowerCase() || ''
  const addr = S.addresses.find((a) => a.id === from)
  const canSend = (a?: { address: string }) => !info?.domains.length || info.domains.includes(domainOf(a?.address))
  const anySendable = S.addresses.some((a) => canSend(a))
  useEffect(() => { if (info && !canSend(addr)) { const f = S.addresses.find((a) => canSend(a)); if (f && !draft.from) setFrom(f.id) } }, [info])
  const senders = (info?.senders ?? []).filter((s) => domainOf(s.from_email) === domainOf(addr?.address))
  const used = atts.reduce((n, a) => n + a.content_b64.length, 0)

  const pick = (list: FileList | null) => {
    if (!list) return
    Array.from(list).forEach((f) => {
      if (atts.length >= 20) { toast(t('attachCountMax', { n: 20 })); return }
      const r = new FileReader()
      r.onload = () => {
        const b64 = String(r.result).split(',')[1] || ''
        setAtts((x) => {
          if (x.length >= 20) { toast(t('attachCountMax', { n: 20 })); return x }
          if (b64.length > MAXB64) { toast(t('attachTooBig', { n: f.name })); return x }
          if (x.reduce((n, a) => n + a.content_b64.length, 0) + b64.length > MAXB64) { toast(t('attachTotalMax')); return x }
          return [...x, { filename: f.name, content_type: f.type || 'application/octet-stream', content_b64: b64, size: f.size, thumb: f.type.startsWith('image/') ? String(r.result) : undefined }]
        })
      }
      r.readAsDataURL(f)
    })
  }

  const send = async () => {
    const e: typeof errs = {}
    if (!canSend(addr)) e.from = t('domainNotSending')
    if (!EMAIL.test(to.trim())) e.to = t('invalidRecipient')
    const list = (s: string) => s.split(/[,;]/).map((x) => x.trim()).filter(Boolean)
    if (showCc && (list(cc).length + list(bcc).length > 10 || [...list(cc), ...list(bcc)].some((x) => !EMAIL.test(x)))) e.to = t('invalidCcBcc')
    if (!body.trim()) e.gen = t('emptyBodyWarn')
    setErrs(e)
    if (Object.keys(e).length) { native.haptic('heavy'); throw new Error('invalid') }
    const payload = {
        from_address_id: from, to: to.trim(), subject, text: body,
        ...(identity ? { identity_id: identity } : {}),
        ...(showCc && cc.trim() ? { cc: cc.trim() } : {}), ...(showCc && bcc.trim() ? { bcc: bcc.trim() } : {}),
        attachments: atts.map(({ filename, content_type, content_b64 }) => ({ filename, content_type, content_b64 })),
      }
    const base = { files: atts.length, subject, draftId: draftId.current }
    setSend({ ...base, stage: 'prep', sent: 0, total: 0 })
    await new Promise((r) => setTimeout(r, 160))
    try {
      const t0 = performance.now()
      await api.upload('/api/emails/send', payload, (sent, total) => {
        setSend((p) => p && p.stage !== 'done' ? { ...p, stage: sent >= total ? 'deliver' : 'up', sent, total, rate: sent / Math.max(0.2, (performance.now() - t0) / 1000) } : p)
      })
      sentOk.current = true; deleteDraft(draftId.current)
      setSend((p) => ({ ...(p || base), stage: 'done', sent: 1, total: 1 }))
      native.haptic('ok')
      await new Promise((r) => setTimeout(r, 900))
    } catch (x: any) {
      saveDraft({ id: draftId.current, from, to, subject, body, cc, bcc, at: Date.now() })
      setSend((p) => ({ ...(p || base), stage: 'fail', sent: 0, total: 0, err: err(x) }))
      if (x?.code === 'domain_not_sending') setErrs({ from: err(x) }); else setErrs({ gen: err(x) })
      native.haptic('heavy'); throw x
    }
  }

  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { gsap.fromTo(root.current, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out', clearProps: 'transform' }) }, [])
  const [busy, setBusy] = useState(false)
  const quickSend = async () => { if (busy) return; setBusy(true); try { await send(); if (!gone.current) toast(atts.length ? t('attachSent', { n: num(atts.length) }) : t('saved')); S.bump(); if (!gone.current) close() } catch { /* shown inline */ } setBusy(false) }
  const inCls = 'w-full bg-transparent py-3 text-[15.5px] text-[var(--on)] outline-none placeholder:text-[var(--muted)]'
  return (
    <div ref={root} className="g-page fixed inset-0 z-40 flex flex-col">
      <div className="safe-top g-appbar flex shrink-0 items-center gap-0.5 px-1.5 pb-1">
        <button className="g-icon" title={t('cancel')} onClick={leave}><Icon i={Cancel01Icon} className="size-[22px]" /></button>
        <h2 className="flex-1 px-1 text-[18px] font-medium">{t('composeTitle')}</h2>
        <span className="px-1 text-[11px] text-[var(--muted)]">{note}</span>
        <button className="g-icon" title={T('ذخیره در پیش‌نویس', 'Save draft', '存草稿')} onClick={saveNow}><Icon i={FloppyDiskIcon} className="size-[21px]" /></button>
        <button className="g-icon" title={t('attachAdd')} onClick={() => file.current?.click()}><Icon i={Attachment01Icon} className="size-[21px]" /></button>
        <button className="g-icon text-[var(--accent)]" title={t('send')} onClick={quickSend}>{busy ? <Spinner className="size-5" /> : <Icon i={MailSend01Icon} className="size-[22px]" />}</button>
        <button className="g-icon" title="⋮" onClick={() => setTpl(true)}><Icon i={Note01Icon} className="size-[21px]" /></button>
      </div>
      <div className="scroll flex-1 overflow-y-auto" style={{ paddingBottom: 'calc(var(--kb, 0px) + 120px)' }}>
        {!anySendable && info && (
          <div className="mx-4 my-2 flex items-start gap-2 rounded-[14px] bg-amber-400/15 p-3 text-xs leading-6"><Icon i={LockIcon} className="mt-1 size-4 shrink-0 text-amber-400" /><span>{t('noSendableAddr')} <span dir="ltr">{info.domains.join(', ') || '—'}</span></span></div>
        )}
        <LineIn label={t('from')}>
          <button className="flex w-full items-center gap-2 py-3 text-start" onClick={() => setFromOpen(true)}>
            <span className="min-w-0 flex-1 truncate text-[15.5px]" dir="ltr">{addr?.address || '—'}</span><Icon i={ArrowDown01Icon} className="size-4 opacity-60" />
          </button>
        </LineIn>
        {errs.from && <p className="px-4 pt-1 text-xs text-[var(--danger)]">{errs.from}</p>}
        {canSend(addr) && senders.length > 1 && (
          <div className="scroll flex gap-2 overflow-x-auto border-b border-[var(--line)] px-4 py-2"><span className="self-center text-xs text-[var(--muted)]">{t('composeVia')}</span>
            {senders.map((x) => <Chip key={x.id} on={identity === x.id || (!identity && x === senders[0])} onClick={() => setIdentity(x.id)}>{x.provider === 'resend' ? 'Resend' : 'Brevo'} · <span dir="ltr">{x.from_email}</span></Chip>)}
          </div>
        )}
        <LineIn label={t('to_')} end={<button className="g-icon !size-9" onClick={() => setShowCc(!showCc)}><Icon i={showCc ? ArrowUp01Icon : ArrowDown01Icon} className="size-4" /></button>}>
          <input dir="ltr" inputMode="email" autoCapitalize="off" value={to} onChange={(e) => setTo(e.target.value)} className={inCls} placeholder="name@example.com" />
        </LineIn>
        {errs.to && <p className="px-4 pt-1 text-xs text-[var(--danger)]">{errs.to}</p>}
        {showCc && <>
          <LineIn label={t('cc')}><input dir="ltr" inputMode="email" value={cc} onChange={(e) => setCc(e.target.value)} className={inCls} placeholder="a@x.com, b@y.com" /></LineIn>
          <LineIn label={t('bcc')}><input dir="ltr" inputMode="email" value={bcc} onChange={(e) => setBcc(e.target.value)} className={inCls} placeholder="c@z.com" /></LineIn>
        </>}
        <div className="border-b border-[var(--line)] px-4"><input dir="auto" value={subject} onChange={(e) => setSubject(e.target.value)} className={inCls} placeholder={t('subject')} /></div>
        {atts.length > 0 && (
          <div className="flex flex-col gap-2 border-b border-[var(--line)] px-4 py-3">
            {atts.map((a, k) => (
              <div key={k} className="g-attcard flex items-center gap-3 rounded-[12px] p-2">
                {a.thumb ? <img src={a.thumb} className="size-10 rounded-lg object-cover" alt="" /> : <span className="flex size-10 items-center justify-center rounded-lg bg-[var(--surface-2)]"><Icon i={File01Icon} className="size-5" /></span>}
                <span className="min-w-0 flex-1 truncate text-[14px]" dir="auto">{a.filename}</span><span className="text-[12px] text-[var(--muted)]">{fmtBytes(a.size)}</span>
                <button className="g-icon !size-9" title={t('attachRemove')} onClick={() => setAtts((x) => x.filter((_, i) => i !== k))}><Icon i={Cancel01Icon} className="size-4" /></button>
              </div>
            ))}
            <div className="h-1 overflow-hidden rounded-full bg-[var(--surface-2)]" dir="ltr"><div className={`h-full rounded-full ${used >= MAXB64 ? 'bg-[var(--danger)]' : 'bg-[var(--accent)]'}`} style={{ width: Math.min(100, (used / MAXB64) * 100) + '%' }} /></div>
            <p className="text-[11px] text-[var(--muted)]">{num((used * 0.75 / 1048576).toFixed(1))} / 20.0 MB</p>
          </div>
        )}
        <textarea ref={area} dir="auto" value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('body')} rows={14}
          className="autogrow block min-h-[50vh] w-full bg-transparent px-4 py-3 text-[15.5px] leading-7 text-[var(--on)] outline-none placeholder:text-[var(--muted)]" />
        {errs.gen && <p className="px-4 text-sm leading-6 text-[var(--danger)]">{errs.gen}</p>}
        <div className="flex items-center gap-1 px-3">
          <button className="g-icon" title={t('signature')} onClick={() => { const sg = sigs?.[from]; if (sg) { setBody((b) => b + '\n\n' + sg); toast(t('signatureInserted')) } else toast(t('signatureNone')) }}><Icon i={PencilEdit02Icon} className="size-5" /></button>
          <button className="g-icon" title={t('discardDraft')} onClick={() => setDiscard(true)}><Icon i={Delete02Icon} className="size-5" /></button>
          <input ref={file} type="file" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = '' }} />
        </div>
        <div className="mt-5 flex justify-center px-4">
          <button className="send-btn flex h-14 w-full max-w-sm items-center justify-center gap-2.5 rounded-full text-[16px] font-bold" onClick={quickSend} disabled={busy}>
            <Icon i={MailSend01Icon} className="size-5" />{t('send')}{atts.length > 0 && <span className="rounded-full bg-white/20 px-2 text-[12px]">{num(atts.length)} 📎</span>}
          </button>
        </div>
      </div>

      <Sheet open={fromOpen} onClose={() => setFromOpen(false)} title={t('from')}>
        {S.addresses.map((a) => {
          const ok = canSend(a)
          return (
            <button key={a.id} disabled={!ok && anySendable} onClick={() => { setFrom(a.id); setFromOpen(false); setErrs({}) }} className={`field-glass flex items-center gap-3 rounded-[18px] px-3 py-2.5 text-start disabled:opacity-40 ${a.id === from ? 'ring-2 ring-[#2f6bff]' : ''}`}>
              <Avatar name={a.label || a.address} size={32} /><span className="min-w-0 flex-1"><span className="block truncate font-bold" dir="ltr">{a.address}</span>{!ok && <span className="text-[11px] text-amber-300">{t('domainNotSendingShort')}</span>}</span>
            </button>
          )
        })}
      </Sheet>
      <Sheet open={tpl} onClose={() => setTpl(false)} title={t('tplTitle')}>
        {!templates.length ? <p className="text-sm leading-7 opacity-70">{t('tplNone')}</p> : templates.map((x) => (
          <div key={x.id} className="field-glass flex items-center gap-2 rounded-[16px] px-3 py-2">
            <button className="min-w-0 flex-1 truncate text-start font-bold" onClick={() => { if (x.subject) setSubject(x.subject); setBody(x.body); setTpl(false) }}>{x.name}</button>
            <button className="p-1.5 text-[#ff6961]" onClick={() => api.del('/api/emails/templates/' + x.id).then((r) => setTemplates(r.templates ?? [])).catch((e) => toast(err(e)))}><Icon i={Delete02Icon} className="size-4" /></button>
          </div>
        ))}
        <Field label={t('tplName')} value={tplName} onChange={setTplName} />
        <Btn kind="primary" disabled={!body.trim()} onClick={() => api.put('/api/emails/templates', { name: tplName.trim() || `${t('tplTitle')} ${templates.length + 1}`, subject, body }).then((r) => { setTemplates(r.templates ?? []); setTplName(''); toast(t('tplSaved')) }).catch((e) => toast(err(e)))}>{t('tplSave')}</Btn>
      </Sheet>
      <Confirm open={discard} title={t('discardDraft')} yes={t('yes')} onNo={() => setDiscard(false)} onYes={() => { setDiscard(false); setTo(''); setSubject(''); setBody(''); setAtts([]); setCc(''); setBcc(''); deleteDraft(draftId.current); draftId.current = newDraftId(); setNote(t('draftDiscarded')) }} />
    </div>
  )
}


