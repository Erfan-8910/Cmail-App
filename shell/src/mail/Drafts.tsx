import { useEffect, useState } from 'react'
import { Delete02Icon, PencilEdit02Icon } from '@hugeicons/core-free-icons'
import { Icon, Sheet, T } from '../ui'
import { EmptyState } from './MailPage'
import { listDrafts, deleteDraft, type LocalDraft } from '../drafts'
import { native } from '../native'

export function useDraftCount() {
  const [n, setN] = useState(() => listDrafts().length)
  useEffect(() => { const f = () => setN(listDrafts().length); window.addEventListener('cmail:drafts', f); return () => window.removeEventListener('cmail:drafts', f) }, [])
  return n
}

const ago = (ms: number) => { const d = new Date(ms); try { return d.toLocaleString(document.documentElement.lang || 'fa', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) } catch { return d.toLocaleString() } }

/** The drafts kept on this phone: open one to keep writing, or throw it away. */
export function DraftsSheet({ open, onClose, onUse }: { open: boolean; onClose: () => void; onUse: (d: LocalDraft) => void }) {
  const [l, setL] = useState<LocalDraft[]>([])
  useEffect(() => { if (!open) return; setL(listDrafts()); const f = () => setL(listDrafts()); window.addEventListener('cmail:drafts', f); return () => window.removeEventListener('cmail:drafts', f) }, [open])
  return (
    <Sheet open={open} onClose={onClose} title={T('پیش‌نویس‌ها', 'Drafts', '草稿')}>
      <p className="text-[12px] leading-6 text-[var(--muted)]">{T('فقط روی همین گوشی ذخیره می‌شوند، نه روی سرور.', 'Kept on this phone only, never on the server.', '仅保存在本机，不会上传到服务器。')}</p>
      {!l.length ? <EmptyState icon={PencilEdit02Icon} title={T('پیش‌نویسی نداری', 'No drafts', '暂无草稿')} sub={T('هر نامه‌ای که نیمه‌کاره ببندی اینجا می‌ماند.', 'Anything you close unsent waits here.', '未发送就关闭的邮件会保存在这里。')} /> : l.map((d) => (
        <div key={d.id} className="field-glass flex items-center gap-2 rounded-[18px] px-3 py-2.5">
          <button className="min-w-0 flex-1 text-start" onClick={() => { native.haptic('tick'); onUse(d) }}>
            <span className="block truncate text-[14.5px] font-bold" dir="auto">{d.subject || T('(بدون موضوع)', '(no subject)', '（无主题）')}</span>
            <span className="block truncate text-[12px] text-[var(--muted)]" dir="ltr">{d.to || '—'}</span>
            <span className="block truncate text-[12px] text-[var(--muted)]" dir="auto">{(d.body || '').replace(/\s+/g, ' ').trim().slice(0, 90)}</span>
            <span className="block pt-0.5 text-[11px] text-[var(--muted)] opacity-80">{ago(d.at)}</span>
          </button>
          <button className="g-icon !size-10 text-[var(--danger)]" title={T('حذف', 'Delete', '删除')} onClick={() => { native.haptic('heavy'); deleteDraft(d.id) }}><Icon i={Delete02Icon} className="size-[19px]" /></button>
        </div>
      ))}
    </Sheet>
  )
}
