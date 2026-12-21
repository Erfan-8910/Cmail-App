import { useEffect, useState } from 'react'
import { PlusSignIcon, Copy01Icon, Delete02Icon, InboxIcon, Clock01Icon, Mail01Icon, Share08Icon, Globe02Icon } from '@hugeicons/core-free-icons'
import { api, type Address } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { useStore } from '../store'
import { Avatar, Btn, Confirm, Field, Head, Icon, Sheet, Tag, copyText, countdown, num, toast } from '../ui'
import { CreateAddress } from '../mail/AccountPanel'
import { avatarColor } from '../avatar'
import { EmptyState, timeAgo } from '../mail/MailPage'

export function AddressesPage() {
  const S = useStore()
  const [create, setCreate] = useState(false)
  const [fwd, setFwd] = useState<Address | null>(null)
  const [fwdTo, setFwdTo] = useState('')
  const [del, setDel] = useState<Address | null>(null)
  const [shares, setShares] = useState<any[]>([])
  const [, setTick] = useState(0)
  useEffect(() => { S.reloadAddresses(); api.get('/api/share').then((r) => setShares(r.shares ?? [])).catch(() => {}); const iv = setInterval(() => setTick((x) => x + 1), 60000); return () => clearInterval(iv) }, [])
  const list = S.addresses
  const totalMail = list.reduce((n, a) => n + (a.total || 0), 0)
  const temps = list.filter((a) => a.kind === 'temp').length

  const delText = (a: Address) => {
    const sh = shares.filter((s) => s.active && (s.address_ids ?? []).includes(a.id))
    let x = t('deleteAddressConfirm')
    if (sh.length) x += '\n' + t('delAddrSharedWarn') + ` (${sh.map((s) => s.label || s.username).join('، ')})`
    if (sh.some((s) => (s.address_ids ?? []).length === 1)) x += '\n' + t('delAddrSharedLast')
    return x
  }

  return (
    <div className="safe-top scroll h-full overflow-y-auto px-4 pb-44">
      <Head eyebrow={t('eyebrowAddresses')} title={t('addressesTitle')} sub={t('addressesSub')}>
        <Btn kind="primary" onClick={() => setCreate(true)}><Icon i={PlusSignIcon} className="size-4" />{t('createAddress')}</Btn>
      </Head>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {[[t('statAccounts'), num(list.length)], [t('statTotalMail'), num(totalMail)], [t('statTemp'), num(temps)], [t('statActive'), S.current ? (S.current.label || t('statActiveT')) : '—']].map(([l, v], k) => (
          <div key={k} className="stat-tile rise flex flex-col items-center justify-center px-1 py-3 text-center" style={{ animationDelay: `${k * 0.05}s` }}><b className={`max-w-full truncate text-lg ${k === 2 && temps ? 'text-[var(--warn)]' : k === 0 ? 'text-[var(--accent)]' : ''}`}>{v}</b><span className="text-[10.5px] text-[var(--muted)]">{l}</span></div>
        ))}
      </div>
      {S.isAdmin && <button className="mt-3 flex w-full items-center justify-center gap-2 text-xs font-bold text-[var(--accent)]" onClick={() => S.go('domains')}><Icon i={Globe02Icon} className="size-4" />{t('navDomains')}</button>}
      <div className="mt-3 flex flex-col gap-2.5">
        {!list.length ? <EmptyState icon={Mail01Icon} title={t('noAccountsYet')} sub={t('noAccountsSub')}><Btn kind="primary" onClick={() => setCreate(true)}>{t('acctNew')}</Btn></EmptyState> : list.map((a) => {
          const active = a.id === S.cur
          const left = a.expires_at ? a.expires_at - Date.now() : 0
          return (
            <div key={a.id} className={`addr-card rise flex flex-col gap-3 p-4 pt-5 ${active ? 'is-active' : ''}`} style={{ ['--av' as any]: avatarColor(a.address) }}>
              <button className="flex items-center gap-3 text-start" onClick={() => { S.setCur(a.id); S.go('mail') }}>
                <span className="relative"><Avatar name={a.label || a.address} colorBy={a.address} size={46} ring={active} />{a.unread > 0 && <span className="acct-dot">{num(a.unread > 99 ? '99+' : a.unread)}</span>}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-black" dir="ltr">{a.address}</div>
                  <div className="mt-1 flex flex-wrap gap-1.5"><Tag tone={a.kind === 'temp' ? 'warn' : 'ok'}>{a.kind === 'temp' ? t('temporary') : t('permanent')}</Tag>{a.label && <Tag>{a.label}</Tag>}{active && <Tag tone="acc">⚡ {t('statActiveT')}</Tag>}</div>
                </div>
              </button>
              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="addr-stat py-2"><b className="block text-sm">{num(a.total)}</b><span className="text-[var(--muted)]">{t('acctMails')}</span></div>
                <div className="addr-stat py-2"><b className="block truncate px-1 text-sm">{a.last_mail_at ? timeAgo(a.last_mail_at) : '—'}</b><span className="text-[var(--muted)]">{t('lastMail')}</span></div>
                <div className={`addr-stat py-2 ${a.kind === 'temp' && left < 3600000 ? 'text-[var(--danger)]' : ''}`}><b className="block truncate px-1 text-sm">{a.kind === 'temp' ? countdown(left) : t('never')}</b><span className="text-[var(--muted)]">{t('expires')}</span></div>
              </div>
              <div className="scroll -mx-1 flex gap-2 overflow-x-auto px-1">
                <Btn size="sm" onClick={() => copyText(a.address, t('copied'))}><Icon i={Copy01Icon} className="size-4" />{t('copy')}</Btn>
                <Btn size="sm" onClick={() => { setFwd(a); setFwdTo(a.forward_to ?? '') }}><Icon i={Share08Icon} className="size-4" />{t('forwarding')}</Btn>
                {a.kind === 'temp' && <Btn size="sm" onClick={() => api.patch('/api/addresses/' + a.id, { extend_hours: 24 }).then(() => { toast(t('saved')); S.reloadAddresses() }).catch((e) => toast(err(e)))}><Icon i={Clock01Icon} className="size-4" />{t('extend24')}</Btn>}
                <Btn size="sm" onClick={() => { S.setCur(a.id); S.go('mail') }}><Icon i={InboxIcon} className="size-4" />{t('openInbox')}</Btn>
                <Btn size="sm" kind="ghost" className="text-[var(--danger)]" onClick={() => setDel(a)}><Icon i={Delete02Icon} className="size-4" /></Btn>
              </div>
            </div>
          )
        })}
      </div>
      <CreateAddress open={create} onClose={() => setCreate(false)} />
      <Sheet open={!!fwd} onClose={() => setFwd(null)} title={t('forwarding')}>
        <p className="text-xs leading-6 opacity-70">{t('forwardingHint')}</p>
        <Field label={`${t('forwarding')} — ${fwd?.address ?? ''}`} value={fwdTo} onChange={setFwdTo} dir="ltr" placeholder="backup@example.com" />
        <Btn kind="primary" onClick={() => api.patch('/api/addresses/' + fwd!.id, { forward_to: fwdTo.trim() }).then(() => { toast(t('saved')); setFwd(null); S.reloadAddresses() }).catch((e) => toast(err(e)))}>{t('save')}</Btn>
      </Sheet>
      <Confirm open={!!del} title={del ? delText(del) : ''} yes={t('yes')} onNo={() => setDel(null)} onYes={() => { const a = del!; setDel(null); api.del('/api/addresses/' + a.id).then(() => { toast(t('deletedN')); S.reloadAddresses() }).catch((e) => toast(err(e))) }} />
    </div>
  )
}
