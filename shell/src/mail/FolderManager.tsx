import { useState } from 'react'
import { Delete02Icon } from '@hugeicons/core-free-icons'
import { api, type Folder } from '../api'
import { t } from '../i18n'
import { err } from '../err'
import { useStore, useDebounced } from '../store'
import { Btn, Confirm, Field, Icon, Sheet, num, toast } from '../ui'
import { FOLDER_COLORS } from './MailPage'

const ORDER = ['amber', 'mint', 'sky', 'rose', 'violet']

export function FolderManager({ open, onClose, folders, reload, onDeleted }: { open: boolean; onClose: () => void; folders: Folder[]; reload: () => void; onDeleted: (id: string) => void }) {
  const { cur } = useStore()
  const [name, setName] = useState('')
  const [del, setDel] = useState<Folder | null>(null)
  const create = async () => {
    if (!name.trim()) return
    try { await api.post('/api/mail-folders', { address_id: cur, name: name.trim().slice(0, 40) }); setName(''); reload(); toast(t('saved')) }
    catch (e: any) { toast(e?.code === 'folder_limit' ? t('folderLimit') : err(e)) }
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('folderManage')}>
      <div className="flex items-end gap-2">
        <div className="flex-1"><Field label={t('folderNew')} value={name} onChange={setName} placeholder={t('folderName')} /></div>
        <Btn kind="primary" onClick={create}>{t('create')}</Btn>
      </div>
      <p className="text-xs leading-6 opacity-60">{t('folderRuleHint')}</p>
      {!folders.length ? <p className="text-sm opacity-60">{t('noFolders')}</p> : folders.map((f) => <FolderRow key={f.id} f={f} reload={reload} onDelete={() => setDel(f)} />)}
      <Btn onClick={onClose}>{t('done')}</Btn>
      <Confirm open={!!del} title={t('folderDeleteConfirm')} yes={t('yes')} onNo={() => setDel(null)}
        onYes={async () => { const f = del!; setDel(null); try { await api.del('/api/mail-folders/' + f.id); onDeleted(f.id); reload(); toast(t('deletedN')) } catch (e) { toast(err(e)) } }} />
    </Sheet>
  )
}

function FolderRow({ f, reload, onDelete }: { f: Folder; reload: () => void; onDelete: () => void }) {
  const [name, setName] = useState(f.name)
  const [rule, setRule] = useState(f.sort_from ?? '')
  const [color, setColor] = useState(f.color || 'amber')
  const save = useDebounced((body: any) => api.patch('/api/mail-folders/' + f.id, body).then(reload).catch((e) => toast(err(e))), 600)
  return (
    <div className="card-glass flex flex-col gap-2 rounded-[22px] p-3">
      <div className="flex items-center gap-2">
        <button className="size-7 shrink-0 rounded-full ring-2 ring-white/30 transition-transform active:scale-90" style={{ background: FOLDER_COLORS[color] }}
          onClick={() => { const n = ORDER[(ORDER.indexOf(color) + 1) % ORDER.length]; setColor(n); api.patch('/api/mail-folders/' + f.id, { color: n }).then(reload) }} />
        <input value={name} onChange={(e) => { setName(e.target.value); save({ name: e.target.value.trim() || f.name }) }} className="field-glass h-10 min-w-0 flex-1 rounded-[14px] px-3 font-bold outline-none" />
        <span className="text-xs opacity-60">{num(f.count ?? 0)} {t('acctMails')}</span>
        <button className="p-2 text-[#ff6961]" onClick={onDelete}><Icon i={Delete02Icon} className="size-5" /></button>
      </div>
      <label className="text-[11px] font-bold opacity-60">{t('folderRule')}</label>
      <input dir="ltr" value={rule} placeholder="news, updates, bills…" onChange={(e) => { setRule(e.target.value); save({ sort_from: e.target.value }) }} className="field-glass h-10 rounded-[14px] px-3 text-sm outline-none" />
    </div>
  )
}
