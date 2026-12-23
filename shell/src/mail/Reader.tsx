import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft01Icon, ArrowUp01Icon, ArrowDown01Icon, StarIcon, Delete02Icon, MailReply01Icon, PrinterIcon, Mail01Icon, Copy01Icon,
  Attachment01Icon, Download04Icon, PlayIcon, Video01Icon, File01Icon, StickyNote01Icon, InformationCircleIcon, LockIcon,
  FolderExportIcon, Forward01Icon, ViewIcon, MoreVerticalIcon, ArchiveIcon, CheckmarkBadge01Icon, Alert02Icon, ArrowRight01Icon,
} from '@hugeicons/core-free-icons'
import { gsap } from 'gsap'
import { api, type Attachment, type Email } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { native } from '../native'
import { useStore, useDebounced } from '../store'
import { prefs } from '../prefs'
import { Avatar, SenderAvatar, Btn, Confirm, Icon, Sheet, Tag, copyText, num, size as fmtBytes, toast, lang, T } from '../ui'
import { FOLDER_COLORS, MenuItem, when, patchMailRow } from './MailPage'
import { letterDoc, printLetter } from './print'
import { Lightbox, VideoViewer, player } from './Player'

const NOTE = ['amber', 'mint', 'sky', 'rose', 'violet']
const IMG = /^image\/(png|jpe?g|gif|webp|bmp|avif)$/i

export function Reader({ id, ids, close, open }: { id: string; ids: string[]; close: () => void; open: (id: string) => void }) {
  const S = useStore()
  const folders = S.folders
  const [e, setE] = useState<Email | null>(null)
  const [atts, setAtts] = useState<Attachment[]>([])
  const [headers, setHeaders] = useState<{ k: string; v: string }[]>([])
  const [noteBody, setNoteBody] = useState('')
  const [noteColor, setNoteColor] = useState('amber')
  const [noteOpen, setNoteOpen] = useState(false)
  const [mode, setMode] = useState<'html' | 'text'>('html')
  const [more, setMore] = useState(false)
  const [meta, setMeta] = useState(() => prefs().readerDetails)
  const [details, setDetails] = useState(false)
  const [loadErr, setLoadErr] = useState('')
  const [height, setHeight] = useState(220)
  const [ask, setAsk] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [video, setVideo] = useState<Attachment | null>(null)
  const [textView, setTextView] = useState<{ name: string; body: string } | null>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setE(null); setLoadErr(''); scroller.current?.scrollTo(0, 0)
    api.get('/api/emails/' + id).then((r) => {
      setE(r.email); setAtts(r.attachments ?? []); patchMailRow(id, { is_read: 1 }); setHeaders(r.headers ?? [])
      setNoteBody(r.note?.body ?? ''); setNoteColor(r.note?.color ?? 'amber'); setNoteOpen(!!r.note?.body)
      setMode(r.email.html_body ? 'html' : 'text')
      if (r.email.address_id !== S.cur) S.setCur(r.email.address_id)
      S.reloadAddresses()
    }).catch((x) => setLoadErr(err(x)))
  }, [id])

  const doc = useMemo(() => (e ? letterDoc(e, atts, mode) : ''), [e, atts, mode])
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { gsap.fromTo(root.current, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out', clearProps: 'transform' }) }, [])
  // Gmail's "fit to screen": a newsletter built for 600 px is scaled down to the phone, never cut or scrolled sideways
  const fit = () => {
    try {
      const f = frame.current!, d = f.contentDocument!, b = d.body
      b.style.zoom = ''
      const w = f.clientWidth, sw = Math.max(d.documentElement.scrollWidth, b.scrollWidth)
      const P = prefs(), scale = P.readerSize / 100
      const z = sw > w + 4 ? (P.readerFit ? Math.max(0.35, w / sw) : 1) : scale
      if (z !== 1) b.style.zoom = String(z)
      if (!P.readerFit) d.documentElement.style.overflowX = 'auto' 
      // measure every way the engine reports it and take the tallest, so the end of a letter is never cut
      const r = b.getBoundingClientRect()
      const hgt = Math.max(d.documentElement.scrollHeight, d.documentElement.offsetHeight, Math.ceil(r.bottom), Math.ceil(b.scrollHeight * z))
      setHeight((h) => (Math.abs(h - hgt) > 2 ? Math.max(120, hgt + 8) : h))
    } catch { /* */ }
  }
  const onLoad = () => {
    fit(); setTimeout(fit, 350); setTimeout(fit, 1400); setTimeout(fit, 4000)
    try {
      const d = frame.current!.contentDocument!
      // late images, web fonts and tables keep resizing the letter: follow every change
      try { new (frame.current!.contentWindow as any).ResizeObserver(() => fit()).observe(d.body) } catch { /* */ }
      try { (d as any).fonts?.ready?.then(fit) } catch { /* */ }
      d.querySelectorAll('img').forEach((img) => img.addEventListener('load', fit))
      d.addEventListener('click', (ev) => {
        const a = (ev.target as Element).closest?.('a') as HTMLAnchorElement | null
        if (!a?.href || a.getAttribute('href')?.startsWith('#')) return
        ev.preventDefault()
        if (a.href.startsWith('mailto:')) S.compose({ to: decodeURIComponent(a.href.slice(7).split('?')[0]) }); else native.external(a.href)
      })
    } catch { /* */ }
  }

  const saveNote = useDebounced((body: string, color: string) => {
    api.put(`/api/emails/${id}/note`, { body, color }).catch((x) => toast(err(x)))
  }, 600)

  const i = ids.indexOf(id)
  const older = i >= 0 ? ids[i + 1] : undefined
  const newer = i > 0 ? ids[i - 1] : undefined
  const out = e?.direction === 'out'

  const reply = () => {
    if (!e) return
    if (!S.sendReady) { toast(t('sendLockedToast')); return }
    S.compose({ from: e.address_id, to: out ? (e.to_addr || e.from_addr) : e.from_addr, subject: /^re:/i.test(e.subject || '') ? e.subject! : `Re: ${e.subject || ''}`, body: `\n\n${t('quoteHead')} ${e.from_addr} (${new Date(e.received_at).toLocaleString(lang() === 'fa' ? 'fa-IR' : 'en-GB')}):\n` + (e.text_body || '').split('\n').map((l) => '> ' + l).join('\n'), reply: true })
  }
  const forward = () => {
    if (!e) return
    if (!S.sendReady) { toast(t('sendLockedToast')); return }
    S.compose({ from: e.address_id, subject: `Fwd: ${e.subject || ''}`, body: `\n\n---------- Forwarded ----------\n${t('detailsFrom')}: ${e.from_name || ''} <${e.from_addr}>\n${t('detailsTo')}: ${e.to_addr}\n${t('subject')}: ${e.subject || ''}\n\n` + (e.text_body || e.preview || ''), reply: true })
  }
  // the mail stays on screen (busy) until the panel confirms the delete; only then it closes and says so
  const [busy, setBusy] = useState(false)
  const del = async () => {
    if (!e || busy) return
    setBusy(true)
    try {
      await api.del('/api/emails/' + e.id)
      navigator.vibrate?.([10, 40, 10])
      window.dispatchEvent(new CustomEvent('cmail:row', { detail: { id: e.id, patch: { __gone: true } } }))
      toast(t('deletedN')); S.reloadAddresses(); S.bump(); close()
    } catch (x) { toast(err(x)) } finally { setBusy(false) }
  }
  const audios = atts.filter((a) => a.available !== 0 && /^audio\//i.test(a.content_type))
  const images = atts.filter((a) => a.available !== 0 && IMG.test(a.content_type))
  const url = (a: Attachment, disp = 'inline') => `/api/emails/attachment/${a.id}?disp=${disp}`
  const openAtt = async (a: Attachment) => {
    native.haptic('tick')
    if (IMG.test(a.content_type)) setLightbox(images.indexOf(a))
    else if (/^audio\//i.test(a.content_type)) player.play(audios.map((x) => ({ id: x.id, name: x.filename, url: url(x), from: e?.from_name || e?.from_addr })), audios.indexOf(a))
    else if (/^video\//i.test(a.content_type)) setVideo(a)
    else if (/^text\/plain/i.test(a.content_type)) { try { const r = await fetch(url(a)); setTextView({ name: a.filename, body: await r.text() }) } catch { toast(t('error')) } }
    else native.download(location.origin + url(a, 'attach'), a.filename)
  }
  const auth = headers.filter((h) => /^(authentication-results|arc-authentication-results|received-spf)$/i.test(h.k)).flatMap((h) => [...h.v.matchAll(/\b(spf|dkim|dmarc)=(\w+)/gi)].map((m) => [m[1].toUpperCase(), m[2].toLowerCase()]))

  const folder = folders.find((f) => f.id === e?.folder_id)
  const [titleOn, setTitleOn] = useState(false)
  const titleRef = useRef(false)
  useEffect(() => { if (!e || !scroller.current) return; gsap.fromTo(scroller.current.querySelectorAll('[data-rd]'), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.38, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' }) }, [e?.id])
  const loc = lang() === 'fa' ? 'fa-IR' : lang() === 'zh' ? 'zh-CN' : 'en-GB'
  return (
    <div ref={root} className="g-page fixed inset-0 z-30 flex flex-col">
      {busy && <div className="wait-bar" aria-hidden />}
      <div className="safe-top g-appbar flex shrink-0 items-center gap-0.5 px-1.5 pb-1">
        <button className="g-icon" title={t('backToInbox')} onClick={close}><Icon i={ArrowLeft01Icon} className={`size-[22px] ${lang() === 'fa' ? 'rotate-180' : ''}`} /></button>
        <div className="min-w-0 flex-1 px-1"><div className={`rd-bar-title truncate text-[16px] font-medium ${titleOn ? 'is-on' : ''}`} dir="auto">{e?.subject || ''}</div></div>
        {e && S.can('archive') && <button className="g-icon" title={t('archiveFolder')} onClick={() => setMoveOpen(true)}><Icon i={ArchiveIcon} className="size-[21px]" /></button>}
        {e && S.can('delete') && <button className="g-icon" title={t('delete')} onClick={() => setAsk(true)}><Icon i={Delete02Icon} className="size-[21px]" /></button>}
        {e && <button className="g-icon" title={t('markUnread')} onClick={() => { native.haptic('tick'); setBusy(true); api.patch('/api/emails/' + e.id, { is_read: false }).then(() => { patchMailRow(e.id, { is_read: 0 }); toast(t('markUnread')); close(); S.bump(); S.reloadAddresses() }).catch((x) => toast(err(x))).finally(() => setBusy(false)) }}><Icon i={Mail01Icon} className="size-[21px]" /></button>}
        <button className="g-icon" title="⋮" onClick={() => setMore(true)}><Icon i={MoreVerticalIcon} className="size-[21px]" /></button>
      </div>
      <div ref={scroller} onScroll={(ev) => { const on = (ev.currentTarget as HTMLDivElement).scrollTop > 70; if (on !== titleRef.current) { titleRef.current = on; setTitleOn(on) } }} className="scroll flex-1 overflow-y-auto pb-28" style={{ overflowAnchor: 'none' }}>
        {loadErr && <div className="py-20 text-center"><p className="font-bold">{t('error')}</p><p className="text-sm text-[var(--muted)]">{loadErr}</p></div>}
        {!e && !loadErr && <div className="flex flex-col gap-3 px-5 pt-3"><div className="skeleton h-7 w-3/4 rounded-lg" /><div className="flex gap-3"><div className="skeleton size-10 rounded-full" /><div className="skeleton h-10 flex-1 rounded-lg" /></div><div className="skeleton h-72 rounded-xl" /></div>}
        {e && (
          <>
            <div data-rd className="flex items-start gap-2 px-5 pt-2">
              <h1 className="min-w-0 flex-1 text-[23px] leading-[1.45] font-semibold text-[var(--on)]" dir="auto">{e.subject || '(no subject)'}</h1>
              {S.can('star') && <button className="g-icon -mt-1" onClick={() => { const on = !e.starred; native.haptic('tick'); setBusy(true); api.patch('/api/emails/' + e.id, { starred: on }).then(() => { setE({ ...e, starred: on ? 1 : 0 }); S.bump() }).catch((x) => toast(err(x))).finally(() => setBusy(false)) }}>
                <Icon i={StarIcon} className={`size-[22px] transition-transform ${e.starred ? 'scale-110 fill-[#f5b400] text-[#f5b400]' : 'text-[var(--muted)]'}`} /></button>}
            </div>
            <div data-rd className="flex flex-wrap gap-1.5 px-5 pt-2 pb-3">
              {folder && <span className="g-label" style={{ ['--c' as any]: FOLDER_COLORS[folder.color || 'amber'] }}>{folder.name}</span>}
              {e.direction === 'out' && <span className="g-label" style={{ ['--c' as any]: '#8fb8d8' }}>{t('railSent')}</span>}
              <span className="g-label" style={{ ['--c' as any]: '#2fbf71' }} dir="ltr">{e.address || e.to_addr}</span>
              {atts.length > 0 && <span className="g-label" style={{ ['--c' as any]: '#a78bfa' }}><Icon i={Attachment01Icon} className="size-3" />{num(atts.length)}</span>}
            </div>
            <div data-rd className="rd-sender g-card mx-4 rounded-[20px] p-3">
              <div className="flex items-center gap-3">
                <span className="rd-av rounded-full p-[2px]"><SenderAvatar addr={e.from_addr} name={e.from_name || e.from_addr} size={52} /></span>
                <button className="min-w-0 flex-1 text-start" onClick={() => setMeta(!meta)}>
                  <b className="block truncate text-[15.5px] text-[var(--on)]" dir="auto">{e.from_name || e.from_addr}</b>
                  <div className="truncate text-[12.5px] text-[var(--muted)]" dir="ltr">{e.from_addr}</div>
                  <div className="flex items-center gap-1 text-[11.5px] text-[var(--muted)]">{when(e.received_at)} · {new Date(e.received_at).toLocaleString(loc, { dateStyle: 'medium', timeStyle: 'short' })}<Icon i={ArrowDown01Icon} className={`size-3.5 shrink-0 transition-transform ${meta ? 'rotate-180' : ''}`} /></div>
                </button>
              </div>
              {auth.length > 0 && <div className="flex flex-wrap gap-1.5 pt-2.5">{auth.slice(0, 3).map(([k, v], n) => <span key={n} className={`rd-auth ${v === 'pass' ? 'is-ok' : 'is-warn'}`}><Icon i={v === 'pass' ? CheckmarkBadge01Icon : Alert02Icon} className="size-3.5" />{k}</span>)}</div>}
              {meta && (
                <div className="mt-3 flex flex-col gap-1.5 border-t border-[var(--line)] pt-3 text-[12.5px]">
                  <MetaRow k={t('detailsFrom')} v={e.from_name ? `${e.from_name} <${e.from_addr}>` : e.from_addr} />
                  <MetaRow k={t('detailsTo')} v={e.to_addr} />
                  <MetaRow k={t('detailsDate')} v={new Date(e.received_at).toLocaleString(loc)} />
                  <MetaRow k={t('detailsSize')} v={fmtBytes(e.size || 0)} />
                </div>
              )}
            </div>
            <div data-rd className="scroll flex gap-2 overflow-x-auto px-4 pt-3">
              {S.can('compose') && <button className="rd-act is-main" onClick={reply}>{!S.sendReady ? <Icon i={LockIcon} className="size-4" /> : <Icon i={MailReply01Icon} className="size-[18px]" />}{t('reply')}</button>}
              {S.can('compose') && <button className="rd-act" onClick={forward}><Icon i={Forward01Icon} className="size-[18px]" />{T('هدایت', 'Forward')}</button>}
              <button className="rd-act" onClick={() => printLetter(e.id)}><Icon i={PrinterIcon} className="size-[18px]" />PDF</button>
              <button className="rd-act" onClick={() => { setNoteOpen(true); setTimeout(() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }), 80) }}><Icon i={StickyNote01Icon} className="size-[18px]" />{t('noteTitle')}</button>
              <button className="rd-act" onClick={() => copyText(e.from_addr, t('copied'))}><Icon i={Copy01Icon} className="size-[18px]" />{T('کپی آدرس', 'Copy')}</button>
            </div>
            {e.html_body && (
              <div className="flex justify-end gap-1.5 px-4 pt-3">
                <button onClick={() => setMode(mode === 'html' ? 'text' : 'html')} className="g-chip !h-7 !px-3 text-[12px]">{mode === 'html' ? t('viewSource') : t('viewRendered')}</button>
              </div>
            )}
            <div data-rd className="rd-body mx-3 mt-3 overflow-hidden rounded-[20px] bg-white">
              <iframe ref={frame} title="mail" srcDoc={doc} onLoad={onLoad} sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" className="block w-full border-0" style={{ height }} />
            </div>

            {atts.length > 0 && (
              <div className="px-4 pt-4">
                <div className="mb-2 text-[13px] font-bold text-[var(--muted)]">{num(atts.length)} {t('attachTitle')}</div>
                {images.length > 0 && (
                  <div className="scroll -mx-4 mb-2 flex gap-2 overflow-x-auto px-4">
                    {images.map((a, k) => (
                      <button key={a.id} onClick={() => setLightbox(k)} className="g-attcard press relative h-32 w-40 shrink-0 overflow-hidden rounded-[14px]">
                        <img src={url(a)} alt="" loading="lazy" className="size-full object-cover" />
                        <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-2 py-1 text-start text-[11px] text-white" dir="auto">{a.filename}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  {atts.filter((a) => !images.includes(a)).map((a) => {
                    const dead = a.available === 0
                    const kind = /^audio\//i.test(a.content_type) ? 'audio' : /^video\//i.test(a.content_type) ? 'video' : /pdf/i.test(a.content_type) ? 'pdf' : 'file'
                    return (
                      <div key={a.id} className={`g-attcard flex items-center gap-3 rounded-[14px] p-2.5 ${dead ? 'opacity-50' : ''}`}>
                        <button disabled={dead} onClick={() => openAtt(a)} className={`flex size-11 shrink-0 items-center justify-center rounded-[12px] text-white ${kind === 'audio' ? 'bg-gradient-to-br from-[#7a3dff] to-[#18c8ff]' : kind === 'video' ? 'bg-gradient-to-br from-[#ff375f] to-[#ff9f0a]' : kind === 'pdf' ? 'bg-[#e53935]' : 'bg-[#5f6368]'}`}>
                          <Icon i={kind === 'audio' ? PlayIcon : kind === 'video' ? Video01Icon : File01Icon} className="size-5" />
                        </button>
                        <button disabled={dead} onClick={() => openAtt(a)} className="min-w-0 flex-1 text-start">
                          <div className="truncate text-[14px] font-medium" dir="auto">{a.filename}</div>
                          <div className="text-[12px] text-[var(--muted)]">{dead ? t('attRefused') : fmtBytes(a.size)}{kind === 'audio' && !dead ? ' · ' + t('playerTitle') : ''}</div>
                        </button>
                        {!dead && kind === 'pdf' && <button className="g-icon" title={t('attOpen')} onClick={() => native.external(location.origin + url(a))}><Icon i={ViewIcon} className="size-5" /></button>}
                        {!dead && <button className="g-icon" title={t('attDownload')} onClick={() => native.download(location.origin + url(a, 'attach'), a.filename)}><Icon i={Download04Icon} className="size-5" /></button>}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {(noteOpen || noteBody) && (
              <div className="px-4 pt-4">
                <div className="mb-2 flex items-center gap-2 text-[13px] font-bold text-[var(--muted)]"><Icon i={StickyNote01Icon} className="size-4" />{t('noteTitle')}</div>
                <textarea dir="auto" rows={3} readOnly={!S.can('notes')} value={noteBody} placeholder={S.can('notes') ? t('notePlaceholder') : t('noteLocked')}
                  onChange={(ev) => { setNoteBody(ev.target.value); saveNote(ev.target.value, noteColor) }}
                  className="w-full resize-none rounded-[14px] p-3 text-[15px] leading-7 text-neutral-900 outline-none" style={{ background: FOLDER_COLORS[noteColor] }} />
                {S.can('notes') && <div className="mt-2 flex gap-2">{NOTE.map((c) => <button key={c} onClick={() => { setNoteColor(c); saveNote(noteBody, c) }} className={`size-7 rounded-full ${noteColor === c ? 'ring-2 ring-[var(--on)] ring-offset-2 ring-offset-[var(--bg)]' : ''}`} style={{ background: FOLDER_COLORS[c] }} />)}</div>}
              </div>
            )}

            {S.can('compose') && (
              <div className="flex gap-3 px-4 pt-6">
                <button className="send-btn flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-[14.5px] font-bold" onClick={reply}>{!S.sendReady && <Icon i={LockIcon} className="size-4" />}<Icon i={MailReply01Icon} className="size-5" />{t('reply')}</button>
                <button className="g-outline flex-1" onClick={forward}><Icon i={Forward01Icon} className="size-5" />{T('هدایت', 'Forward')}</button>
              </div>
            )}
            <div className="flex justify-between gap-3 px-4 pt-5 pb-2">
              {newer ? <button className="rd-nav" onClick={() => open(newer)}><Icon i={ArrowLeft01Icon} className={`size-4 ${lang() === 'fa' ? 'rotate-180' : ''}`} />{t('newerEmail')}</button> : <span />}
              {older ? <button className="rd-nav" onClick={() => open(older)}>{t('olderEmail')}<Icon i={ArrowRight01Icon} className={`size-4 ${lang() === 'fa' ? 'rotate-180' : ''}`} /></button> : <span />}
            </div>
          </>
        )}
      </div>

      <Sheet open={more} onClose={() => setMore(false)}>
        {e && <div className="flex flex-col gap-0.5">
          {S.can('compose') && <MenuItem icon={Forward01Icon} label={T('هدایت', 'Forward')} onClick={() => { setMore(false); forward() }} />}
          <MenuItem icon={PrinterIcon} label={t('printBtn')} onClick={() => { setMore(false); printLetter(e.id) }} />
          <MenuItem icon={StickyNote01Icon} label={t('noteTitle')} onClick={() => { setMore(false); setNoteOpen(true); setTimeout(() => scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }), 80) }} />
          <MenuItem icon={Copy01Icon} label={t('copyAddress')} onClick={() => { setMore(false); copyText(e.from_addr, t('copied')) }} />
          {S.can('archive') && folders.length > 0 && <MenuItem icon={FolderExportIcon} label={t('moveTo')} onClick={() => { setMore(false); setMoveOpen(true) }} />}
          <MenuItem icon={InformationCircleIcon} label={t('detailsTitle')} onClick={() => { setMore(false); setDetails(true) }} />
          {S.can('delete') && <MenuItem icon={Delete02Icon} danger label={t('delete')} onClick={() => { setMore(false); setAsk(true) }} />}
        </div>}
      </Sheet>
      <Sheet open={details} onClose={() => setDetails(false)} title={t('detailsTitle')}>
        {headers.length > 0 && <Btn size="sm" onClick={() => copyText(headers.map((h) => `${h.k}: ${h.v}`).join('\n'), t('copied'))}>{t('detailsCopyAll')}</Btn>}
        <div className="flex flex-col gap-1.5">{headers.map((h, n) => <DRow key={n} k={h.k} v={h.v} />)}</div>
        {!headers.length && <p className="text-sm text-[var(--muted)]">{t('detailsEmpty')}</p>}
      </Sheet>
      <Confirm open={ask} title={t('confirm')} yes={t('yes')} onNo={() => setAsk(false)} onYes={() => { setAsk(false); del() }} />
      <Sheet open={moveOpen} onClose={() => setMoveOpen(false)} title={t('moveTo')}>
        <MenuItem icon={ArchiveIcon} label={t('archiveFolder')} onClick={async () => {
          setMoveOpen(false)
          try {
            let f = folders.find((x) => x.name === t('archiveFolder'))
            if (!f) { const r = await api.post('/api/mail-folders', { address_id: e!.address_id, name: t('archiveFolder') }); f = r.folder; S.reloadFolders() }
            setBusy(true); await api.patch('/api/emails/' + id, { folder_id: f!.id }); toast(t('archivedToast')); S.bump(); close()
          } catch (x) { toast(err(x)) } finally { setBusy(false) }
        }} />
        {folders.filter((f) => f.name !== t('archiveFolder')).map((f) => <MenuItem key={f.id} dot={FOLDER_COLORS[f.color || 'amber']} label={f.name} onClick={() => { setMoveOpen(false); api.patch('/api/emails/' + id, { folder_id: f.id }).then(() => { toast(t('saved')); S.bump(); S.reloadFolders() }).catch((x) => toast(err(x))) }} />)}
        {e?.folder_id && <MenuItem icon={Mail01Icon} label={t('folderRemove')} onClick={() => { setMoveOpen(false); api.patch('/api/emails/' + id, { folder_id: null }).then(() => { toast(t('saved')); S.bump() }).catch((x) => toast(err(x))) }} />}
      </Sheet>
      <Sheet open={!!textView} onClose={() => setTextView(null)} title={textView?.name}>
        <pre className="max-h-[60vh] overflow-auto rounded-[14px] bg-[var(--surface-2)] p-3 text-xs leading-6 whitespace-pre-wrap" dir="auto">{textView?.body}</pre>
        <Btn onClick={() => setTextView(null)}>{t('close')}</Btn>
      </Sheet>
      {lightbox != null && <Lightbox items={images.map((a) => ({ url: url(a), name: a.filename }))} start={lightbox} onClose={() => setLightbox(null)} />}
      {video && <VideoViewer src={url(video)} name={video.filename} onClose={() => setVideo(null)} />}
    </div>
  )
}

function MetaRow({ k, v }: { k: string; v: string }) {
  return <div className="flex gap-2"><span className="w-16 shrink-0 text-[var(--muted)]">{k}</span><button className="min-w-0 flex-1 text-start break-all" dir="auto" onClick={() => copyText(v, t('copied'))}>{v}</button></div>
}

function DRow({ k, v, nocopy }: { k: string; v: string; nocopy?: boolean }) {
  return (
    <button disabled={nocopy} onClick={() => copyText(v, t('copied'))} className="field-glass flex flex-col items-start gap-0.5 rounded-[14px] px-3 py-2 text-start">
      <span className="text-[10px] font-black uppercase opacity-55">{k}</span>
      <span className="w-full font-mono text-[11px] break-all" dir="ltr">{v}</span>
    </button>
  )
}
