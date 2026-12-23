import { useEffect, useState } from 'react'
import { Delete02Icon, Key01Icon, PlusSignIcon, Clock01Icon, InboxIcon, Copy01Icon, MailOpen01Icon, UserEdit01Icon } from '@hugeicons/core-free-icons'
import { native } from '../native'
import { avatarColor } from '../avatar'
import { api, type Totp } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { useStore, useDebounced } from '../store'
import { Avatar, Btn, Chip, Confirm, Field, Icon, Sheet, Tag, copyText, countdown, num, toast, Seg } from '../ui'
import { VaultEntrySheet } from '../pages/Vault'

/** The per-mailbox panel: label, notes, signature, linked 2FA codes, empty or delete. */
export function AccountPanel({ open, onClose, id }: { open: boolean; onClose: () => void; id?: string }) {
  const S = useStore()
  const a = id ? S.addresses.find((x) => x.id === id) : S.current
  const [label, setLabel] = useState('')
  const [notes, setNotes] = useState('')
  const [sig, setSig] = useState('')
  const [fwd, setFwd] = useState('')
  const [codes, setCodes] = useState<Totp[]>([])
  const [ask, setAsk] = useState<null | 'purge' | 'delete' | { entry: Totp }>(null)
  const [addCode, setAddCode] = useState(false)
  const owner = !S.isShare

  const loadCodes = () => a && api.get('/api/totp?address_id=' + encodeURIComponent(a.id)).then((r) => setCodes(r.entries ?? [])).catch(() => {})
  useEffect(() => {
    if (!open || !a) return
    setLabel(a.label ?? ''); setNotes(a.notes ?? ''); setFwd(a.forward_to ?? '')
    loadCodes()
    if (owner) api.get('/api/emails/signatures').then((r) => setSig(r.signatures?.[a.id] ?? '')).catch(() => {})
  }, [open, a?.id])

  const saveMeta = useDebounced((b: any) => { if (a) api.patch('/api/addresses/' + a.id, b).then(() => S.reloadAddresses()).catch((e) => toast(err(e))) }, 550)
  const saveSig = useDebounced((text: string) => { if (a) api.put('/api/emails/signatures', { address_id: a.id, text }).then(() => toast(t('saved'))).catch((e) => toast(err(e))) }, 700)
  if (!a) return null
  const temp = a.kind === 'temp'

  return (
    <Sheet open={open} onClose={onClose} title={t('acctProfile')}>
      <div className="flex items-center gap-3">
        <Avatar name={a.label || a.address} colorBy={a.address} size={48} />
        <div className="min-w-0 flex-1">
          <button className="block max-w-full truncate font-mono text-sm font-bold" dir="ltr" onClick={() => copyText(a.address, t('copied'))}>{a.address}</button>
          <div className="text-xs opacity-60">{temp ? t('temporary') : t('permanent')} · {num(a.total)} {t('acctMails')}</div>
          {temp && a.expires_at && <div className="mt-1 flex items-center gap-1 text-xs text-[var(--warn)]"><Icon i={Clock01Icon} className="size-3.5" />{countdown(a.expires_at - Date.now())}</div>}
        </div>
      </div>
      {owner && (
        <>
          <Field label={t('label')} value={label} onChange={(v) => { setLabel(v); saveMeta({ label: v.trim(), notes }) }} />
          <Field label={t('acctNotes')} value={notes} area rows={3} placeholder={t('acctNotesPh')} onChange={(v) => { setNotes(v); saveMeta({ label, notes: v }) }} />
          <Field label={t('signature')} value={sig} area rows={3} onChange={(v) => { setSig(v); saveSig(v) }} />
          <div className="flex items-end gap-2">
            <div className="flex-1"><Field label={t('forwarding')} value={fwd} dir="ltr" placeholder="backup@example.com" onChange={setFwd} /></div>
            <Btn onClick={() => api.patch('/api/addresses/' + a.id, { forward_to: fwd.trim() }).then(() => { toast(t('saved')); S.reloadAddresses() }).catch((e) => toast(err(e)))}>{t('save')}</Btn>
          </div>
          <p className="-mt-2 text-[11px] leading-5 opacity-55">{t('forwardingHint')}</p>
          {temp && <Btn onClick={() => api.patch('/api/addresses/' + a.id, { extend_hours: 24 }).then(() => { toast(t('saved')); S.reloadAddresses() }).catch((e) => toast(err(e)))}><Icon i={Clock01Icon} className="size-4" />{t('extend24')}</Btn>}
        </>
      )}
      <div className="flex items-center justify-between"><b className="flex items-center gap-2 text-sm"><Icon i={Key01Icon} className="size-4" />{t('acct2fa')}</b>
        <Btn size="sm" onClick={() => setAddCode(true)}><Icon i={PlusSignIcon} className="size-4" />{t('acct2faAdd')}</Btn></div>
      {!codes.length ? <p className="text-xs leading-6 opacity-60">{t('acct2faEmpty')}</p> : codes.map((c) => (
        <div key={c.id} className="card-glass flex items-center gap-3 rounded-[18px] p-3">
          <span className="flex size-9 items-center justify-center rounded-xl text-sm font-black text-white" style={{ background: '#7c8cff' }}>{(c.issuer || c.name || '?')[0]?.toUpperCase()}</span>
          <span className="min-w-0 flex-1 truncate text-sm font-bold">{c.name}</span>
          <button className="font-mono text-lg font-black tracking-widest" dir="ltr" onClick={() => c.code && copyText(c.code, t('codeCopied'))}>{c.code ?? '——————'}</button>
          <button className="p-1.5 text-[var(--danger)]" onClick={() => setAsk({ entry: c })}><Icon i={Delete02Icon} className="size-4" /></button>
        </div>
      ))}
      {owner ? (
        <div className="grid grid-cols-2 gap-2">
          <Btn onClick={() => setAsk('purge')}>{t('acctPurge')}</Btn>
          <Btn kind="danger" onClick={() => setAsk('delete')}>{t('acctDelete')}</Btn>
          <Btn onClick={onClose}>{t('cancel')}</Btn>
          <Btn kind="primary" onClick={() => { api.patch('/api/addresses/' + a.id, { label: label.trim(), notes }).then(() => { S.reloadAddresses(); toast(t('saved')); onClose() }).catch((e) => toast(err(e))) }}>{t('save')}</Btn>
        </div>
      ) : <Btn onClick={onClose}>{t('cancel')}</Btn>}
      <Confirm open={!!ask} title={ask === 'purge' ? t('acctPurgeConfirm') : ask === 'delete' ? t('acctDeleteConfirm') : t('deleteEntryConfirm')} yes={t('yes')} onNo={() => setAsk(null)}
        onYes={async () => {
          const x = ask; setAsk(null)
          try {
            if (x === 'purge') { await api.post(`/api/addresses/${a.id}/purge`); toast(t('acctPurged')); S.bump() }
            else if (x === 'delete') { await api.del('/api/addresses/' + a.id); toast(t('deletedN')); onClose(); await S.reloadAddresses() }
            else if (x) { await api.del('/api/totp/' + x.entry.id); loadCodes() }
          } catch (e) { toast(err(e)) }
        }} />
      <VaultEntrySheet open={addCode} onClose={() => { setAddCode(false); loadCodes() }} addressId={a.id} />
    </Sheet>
  )
}

/** Create a mailbox: temporary or permanent, on any usable domain. */
export function CreateAddress({ open, onClose }: { open: boolean; onClose: () => void }) {
  const S = useStore()
  const [domains, setDomains] = useState<any[]>([])
  const [kind, setKind] = useState<'temp' | 'permanent'>('temp')
  const [domain, setDomain] = useState('')
  const [local, setLocal] = useState('')
  const [ttl, setTtl] = useState(24)
  const [label, setLabel] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!open) return
    api.get('/api/addresses/domains').then((r) => {
      const ok = (r.domains ?? []).filter((d: any) => !d.status || d.status === 'verified' || d.status === 'unverified').filter((d: any) => d.active !== 0)
      setDomains(ok); if (!ok.length) toast(t('noUsableDomain')); else setDomain((d) => d || ok[0].name)
    }).catch(() => {})
  }, [open])
  const random = () => { const w = ['nova', 'luna', 'echo', 'pixel', 'river', 'cedar', 'atlas', 'orbit', 'ember', 'maple']; setLocal(w[Math.floor(Math.random() * w.length)] + '.' + Math.random().toString(36).slice(2, 8)) }
  const make = async () => {
    setBusy(true)
    try {
      const r = await api.post('/api/addresses', { local: local.trim() || '__random__', domain, kind, ttl_hours: kind === 'temp' ? ttl : undefined, label: label.trim() || undefined })
      await S.reloadAddresses(); S.setCur(r.address.id); toast(t('saved')); onClose(); setLocal(''); setLabel('')
    } catch (e) { toast(err(e)) }
    setBusy(false)
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('createAddress')}>
      <div><b className="mb-2 block text-xs opacity-70">{t('addrKind')}</b><Seg value={kind} onChange={setKind} options={[['temp', t('temporary')], ['permanent', t('permanent')]]} /></div>
      <div><b className="mb-2 block text-xs opacity-70">{t('domain')}</b><div className="scroll flex gap-2 overflow-x-auto">{domains.map((d) => <Chip key={d.id} on={domain === d.name} onClick={() => setDomain(d.name)}><span dir="ltr">{d.name}</span></Chip>)}</div></div>
      <div className="flex items-end gap-2" dir="ltr">
        <div className="flex-1"><Field label={t('localPart')} value={local} dir="ltr" placeholder="name" onChange={(v) => setLocal(v.toLowerCase().replace(/[^a-z0-9._+-]/g, ''))} /></div>
        <span className="pb-3 font-black opacity-60">@{domain}</span>
      </div>
      <Btn size="sm" onClick={random}>{t('random')}</Btn>
      {kind === 'temp' && <div><b className="mb-2 block text-xs opacity-70">{t('ttl')}</b><Seg value={ttl} onChange={setTtl} options={[[1, t('hour1')], [6, t('hours6')], [24, t('hours24')], [72, t('days3')], [168, t('days7')], [720, t('days30')]]} /></div>}
      <Field label={t('label')} value={label} onChange={setLabel} />
      <Btn kind="primary" size="lg" disabled={busy || !domain} onClick={make}>{busy ? '…' : t('createAddress')}</Btn>
      {kind === 'temp' && <Tag tone="warn">{t('temporary')}</Tag>}
    </Sheet>
  )
}

/** v1.6 — one mailbox's own menu, sliding up from the bottom: everything you can do with that address, one tap away. */
export function AddrMenu({ id, onClose, onProfile }: { id: string | null; onClose: () => void; onProfile: (id: string) => void }) {
  const S = useStore()
  const a = S.addresses.find((x) => x.id === id) ?? null
  const [ask, setAsk] = useState<null | 'purge' | 'delete'>(null)
  const [last, setLast] = useState(a)
  useEffect(() => { if (a) setLast(a) }, [a])
  const x = a ?? last
  const owner = !S.isShare
  const temp = x?.kind === 'temp'
  const run = (f: () => void) => () => { native.haptic('tick'); f() }
  const open = () => { if (!x) return; S.setCur(x.id); S.go('mail'); onClose() }
  const acts: [any, string, string, () => void, boolean?][] = x ? [
    [InboxIcon, t('openInbox'), '#2f6bff', open],
    [Copy01Icon, t('copy'), '#14b8a6', () => copyText(x.address, t('copied'))],
    [MailOpen01Icon, t('markAllRead'), '#22a862', () => { api.post('/api/emails/read-all', { address_id: x.id }).then((r) => { toast(`${t('markAllRead')} · ${num(r.updated ?? 0)}`); S.reloadAddresses(); S.bump() }).catch((e) => toast(err(e))) }],
    [Key01Icon, t('acct2fa'), '#8b5cf6', () => { onClose(); onProfile(x.id) }],
    ...(owner ? [[UserEdit01Icon, t('acctProfile'), '#f59e0b', () => { onClose(); onProfile(x.id) }] as any] : []),
    ...(owner && temp ? [[Clock01Icon, t('extend24'), '#ef6c00', () => api.patch('/api/addresses/' + x.id, { extend_hours: 24 }).then(() => { toast(t('saved')); S.reloadAddresses() }).catch((e) => toast(err(e)))] as any] : []),
    ...(owner ? [[Delete02Icon, t('acctPurge'), '#64748b', () => setAsk('purge')] as any, [Delete02Icon, t('acctDelete'), '#e53935', () => setAsk('delete'), true] as any] : []),
  ] : []
  return (
    <Sheet open={!!a} onClose={onClose}>
      {x && (
        <>
          <div className="addr-hero on-dark" style={{ ['--av' as any]: avatarColor(x.address) }}>
            <div className="relative z-[1] flex items-center gap-3">
              <span className="rounded-full ring-2 ring-white/40"><Avatar name={x.label || x.address} colorBy={x.address} size={50} /></span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[16px] font-black" dir="ltr">{x.address}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] opacity-90">
                  <span className="rounded-full bg-white/20 px-2 py-0.5">{temp ? t('temporary') : t('permanent')}</span>
                  {x.label && <span className="rounded-full bg-white/20 px-2 py-0.5">{x.label}</span>}
                  {x.id === S.cur && <span className="rounded-full bg-white/20 px-2 py-0.5">✓ {t('statActiveT')}</span>}
                </div>
              </div>
            </div>
            <div className="relative z-[1] mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="ah-stat rounded-[14px] py-2"><b className="block text-[16px]">{num(x.unread || 0)}</b><span className="text-[10.5px] opacity-85">{t('unread')}</span></div>
              <div className="ah-stat rounded-[14px] py-2"><b className="block text-[16px]">{num(x.total || 0)}</b><span className="text-[10.5px] opacity-85">{t('acctMails')}</span></div>
              <div className="ah-stat rounded-[14px] py-2"><b className="block truncate px-1 text-[14px] leading-6">{temp && x.expires_at ? countdown(x.expires_at - Date.now()) : num(S.codes[x.id] || 0)}</b><span className="text-[10.5px] opacity-85">{temp ? t('expires') : t('acctCodes')}</span></div>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {acts.map(([ic, label, c, f, danger], k) => (
              <button key={k} data-mi className={`addr-act ${danger ? 'is-danger' : ''}`} onClick={run(f)}>
                <span className="aa-ic" style={{ background: c }}><Icon i={ic} className="size-[19px]" /></span>
                <span className="line-clamp-2 text-center leading-4">{label}</span>
              </button>
            ))}
          </div>
          <Confirm open={!!ask} title={ask === 'purge' ? t('acctPurgeConfirm') : t('acctDeleteConfirm')} yes={t('yes')} onNo={() => setAsk(null)}
            onYes={async () => {
              const q = ask; setAsk(null)
              try {
                if (q === 'purge') { await api.post(`/api/addresses/${x.id}/purge`); toast(t('acctPurged')); S.bump() }
                else { await api.del('/api/addresses/' + x.id); toast(t('deletedN')); onClose(); await S.reloadAddresses() }
              } catch (e) { toast(err(e)) }
            }} />
        </>
      )}
    </Sheet>
  )
}
