import { useEffect, useMemo, useState } from 'react'
import { Delete02Icon, PencilEdit02Icon, PlusSignIcon, Search01Icon, Folder01Icon, Clock01Icon, Key01Icon, QrCodeIcon, ViewIcon } from '@hugeicons/core-free-icons'
import { api } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { useStore } from '../store'
import { native } from '../native'
import { GlyphTile, glyphs, glyphCats } from '../mail/glyphs'
import { Avatar, Btn, Chip, Confirm, Field, Head, Icon, IconBtn, Sheet, Tag, copyText, countdown, num, toast, Seg, lang } from '../ui'
import { EmptyState } from '../mail/MailPage'

export const VCOLORS: Record<string, string> = { violet: '#a78bfa', sky: '#38bdf8', mint: '#34d399', amber: '#fbbf24', rose: '#fb7185' }
type Entry = { id: string; name: string; issuer: string | null; algo: string; digits: number; period: number; color: string; icon?: string | null; address_id: string | null; folder_id: string | null; code: string | null; remaining: number }
type VFolder = { id: string; name: string; icon?: string; count?: number }

const grants = () => { try { return JSON.parse(localStorage.getItem('cmail_tempauth') || '{}') } catch { return {} } }
export function useTempGuard() {
  const [ask, setAsk] = useState<null | { id: string; addr: string; when: string; go: () => void }>(null)
  const guard = (a: { id: string; address: string; kind: string; expires_at: number | null } | undefined, go: () => void) => {
    if (!a || a.kind !== 'temp' || grants()[a.id]) return go()
    setAsk({ id: a.id, addr: a.address, when: a.expires_at ? countdown(a.expires_at - Date.now()) : t('soon'), go })
  }
  const node = (
    <Sheet open={!!ask} onClose={() => setAsk(null)} title={t('tempGuardTitle')}>
      <p className="font-mono text-sm" dir="ltr">{ask?.addr}</p>
      <p className="text-sm leading-7 opacity-80">{t('tempGuardBody', { when: ask?.when ?? '' })}</p>
      <p className="text-xs leading-6 text-amber-200">{t('tempGuardNote')}</p>
      <div className="flex gap-2">
        <Btn className="flex-1" onClick={() => setAsk(null)}>{t('cancel')}</Btn>
        <Btn kind="danger" className="flex-1" onClick={() => { const g = grants(); g[ask!.id] = true; localStorage.setItem('cmail_tempauth', JSON.stringify(g)); const go = ask!.go; setAsk(null); go() }}>{t('tempGuardYes')}</Btn>
      </div>
    </Sheet>
  )
  return { guard, node }
}

export function VaultPage() {
  const S = useStore()
  const a = S.current
  const [list, setList] = useState<Entry[] | null>(null)
  const [folders, setFolders] = useState<VFolder[]>([])
  const [filter, setFilter] = useState<'all' | 'none' | string>('all')
  const [q, setQ] = useState('')
  const [now, setNow] = useState(Date.now())
  const [base, setBase] = useState(Date.now())
  const [edit, setEdit] = useState<Entry | 'new' | null>(null)
  const [del, setDel] = useState<Entry | null>(null)
  const [fm, setFm] = useState(false)
  const tg = useTempGuard()
  const sid = a?.id || '__none__'

  const load = () => {
    api.get('/api/totp?address_id=' + encodeURIComponent(sid)).then((r) => { setList(r.entries ?? []); setBase(Date.now()) }).catch(() => setList([]))
    if (a) api.get('/api/totp/folders?address_id=' + encodeURIComponent(a.id)).then((r) => setFolders(r.folders ?? [])).catch(() => {})
  }
  useEffect(() => { setList(null); load() }, [sid])
  useEffect(() => { const iv = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(iv) }, [])
  useEffect(() => {
    if (!list?.length) return
    const el = (now - base) / 1000
    if (list.some((e) => e.remaining - el <= 1)) {
      setBase(Date.now() + 60000) // hold off repeat calls until the answer lands
      api.get('/api/totp/codes').then((r) => {
        const m = new Map<string, any>((r.codes ?? []).map((c: any) => [c.id, c]))
        setList((l) => l!.map((e) => { const c = m.get(e.id); return c ? { ...e, code: c.code, remaining: c.remaining } : e })); setBase(Date.now())
      }).catch(() => setBase(Date.now()))
    }
  }, [now])

  const shown = useMemo(() => (list ?? []).filter((e) => (filter === 'all' || (filter === 'none' ? !e.folder_id : e.folder_id === filter)) && (`${e.name} ${e.issuer ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [list, filter, q])
  const temp = a?.kind === 'temp'

  return (
    <div className="safe-top scroll h-full overflow-y-auto px-4 pb-44">
      <Head eyebrow={t('eyebrowVault')} title={t('vaultTitle')} sub={t('vaultSub')}>
        <Btn kind="primary" onClick={() => tg.guard(a, () => setEdit('new'))}><Icon i={PlusSignIcon} className="size-4" />{t('addCode')}</Btn>
      </Head>
      {a && (
        <div className="card-glass rise mt-3 flex items-center gap-3 rounded-[22px] p-3">
          <Avatar name={a.label || a.address} size={34} />
          <span className="min-w-0 flex-1 truncate font-mono text-xs" dir="ltr">{a.address}</span>
          <Tag tone={temp ? 'warn' : 'ok'}>{temp ? t('temporary') : t('permanent')}</Tag>
          {temp && <span title={grants()[a.id] ? t('vaultFlame') : t('vaultFrozen')}>{grants()[a.id] ? '🔥' : '❄️🔒'}</span>}
        </div>
      )}
      <div className="scroll -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
        <Chip on={filter === 'all'} onClick={() => setFilter('all')}>{t('folderAll')}</Chip>
        {folders.map((f) => <Chip key={f.id} on={filter === f.id} onClick={() => setFilter(f.id)}><Icon i={Folder01Icon} className="size-4" />{f.name}<span className="opacity-60">{num(f.count ?? 0)}</span></Chip>)}
        <Chip on={filter === 'none'} onClick={() => setFilter('none')}>{t('folderNone')}</Chip>
        <Chip onClick={() => setFm(true)}><Icon i={PencilEdit02Icon} className="size-4" />{t('folderManage')}</Chip>
      </div>
      <div className="mt-3"><Field value={q} onChange={setQ} placeholder={t('searchVault')} start={<Icon i={Search01Icon} className="size-4" />} /></div>
      <div className="mt-3 grid grid-cols-1 gap-2.5">
        {list === null ? [0, 1, 2].map((k) => <div key={k} className="skeleton h-24 rounded-[24px]" />)
          : !shown.length ? <EmptyState icon={Key01Icon} title={t('vaultEmpty')} sub={t('vaultEmptySub')} />
            : shown.map((e) => {
              const left = Math.max(0, Math.ceil(e.remaining - (now - base) / 1000))
              const pct = Math.min(1, left / (e.period || 30))
              const c = VCOLORS[e.color] ?? e.color ?? '#7c8cff'
              const code = e.code ?? '——————'
              const half = Math.ceil(code.length / 2)
              return (
                <div key={e.id} className="card-glass press rise flex items-center gap-3 rounded-[24px] p-3.5" onClick={() => e.code && copyText(e.code, t('codeCopied'))}>
                  <GlyphTile id={e.icon} color={c} letter={(e.issuer || e.name || '?')[0]} size={48} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5"><b className="truncate text-sm">{e.name}</b>{e.issuer && <span className="truncate text-xs opacity-55">{e.issuer}</span>}</div>
                    <div className={`font-mono text-[28px] leading-tight font-black tracking-[.12em] ${left <= 5 ? 'text-[#ff8a80]' : ''}`} dir="ltr">{code.slice(0, half)}<span className="opacity-55"> {code.slice(half)}</span></div>
                    <div className="flex items-center gap-2">
                      {e.folder_id && <button onClick={(ev) => { ev.stopPropagation(); setFilter(e.folder_id!) }}><Tag><Icon i={Folder01Icon} className="size-3" />{folders.find((f) => f.id === e.folder_id)?.name}</Tag></button>}
                      {temp && a?.expires_at && <Tag tone="warn"><Icon i={Clock01Icon} className="size-3" />{countdown(a.expires_at - Date.now())}</Tag>}
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <div className="relative size-11">
                      <svg viewBox="0 0 34 34" className="size-11 -rotate-90"><circle cx="17" cy="17" r="14" fill="none" stroke="currentColor" strokeOpacity=".14" strokeWidth="3" /><circle cx="17" cy="17" r="14" fill="none" stroke={left <= 5 ? '#ff6961' : c} strokeWidth="3" strokeLinecap="round" strokeDasharray={`${pct * 88} 88`} style={{ transition: 'stroke-dasharray 1s linear' }} /></svg>
                      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black">{num(left)}</span>
                    </div>
                    <div className="flex gap-0.5" onClick={(ev) => ev.stopPropagation()}>
                      <button className="p-1 opacity-60" title={t('edit')} onClick={() => setEdit(e)}><Icon i={PencilEdit02Icon} className="size-4" /></button>
                      <button className="p-1 text-[#ff6961] opacity-80" title={t('deleteEntry')} onClick={() => setDel(e)}><Icon i={Delete02Icon} className="size-4" /></button>
                    </div>
                  </div>
                </div>
              )
            })}
      </div>
      <VaultEntrySheet open={!!edit} entry={edit === 'new' ? undefined : edit ?? undefined} addressId={a?.id} onClose={() => { setEdit(null); load() }} />
      <Confirm open={!!del} title={t('deleteEntryConfirm')} yes={t('yes')} onNo={() => setDel(null)} onYes={() => { const e = del!; setDel(null); api.del('/api/totp/' + e.id).then(load).catch((x) => toast(err(x))) }} />
      <VaultFolders open={fm} onClose={() => { setFm(false); load() }} folders={folders} addressId={a?.id} reload={load} />
      {tg.node}
    </div>
  )
}

export function VaultEntrySheet({ open, onClose, entry, addressId }: { open: boolean; onClose: () => void; entry?: Entry; addressId?: string }) {
  const S = useStore()
  const [name, setName] = useState('')
  const [issuer, setIssuer] = useState('')
  const [secret, setSecret] = useState('')
  const [uri, setUri] = useState('')
  const [algo, setAlgo] = useState('SHA1')
  const [digits, setDigits] = useState(6)
  const [period, setPeriod] = useState('30')
  const [addr, setAddr] = useState<string>('')
  const [folder, setFolder] = useState<string>('')
  const [folders, setFolders] = useState<VFolder[]>([])
  const [color, setColor] = useState('violet')
  const [glyph, setGlyph] = useState<string | null>(null)
  const [gcat, setGcat] = useState(Object.keys(glyphCats)[0])
  const [gopen, setGopen] = useState(false)
  const [qr, setQr] = useState('')
  const [shown, setShown] = useState('')
  const tg = useTempGuard()
  useEffect(() => {
    if (!open) return
    setName(entry?.name ?? ''); setIssuer(entry?.issuer ?? ''); setSecret(''); setUri(''); setAlgo('SHA1'); setDigits(6); setPeriod('30')
    setAddr(entry?.address_id ?? addressId ?? ''); setFolder(entry?.folder_id ?? ''); setColor(entry?.color ?? 'violet'); setGlyph(entry?.icon ?? null); setGopen(false); setQr(''); setShown('')
  }, [open])
  useEffect(() => { if (!addr) { setFolders([]); return } api.get('/api/totp/folders?address_id=' + encodeURIComponent(addr)).then((r) => setFolders(r.folders ?? [])).catch(() => {}) }, [addr])
  const target = S.addresses.find((x) => x.id === addr)
  const save = async () => {
    try {
      if (entry) await api.patch('/api/totp/' + entry.id, { name: name.trim(), issuer: issuer.trim(), color, icon: glyph, address_id: addr || null, folder_id: folder || null })
      else await api.post('/api/totp', { name: name.trim(), issuer: issuer.trim(), secret: secret.replace(/\s+/g, ''), uri: uri.trim() || undefined, algo, digits, period: Math.max(15, Math.min(120, +period || 30)), color, icon: glyph || undefined, address_id: addr || null, folder_id: folder || null })
      toast(t('saved')); onClose()
    } catch (e: any) { toast(e?.code === 'vault_limit' ? 'Limit 100' : err(e)) }
  }
  return (
    <Sheet open={open} onClose={onClose} title={entry ? t('edit') : t('addCode')}>
      <Field label={t('entryName')} value={name} onChange={setName} />
      <Field label={t('issuer')} value={issuer} onChange={setIssuer} placeholder="GitHub" />
      {!entry && (
        <>
          <Field label={t('secret')} value={secret} onChange={setSecret} dir="ltr" placeholder="JBSWY3DPEHPK3PXP" />
          <Field label={t('orPasteUri')} value={uri} onChange={setUri} dir="ltr" placeholder="otpauth://totp/…" />
          <div className="flex flex-wrap items-center gap-3">
            <div><b className="mb-1 block text-[11px] opacity-60">{t('algo')}</b><Seg value={algo} onChange={setAlgo} options={[['SHA1', 'SHA1'], ['SHA256', 'SHA256'], ['SHA512', 'SHA512']]} /></div>
            <div><b className="mb-1 block text-[11px] opacity-60">{t('digits')}</b><Seg value={digits} onChange={setDigits} options={[[6, num(6)], [8, num(8)]]} /></div>
            <div className="w-28"><Field label={t('period')} value={period} onChange={setPeriod} dir="ltr" inputMode="numeric" /></div>
          </div>
        </>
      )}
      <div><b className="mb-1 block text-[11px] opacity-60">{t('acct2fa')}</b>
        <div className="scroll flex gap-2 overflow-x-auto">
          {!S.isShare && <Chip on={!addr} onClick={() => setAddr('')}>{t('acctUnlinked')}</Chip>}
          {S.addresses.map((x) => <Chip key={x.id} on={addr === x.id} onClick={() => setAddr(x.id)}><span dir="ltr">{x.label || x.address}</span></Chip>)}
        </div>
        {target?.kind === 'temp' && <p className="mt-1 text-[11px] text-amber-200">{t('tempGuardInline')}</p>}
      </div>
      {folders.length > 0 && <div><b className="mb-1 block text-[11px] opacity-60">{t('folderField')}</b><Seg value={folder} onChange={setFolder} options={[['', t('folderNone')], ...folders.map((f) => [f.id, f.name] as [string, string])]} /></div>}
      <div><b className="mb-1 block text-[11px] opacity-60">{t('color')}</b><div className="flex gap-2">{Object.entries(VCOLORS).map(([k, c]) => <button key={k} onClick={() => setColor(k)} className={`size-9 rounded-full transition-transform ${color === k ? 'scale-110 ring-2 ring-white' : ''}`} style={{ background: c }} />)}</div></div>
      <div>
        <div className="flex items-center gap-3"><GlyphTile id={glyph} color={VCOLORS[color] ?? color} letter={(issuer || name || '?')[0]} size={52} />
          <div className="flex-1"><b className="block text-[13.5px]">{t('glyphPick')}</b><span className="text-[11.5px] text-[var(--muted)]">{glyph ? glyph : (lang() === 'fa' ? 'حرف اول نام' : 'First letter')}</span></div>
          <Btn size="sm" onClick={() => setGopen(!gopen)}>{gopen ? t('close') : t('glyphPick')}</Btn></div>
        {gopen && <div className="pt-3">
          <div className="scroll -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2">{Object.keys(glyphCats).map((k) => <button key={k} className={`g-chip ${gcat === k ? 'is-on' : ''}`} onClick={() => setGcat(k)}>{t('cat_' + k)}</button>)}</div>
          <div className="grid grid-cols-6 gap-2">
            <button className={`glyph-cell text-[15px] font-black ${!glyph ? 'is-on' : ''}`} onClick={() => setGlyph(null)}>{(issuer || name || 'A')[0]?.toUpperCase()}</button>
            {glyphCats[gcat].map((id) => <button key={id} title={id} className={`glyph-cell ${glyph === id ? 'is-on' : ''}`} onClick={() => { setGlyph(glyph === id ? null : id); native.haptic('tick') }} dangerouslySetInnerHTML={{ __html: glyphs[id] }} />)}
          </div>
        </div>}
      </div>
      {entry && (
        <div className="flex gap-2">
          <Btn onClick={async () => { try { const r = await fetch(`/api/totp/${entry.id}/qr`, { credentials: 'same-origin' }); setQr(URL.createObjectURL(await r.blob())) } catch { toast(t('error')) } }}><Icon i={QrCodeIcon} className="size-4" />{t('qr')}</Btn>
          <Btn onClick={() => api.get(`/api/totp/${entry.id}/secret`).then((r) => setShown(r.secret)).catch((e) => toast(err(e)))}><Icon i={ViewIcon} className="size-4" />{t('showSecret')}</Btn>
        </div>
      )}
      {qr && <img src={qr} alt="QR" className="mx-auto w-56 rounded-2xl bg-white p-3" />}
      {shown && <button className="field-glass rounded-[16px] p-3 font-mono text-sm break-all" dir="ltr" onClick={() => copyText(shown, t('copied'))}>{shown}</button>}
      <Btn kind="primary" size="lg" onClick={() => tg.guard(target, save)}>{t('save')}</Btn>
      {tg.node}
    </Sheet>
  )
}

function VaultFolders({ open, onClose, folders, addressId, reload }: { open: boolean; onClose: () => void; folders: VFolder[]; addressId?: string; reload: () => void }) {
  const [name, setName] = useState('')
  const [del, setDel] = useState<VFolder | null>(null)
  return (
    <Sheet open={open} onClose={onClose} title={t('folderManage')}>
      <p className="text-xs leading-6 opacity-60">{t('folderScopeHint')}</p>
      {!folders.length && <p className="text-sm opacity-70">{t('folderEmptyHint')}</p>}
      {folders.map((f) => (
        <div key={f.id} className="card-glass flex items-center gap-2 rounded-[18px] p-2.5">
          <Icon i={Folder01Icon} className="size-5 opacity-70" />
          <input defaultValue={f.name} onBlur={(e) => e.target.value.trim() && e.target.value !== f.name && api.patch('/api/totp/folders/' + f.id, { name: e.target.value.trim() }).then(reload)} className="field-glass h-10 min-w-0 flex-1 rounded-[14px] px-3 font-bold outline-none" />
          <span className="text-xs opacity-60">{num(f.count ?? 0)} {t('folderKeyCount')}</span>
          <button className="p-2 text-[#ff6961]" title={t('folderDelete')} onClick={() => setDel(f)}><Icon i={Delete02Icon} className="size-4" /></button>
        </div>
      ))}
      <div className="flex items-end gap-2">
        <div className="flex-1"><Field label={t('folderNew')} value={name} onChange={setName} placeholder={t('folderNamePh')} /></div>
        <Btn kind="primary" onClick={() => name.trim() && api.post('/api/totp/folders', { name: name.trim(), address_id: addressId }).then(() => { setName(''); reload() }).catch((e) => toast(e?.code === 'folder_limit' ? t('folderLimit') : err(e)))}>{t('folderAdd')}</Btn>
      </div>
      <Btn onClick={onClose}>{t('done')}</Btn>
      <Confirm open={!!del} title={t('folderDeleteConfirm')} yes={t('yes')} onNo={() => setDel(null)} onYes={() => { const f = del!; setDel(null); api.del('/api/totp/folders/' + f.id).then(reload).catch((e) => toast(err(e))) }} />
    </Sheet>
  )
}
