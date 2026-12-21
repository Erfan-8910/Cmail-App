import { useEffect, useRef, useState } from 'react'
import { PlusSignIcon, Delete02Icon, Copy01Icon, LinkSquare02Icon, Refresh01Icon, Globe02Icon, InformationCircleIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { api } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { native } from '../native'
import { Btn, Confirm, Field, Head, Icon, Line, Sheet, Spinner, Tag, Toggle, copyText, num, toast } from '../ui'
import { EmptyState, timeAgo } from '../mail/MailPage'

type Dom = { id: string; name: string; label: string | null; active: number; catch_all: number; status: string; stage: number; created_at: number; address_count: number; last_mail: number | null }
const MX = ['route1.mx.cloudflare.net 10', 'route2.mx.cloudflare.net 20', 'route3.mx.cloudflare.net 30']
const SPF = 'v=spf1 include:_spf.mx.cloudflare.net ~all'

export function DomainsPage() {
  const [list, setList] = useState<Dom[] | null>(null)
  const [add, setAdd] = useState(false)
  const [wiz, setWiz] = useState<Dom | null>(null)
  const [dns, setDns] = useState<Dom | null>(null)
  const [info, setInfo] = useState<Dom | null>(null)
  const [del, setDel] = useState<Dom | null>(null)
  const load = () => api.get('/api/addresses/domains').then((r) => setList(r.domains ?? [])).catch(() => setList([]))
  useEffect(() => { load() }, [])
  const L = list ?? []
  const chip = (d: Dom) => d.status === 'draft' ? <Tag tone="warn">{t('domDraft')}</Tag> : d.status === 'verifying' ? <Tag tone="warn">{t('domVerifying')}</Tag> : d.status === 'unverified' ? <Tag tone="warn">{t('domUnverified')}</Tag>
    : !d.active ? <Tag tone="err">{t('domOff')}</Tag> : !d.catch_all ? <Tag tone="warn">{t('domNoCatch')}</Tag> : d.last_mail ? <Tag tone="ok">{t('domHealthy')} · {timeAgo(d.last_mail)}</Tag> : <Tag>{t('domAwaiting')}</Tag>
  const patch = (d: Dom, b: any) => api.patch('/api/addresses/domains/' + d.id, b).then(load).catch((e) => toast(err(e)))

  return (
    <div className="safe-top scroll h-full overflow-y-auto px-4 pb-44">
      <Head eyebrow={t('eyebrowDomains')} title={t('domainsTitle')} sub={t('domainsSub')}>
        <Btn kind="primary" onClick={() => setAdd(true)}><Icon i={PlusSignIcon} className="size-4" />{t('addDomain')}</Btn>
      </Head>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {[[t('domStatTotal'), L.length], [t('domStatVerified'), L.filter((d) => d.status === 'verified' || d.status === 'unverified').length], [t('domStatPending'), L.filter((d) => d.status === 'draft' || d.status === 'verifying').length], [t('domStatBoxes'), L.reduce((n, d) => n + (d.address_count || 0), 0)]].map(([l, v], k) => (
          <div key={k} className="card-glass rise flex flex-col items-center rounded-[20px] py-3"><b className="text-lg">{num(v as number)}</b><span className="text-[10px] opacity-60">{l}</span></div>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-2.5">
        {list === null ? <div className="skeleton h-40 rounded-[26px]" /> : !L.length ? <EmptyState icon={Globe02Icon} title={t('domEmptyT')} sub={t('domEmptyD')}><Btn kind="primary" onClick={() => setAdd(true)}>{t('addDomain')}</Btn></EmptyState> : L.map((d) => {
          const stage = d.status === 'draft' ? 1 : d.status === 'verifying' ? 2 : 3
          return (
            <div key={d.id} className="card-glass rise flex flex-col gap-2 rounded-[26px] p-4">
              <div className="flex items-center gap-1.5 text-[10px] font-black">{[t('domTrailSaved'), t('domTrailCode'), t('domTrailLive')].map((s, k) => <span key={k} className={`rounded-full px-2 py-0.5 ${k < stage ? 'bg-[#30d158]/25 text-[#8ef0a8]' : 'bg-[var(--surface-2)] opacity-60'}`}>{s}</span>)}</div>
              <button className="truncate text-start text-lg font-black" dir="ltr" onClick={() => copyText(d.name, t('copied'))}>{d.name}</button>
              <div>{chip(d)}</div>
              {(d.status === 'draft' || d.status === 'verifying') && <Btn kind="primary" size="sm" onClick={() => setWiz(d)}>{t('domContinue')}</Btn>}
              <Line title={t('active')} desc={t('domActiveD')}><Toggle on={!!d.active} onChange={(v) => patch(d, { active: v })} /></Line>
              <Line title={t('catchAll')} desc={t('domCatchD')}><Toggle on={!!d.catch_all} onChange={(v) => patch(d, { catch_all: v })} /></Line>
              <div className="flex gap-3 text-xs opacity-70"><span>{num(d.address_count)} {t('addressesN')}</span><span>{t('lastMail')}: {d.last_mail ? timeAgo(d.last_mail) : '—'}</span></div>
              <div className="scroll -mx-1 flex gap-2 overflow-x-auto px-1">
                <Btn size="sm" onClick={() => setInfo(d)}><Icon i={InformationCircleIcon} className="size-4" />{t('domDetails')}</Btn>
                <Btn size="sm" onClick={() => setDns(d)}><Icon i={Search01Icon} className="size-4" />{t('dnsCheckBtn')}</Btn>
                <Btn size="sm" kind="ghost" className="text-[#ff6961]" onClick={() => setDel(d)}><Icon i={Delete02Icon} className="size-4" /></Btn>
              </div>
            </div>
          )
        })}
      </div>
      <AddDomain open={add} onClose={() => setAdd(false)} onAdded={(d) => { load(); setWiz(d) }} />
      {wiz && <DomainWizardSheet dom={wiz} onClose={() => { setWiz(null); load() }} />}
      <DnsCheck dom={dns} onClose={() => setDns(null)} />
      <DomainInfo dom={info} onClose={() => setInfo(null)} onContinue={(d) => { setInfo(null); setWiz(d) }} />
      <Confirm open={!!del} title={t('confirm')} yes={t('yes')} onNo={() => setDel(null)} onYes={() => { const d = del!; setDel(null); api.del('/api/addresses/domains/' + d.id).then(load).catch((e) => toast(err(e))) }} />
    </div>
  )
}

function AddDomain({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (d: any) => void }) {
  const [name, setName] = useState('')
  const [label, setLabel] = useState('')
  const [catchAll, setCatchAll] = useState(true)
  return (
    <Sheet open={open} onClose={onClose} title={t('addDomain')}>
      <Field label={t('domainName')} value={name} onChange={setName} dir="ltr" placeholder="mail.example.com" />
      <Field label={t('label')} value={label} onChange={setLabel} />
      <Line title={t('catchAll')}><Toggle on={catchAll} onChange={setCatchAll} /></Line>
      <Btn kind="primary" size="lg" onClick={() => api.post('/api/addresses/domains', { name: name.trim().toLowerCase(), label: label.trim(), catch_all: catchAll }).then((r) => { toast(t('saved')); setName(''); setLabel(''); onClose(); onAdded(r.domain) }).catch((e) => toast(err(e)))}>{t('save')}</Btn>
    </Sheet>
  )
}

function Records() {
  return (
    <div className="flex flex-col gap-1.5 text-xs" dir="ltr">
      {MX.map((r) => <button key={r} className="field-glass rounded-[12px] px-3 py-2 text-start font-mono" onClick={() => copyText(r.split(' ')[0])}>MX @ {r}</button>)}
      <button className="field-glass rounded-[12px] px-3 py-2 text-start font-mono" onClick={() => copyText(SPF)}>TXT @ {SPF}</button>
    </div>
  )
}

function useDns(dom: Dom | null) {
  const [r, setR] = useState<any>(null)
  const [busy, setBusy] = useState(false)
  const run = () => { if (!dom) return; setBusy(true); api.get(`/api/addresses/domains/${dom.id}/dns-check`).then((x) => setR(x.check)).catch((e) => { setR(null); toast(err(e)) }).finally(() => setBusy(false)) }
  useEffect(() => { setR(null); if (dom) run() }, [dom?.id])
  const view = busy ? <div className="flex justify-center py-4"><Spinner /></div> : r ? (
    <div className="flex flex-col gap-2 text-sm">
      <p className={r.mx_cloudflare ? 'text-[#8ef0a8]' : 'text-amber-200'}>{r.mx_cloudflare ? t('dnsMxOk') : r.mx_ok ? t('dnsMxOther') : t('dnsMxBad')}</p>
      {r.mx_ok && !r.mx_cloudflare && <p className="text-xs opacity-70">{t('dnsMxBad')}</p>}
      {(r.mx_records ?? []).map((m: string) => <code key={m} className="text-xs opacity-70" dir="ltr">{m}</code>)}
      <p className={r.spf_cloudflare ? 'text-[#8ef0a8]' : 'text-amber-200'}>{r.spf_cloudflare ? t('dnsSpfOk') : r.spf_ok ? t('dnsSpfOther') : t('dnsSpfBad')}</p>
      {r.spf_record && <code className="text-xs break-all opacity-70" dir="ltr">{r.spf_record}</code>}
      <p className="text-[11px] opacity-55">{t('dnsCheckNote')}</p>
    </div>
  ) : null
  return { view, run, r }
}

function DnsCheck({ dom, onClose }: { dom: Dom | null; onClose: () => void }) {
  const d = useDns(dom)
  return (
    <Sheet open={!!dom} onClose={onClose} title={`${t('dnsCheckT')} — ${dom?.name ?? ''}`}>
      {d.view}
      <div className="flex gap-2"><Btn className="flex-1" onClick={d.run}><Icon i={Refresh01Icon} className="size-4" />{t('gateRecheck')}</Btn><Btn className="flex-1" onClick={onClose}>{t('done')}</Btn></div>
    </Sheet>
  )
}

function DomainInfo({ dom, onClose, onContinue }: { dom: Dom | null; onClose: () => void; onContinue: (d: Dom) => void }) {
  const d = useDns(dom)
  const [diag, setDiag] = useState<any[]>([])
  const [rec, setRec] = useState(false)
  useEffect(() => { setDiag([]); if (dom) api.get(`/api/addresses/domains/${dom.id}/diagnostics`).then((r) => setDiag(r.items ?? [])).catch(() => {}) }, [dom?.id])
  if (!dom) return <Sheet open={false} onClose={onClose} />
  return (
    <Sheet open={!!dom} onClose={onClose} title={`${t('domDetails')} — ${dom.name}`}>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="field-glass rounded-[14px] p-2.5">{t('addressesN')}: <b>{num(dom.address_count)}</b></div>
        <div className="field-glass rounded-[14px] p-2.5">{t('lastMail')}: <b>{dom.last_mail ? timeAgo(dom.last_mail) : '—'}</b></div>
        <div className="field-glass rounded-[14px] p-2.5">{t('active')}: <b>{dom.active ? t('switchOn') : t('switchOff')}</b></div>
        <div className="field-glass rounded-[14px] p-2.5">{t('catchAll')}: <b>{dom.catch_all ? t('switchOn') : t('switchOff')}</b></div>
      </div>
      <div className="flex items-center justify-between"><b className="text-sm">{t('dnsLiveT')}</b><Btn size="sm" onClick={() => { d.run(); toast(t('dnsCheckNote')) }}>{t('gateRecheck')}</Btn></div>
      {d.view}
      <b className="text-sm">{t('diagT')}</b>
      <div className="flex flex-col gap-1.5">
        {diag.map((x, k) => <p key={k} className={`rounded-[12px] px-3 py-2 text-xs leading-6 ${x.level === 'ok' ? 'bg-[#30d158]/15' : x.level === 'err' ? 'bg-[#ff453a]/15' : x.level === 'warn' ? 'bg-amber-400/15' : 'bg-[var(--surface-2)]'}`}>{t(x.code, { n: num(x.params?.n ?? ''), addr: x.params?.addr ?? '' })}</p>)}
        {d.r && <p className={`rounded-[12px] px-3 py-2 text-xs ${d.r.mx_ok && d.r.mx_cloudflare ? 'bg-[#30d158]/15' : 'bg-amber-400/15'}`}>{t('diagMx')}{!(d.r.mx_ok && d.r.mx_cloudflare) && ' — ' + t('diagMxFix')}</p>}
        {d.r && <p className={`rounded-[12px] px-3 py-2 text-xs ${d.r.spf_cloudflare ? 'bg-[#30d158]/15' : 'bg-amber-400/15'}`}>{t('diagSpf')}{!d.r.spf_cloudflare && ' — ' + t('diagSpfFix')}</p>}
      </div>
      <button className="text-start text-sm font-black" onClick={() => setRec(!rec)}>{t('dnsRecordsT')}</button>
      {rec && <Records />}
      {(dom.status === 'draft' || dom.status === 'verifying') && <Btn kind="primary" onClick={() => onContinue(dom)}>{t('domContinue')}</Btn>}
      <Btn onClick={onClose}>{t('done')}</Btn>
    </Sheet>
  )
}

/** Connect a domain: Email Routing to the Worker, then a letter proves it. */
export function DomainWizardSheet({ dom, onClose }: { dom: { id: string; name: string; status?: string; stage?: number }; onClose: () => void }) {
  const [stage, setStage] = useState<'load' | 'connect' | 'verify' | 'done' | 'unverified'>('load')
  const [addr, setAddr] = useState('')
  const [exp, setExp] = useState(0)
  const [expired, setExpired] = useState(false)
  const [resumed, setResumed] = useState(false)
  const [skip, setSkip] = useState(false)
  const [exit, setExit] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [showDns, setShowDns] = useState(false)
  const live = useRef(true)
  useEffect(() => () => { live.current = false }, [])
  useEffect(() => {
    api.get(`/api/addresses/domains/${dom.id}/verify`).then(async (r) => {
      const d = r.domain
      if (d.status === 'verifying') { setAddr(d.verify_address); setExp(d.verify_expires || 0); setStage('verify') }
      else if (d.status === 'draft' && d.stage >= 2) { const w = await api.post(`/api/addresses/domains/${dom.id}/wizard`, { action: 'resume' }); setAddr(w.verify_address); setExp(w.verify_expires || 0); setResumed(true); setStage('verify') }
      else if (d.status === 'unverified') setStage('unverified')
      else if (d.status === 'verified') setStage('done')
      else setStage('connect')
    }).catch(() => setStage('connect'))
  }, [dom.id])
  useEffect(() => {
    if (stage !== 'verify') return
    const iv = setInterval(async () => {
      setNow(Date.now())
      try { const r = await api.get(`/api/addresses/domains/${dom.id}/verify`); if (!live.current) return; if (r.domain.status === 'verified') { native.haptic('ok'); setStage('done') } else if (r.domain.code_expired) setExpired(true) } catch { /* */ }
    }, 4000)
    const c = setInterval(() => setNow(Date.now()), 1000)
    return () => { clearInterval(iv); clearInterval(c) }
  }, [stage])
  const connect = async (resend = false) => {
    try { const w = await api.post(`/api/addresses/domains/${dom.id}/wizard`, { action: 'connect' }); setAddr(w.verify_address); setExp(w.verify_expires || 0); setExpired(false); setStage('verify'); if (resend) toast(t('wizResent')) } catch (e) { toast(err(e)) }
  }
  const left = Math.max(0, exp - now)
  const hhmm = num(`${Math.floor(left / 3600000)}:${String(Math.floor((left % 3600000) / 60000)).padStart(2, '0')}`)

  return (
    <Sheet open onClose={() => (stage === 'connect' || stage === 'verify' ? setExit(true) : onClose())} title={`${t('wizTitle')} — ${dom.name}`}>
      <div className="flex gap-2 text-[11px] font-black">{[t('wizStepConnect'), t('wizStepVerify')].map((s, k) => <span key={k} className={`rounded-full px-3 py-1 ${(stage === 'connect' && k === 0) || (stage === 'verify' && k === 1) ? 'bg-[var(--accent)] text-[var(--accent-on)]' : stage === 'done' || (stage === 'verify' && k === 0) ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--surface-2)]'}`}>{num(k + 1)} · {s}</span>)}</div>
      {stage === 'load' && <div className="flex justify-center py-8"><Spinner /></div>}
      {stage === 'connect' && (
        <>
          <p className="text-sm">{t('wizConnLead')} <b dir="ltr" className="text-[#7fd8ff]">{dom.name}</b></p>
          {['wizConn1', 'wizConn2', 'wizConn3', 'wizConn4'].map((k, n) => <div key={k} className="flex gap-3 text-sm leading-7"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-xs font-black">{num(n + 1)}</span><span>{t(k)}</span></div>)}
          <Btn size="sm" onClick={() => native.external('https://dash.cloudflare.com')}><Icon i={LinkSquare02Icon} className="size-4" />Cloudflare Dashboard</Btn>
          <button className="text-start text-xs font-black opacity-70" onClick={() => setShowDns(!showDns)}>{t('wizDnsToggle')}</button>
          {showDns && <Records />}
          <div className="flex gap-2"><Btn className="flex-1" onClick={() => setExit(true)}>{t('wizExit')}</Btn><Btn kind="primary" className="flex-1" onClick={() => connect()}>{t('wizConnDone')}</Btn></div>
        </>
      )}
      {stage === 'verify' && (
        <>
          {resumed && <p className="rounded-[14px] bg-[#2f6bff]/20 p-3 text-xs leading-6">{t('wizResumeD')}</p>}
          <p className="text-sm leading-7">{t('wizVerifyLead')}</p>
          <button dir="ltr" className="field-glass flex items-center justify-between gap-2 rounded-[16px] px-4 py-3 font-mono text-sm" onClick={() => copyText(addr, t('copied'))}><span className="truncate">{addr}</span><Icon i={Copy01Icon} className="size-4 shrink-0" /></button>
          <p className="text-xs leading-6 opacity-70">{t('wizVerifyHow')}</p>
          {expired ? <p className="text-sm text-[#ff8a80]">{t('wizExpired')}</p> : <div className="flex items-center gap-2 text-xs opacity-70"><Spinner className="size-4" />{t('wizPolling')} · {t('wizCodeExpire')} {hhmm}</div>}
          <div className="grid grid-cols-3 gap-2"><Btn size="sm" onClick={() => setExit(true)}>{t('wizExit')}</Btn><Btn size="sm" onClick={() => connect(true)}>{t('wizResend')}</Btn><Btn size="sm" onClick={() => setSkip(true)}>{t('wizSkip')}</Btn></div>
        </>
      )}
      {stage === 'done' && (
        <div className="flex flex-col items-center gap-3 py-4 text-center"><div className="text-5xl">✅</div><b className="text-lg">{t('wizVerifiedT')}</b><p className="text-sm opacity-70">{t('wizVerifiedD')}</p><Btn kind="ok" onClick={onClose}>{t('wizFinish')}</Btn></div>
      )}
      {stage === 'unverified' && (
        <><b>{t('domUnverified')}</b><p className="text-sm opacity-70">{t('wizUnverifiedDone')}</p><div className="flex gap-2"><Btn kind="primary" className="flex-1" onClick={() => connect()}>{t('gateDomVerifyNow')}</Btn><Btn className="flex-1" onClick={onClose}>{t('wizFinish')}</Btn></div></>
      )}
      <Confirm open={skip} title={t('wizSkipWarnT')} text={t('wizSkipWarnD')} yes={t('wizSkipYes')} onNo={() => setSkip(false)}
        onYes={() => { setSkip(false); api.post(`/api/addresses/domains/${dom.id}/wizard`, { action: 'skip', confirm: true }).then(() => { toast(t('wizUnverifiedDone')); onClose() }).catch((e) => toast(err(e))) }} />
      <Sheet open={exit} onClose={() => setExit(false)} title={t('wizExitT')}>
        <p className="text-sm leading-7 opacity-80">{t('wizExitD')}</p>
        <Btn kind="danger" onClick={() => { setExit(false); api.del('/api/addresses/domains/' + dom.id).then(() => { toast(t('wizDropped')); onClose() }) }}>{t('wizExitDrop')}</Btn>
        <Btn kind="primary" onClick={() => { setExit(false); api.post(`/api/addresses/domains/${dom.id}/wizard`, { action: 'draft' }).then(() => { toast(t('wizSaved')); onClose() }).catch(() => onClose()) }}>{t('wizExitSave')}</Btn>
        <Btn onClick={() => setExit(false)}>{t('cancel')}</Btn>
      </Sheet>
    </Sheet>
  )
}
