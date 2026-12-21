import { useMemo, useState, type ReactNode } from 'react'
import { Copy01Icon, Search01Icon, ArrowDown01Icon, GithubIcon, Rocket01Icon, CloudServerIcon, Mail01Icon, LockPasswordIcon, Pdf01Icon, Globe02Icon, Wrench01Icon, InboxIcon, SmartPhone01Icon, LicenseIcon, CodeIcon } from '@hugeicons/core-free-icons'
import BorderGlow from '@/components/farsify/border-glow'
import { native } from '../native'
import logo from '../img/logo.png'
import { t } from '../i18n'
import { useStore } from '../store'
import { Field, Icon, copyText, lang, num, useTheme } from '../ui'
import { Bar } from './About'

const Code = ({ c }: { c: string }) => (
  <button onClick={() => copyText(c)} className="flex w-full items-center gap-2 rounded-[12px] bg-[var(--surface-2)] px-3 py-2.5 text-start font-mono text-[12px]" dir="ltr"><span className="min-w-0 flex-1 break-all">{c}</span><Icon i={Copy01Icon} className="size-4 shrink-0 opacity-60" /></button>
)
const Step = ({ n, a, b }: { n: number; a: string; b?: string }) => (
  <div className="flex gap-3 py-1.5"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[12px] font-bold text-[var(--accent)]">{num(n)}</span><div className="text-[13.5px] leading-7">{a}{b && <div className="text-[12.5px] text-[var(--muted)]">{b}</div>}</div></div>
)
function Fold({ q, children }: { q: string; children: ReactNode }) {
  const [o, setO] = useState(false)
  return (
    <div className="border-b border-[var(--line)] last:border-0">
      <button className="flex w-full items-center gap-2 py-3 text-start text-[14px] font-medium" onClick={() => setO(!o)}><span className="flex-1">{q}</span><Icon i={ArrowDown01Icon} className={`size-4 transition-transform ${o ? 'rotate-180' : ''}`} /></button>
      {o && <div className="flex flex-col gap-2 pb-3 text-[13px] leading-7 text-[var(--muted)]">{children}</div>}
    </div>
  )
}

export function HelpPage() {
  const S = useStore()
  const fa = lang() === 'fa'
  const [q, setQ] = useState('')
  const temp = useMemo(() => { const p = 'abcdefghjkmnpqrstuvwxyz23456789'; return 'Cm-' + Array.from({ length: 10 }, () => p[Math.floor(Math.random() * p.length)]).join('') }, [])
  const secs: { k: string; title: string; body: ReactNode; icon?: any }[] = [
    { k: 'install', icon: Rocket01Icon, title: t('installTitle'), body: <>
      <Code c="git clone https://github.com/Erfan-8910/CMail.git" /><Code c="cd CMail && bash deploy.sh" />
      <p className="text-[12.5px] text-[var(--muted)]">{fa ? 'یا مرحله‌به‌مرحله:' : 'Or step by step:'}</p>
      {['npm install', 'npx wrangler login', 'npx wrangler d1 create cmail-db', 'npx wrangler d1 migrations apply cmail-db --remote', 'npx wrangler secret put APP_SECRET', 'npx wrangler deploy'].map((c) => <Code key={c} c={c} />)}
    </> },
    { k: 'routing', icon: Mail01Icon, title: 'Email Routing', body: <>
      <Step n={1} a={fa ? 'در داشبورد Cloudflare دامنه را باز کن و به Email Routing برو.' : 'Open your domain in the Cloudflare dashboard, go to Email Routing.'} b={fa ? 'اگر اولین بار است، Cloudflare خودش رکوردهای MX و SPF را اضافه می‌کند.' : 'If this is the first time, Cloudflare adds the MX and SPF records for you.'} />
      <Step n={2} a={fa ? 'Catch-all address → Edit → Action: «Send to a Worker»' : 'Catch-all address → Edit → Action: "Send to a Worker"'} b={fa ? 'Worker به نام cmail را انتخاب کن و ذخیره کن.' : 'Pick the cmail worker and save.'} />
      <Step n={3} a={fa ? 'برای ارجاع (Forwarding)، آدرس مقصد را در بخش Destination addresses تأیید کن.' : 'For forwarding, verify the destination in Destination addresses.'} />
    </> },
    { k: 'access', icon: LockPasswordIcon, title: (fa ? 'ورود و بازیابی دسترسی' : 'Sign-in & recovery'), body: <>
      <p className="text-[13px] leading-7 text-[var(--muted)]">{fa ? 'پنل تک‌کاربره است: در اولین باز شدن، نام کاربری و رمز خودت را می‌سازی و از آن به بعد همان‌ها کلید ورودند. اگر نام کاربری را از تنظیمات ← امنیت غیرفعال کنی، ورود فقط با رمز انجام می‌شود.' : 'The panel is single-user: on the very first open you choose a username and password, and from then on they are the only key. Disable the username in Settings → Security and the password alone is enough to sign in.'}</p>
      <Fold q={fa ? 'رمز یا نام کاربری‌ام را فراموش کرده‌ام' : 'I forgot my password or username'}>
        <p>{fa ? 'رمزها هش‌شده ذخیره می‌شوند و قابل خواندن نیستند، اما با دو دستور ساده در Console دیتابیس، دسترسی‌ات را برمی‌گردانی:' : 'Passwords are stored hashed and can never be read back — but two simple statements in the database Console restore your access:'}</p>
        <Step n={1} a={fa ? 'در داشبورد Cloudflare به مسیر Storage & Databases → D1 برو و دیتابیس cmail-db را باز کن.' : 'In the Cloudflare dashboard go to Storage & Databases → D1 and open the cmail-db database.'} b={fa ? 'از تب Console استفاده کن.' : 'Use the Console tab.'} />
        <Step n={2} a={fa ? 'برای پیدا کردن نام کاربری:' : 'To find your username:'} /><Code c="SELECT username FROM users;" />
        <Step n={3} a={fa ? 'برای ریست رمز، در پنل کلاسیک ← راهنما یک دستور آماده با رمز موقت ساخته می‌شود. رمز موقت پیشنهادی همین لحظه:' : 'To reset the password, the classic panel’s Guide builds a ready statement with a temporary password. A fresh temporary password:'} /><Code c={temp} />
        <Step n={4} a={fa ? 'وارد شو و بلافاصله از تنظیمات ← امنیت، رمز را عوض کن.' : 'Sign in and immediately change the password in Settings → Security.'} b={fa ? 'هیچ ایمیلی حذف نمی‌شود؛ این دستور فقط رمز را عوض می‌کند.' : 'No mail is touched; the statement only replaces the password.'} />
        <p className="text-[var(--danger)]">{fa ? 'هشدار: هیچ‌وقت DELETE FROM users نزن — با حذف کاربر، همه صندوق‌ها و ایمیل‌های آن هم پاک می‌شوند.' : 'Warning: never run DELETE FROM users — deleting the user wipes all of their inboxes and mail.'}</p>
      </Fold>
    </> },
    { k: 'inbox', icon: InboxIcon, title: (fa ? 'صندوق و مدیریت نامه‌ها' : 'Inbox & mail management'), body: <>
      <Step n={1} a={fa ? 'روی هر نامه انگشت را نگه دار تا حالت انتخاب گروهی باز شود: حذف، انتقال به پوشه، خوانده‌شده و انتخاب همه.' : 'Long-press any letter to start multi-select: delete, move to folder, mark read, select all.'} />
      <Step n={2} a={fa ? 'ردیف را به سمت شروع خط بکش تا حذف شود (با امکان برگرداندن)، به سمت دیگر تا خوانده/نخوانده شود.' : 'Swipe a row toward the start of the line to delete (with undo), the other way to toggle read.'} />
      <Step n={3} a={fa ? 'منوی کنار صفحه (☰) همه‌ی صندوق‌ها، پوشه‌ها، گاوصندوق 2FA، دامنه‌ها و تنظیمات را دارد — درست مثل نسخه‌ی وب.' : 'The side menu (☰) holds every box, folder, the 2FA vault, domains and settings — just like the web panel.'} />
    </> },
    { k: 'pdf', icon: Pdf01Icon, title: (fa ? 'خروجی PDF رسمی' : 'Official PDF export'), body: <p className="text-[13px] leading-7 text-[var(--muted)]">{fa ? 'هر نامه — دریافتی یا ارسالی — به همان سند رسمی نسخه‌ی وب تبدیل می‌شود: سربرگ Cmail، مهر رسمی با تاریخ، جدول جزئیات (فرستنده، گیرنده، صندوق، نوع، حجم، مسیر و SPF/DKIM/DMARC)، خود نامه، پیوست‌ها و یادداشت. از منوی ⋮ نامه «خروجی PDF» را بزن؛ پنجره‌ی چاپ اندروید باز می‌شود و «ذخیره به‌صورت PDF» همان‌جاست.' : 'Every letter — received or sent — becomes the very same formal document as on the web: the Cmail letterhead, a dated seal, the details table (sender, recipient, mailbox, type, size, route and SPF/DKIM/DMARC), the body, attachments and note. Tap “PDF export” in the letter’s ⋮ menu; Android’s print dialog opens with “Save as PDF”.'}</p> },
    { k: 'domains', icon: Globe02Icon, title: (fa ? 'دامنه‌ها و عیب‌یابی' : 'Domains & troubleshooting'), body: <p className="text-[13px] leading-7 text-[var(--muted)]">{fa ? 'دکمه‌ی «جزئیات» روی هر کارت دامنه یک پرونده‌ی کامل باز می‌کند: آمار دامنه، وضعیت زنده‌ی DNS (MX و SPF)، فهرست عیب‌یابی با راه‌حل هر مشکل و جدول رکوردهای صحیح. ویزارد اتصال هم اگر وسط کار خارج شوی، همان آدرس تأیید قبلی را نگه می‌دارد.' : 'Each domain card’s “Details” opens a full dossier: numbers, live DNS (MX and SPF), a troubleshooting list with fixes and the exact records to compare. The connect wizard keeps your verification address if you leave mid-way.'}</p> },
    { k: 'trouble', icon: Wrench01Icon, title: (fa ? 'رفع اشکال' : 'Troubleshooting'), body: <>
      <Fold q={fa ? 'ایمیل‌ها نمی‌آیند!' : 'Emails are not arriving!'}><p>{fa ? '۱) وضعیت Email Routing را در داشبورد چک کن (باید Active باشد) ۲) Catch-all حتماً روی Send to Worker باشد ۳) لاگ زنده را با دستور زیر ببین' : '1) Check Email Routing status (must be Active) 2) Catch-all must be Send to Worker 3) Live logs with:'}</p><Code c="npx wrangler tail" /></Fold>
      <Fold q={fa ? 'ایمیل ارسال نمی‌شود' : 'Outgoing mail fails'}><p>{fa ? 'در تنظیمات ← ارسال ایمیل، سرویس (Brevo/Resend) و کلید API را چک کن؛ دامنه فرستنده باید در آن سرویس تأیید شده باشد. با «ارسال ایمیل تست» امتحان کن.' : 'In Settings → Outgoing mail, check the provider and API key; the sender domain must be verified there. Use the test send.'}</p></Fold>
      <Fold q={fa ? 'وردکر نمی‌تواند دیپلوی کند' : 'Wrangler fails to deploy'}><p>{fa ? 'npx wrangler login را دوباره اجرا کن؛ مطمئن شو database_id در wrangler.jsonc درست است و مایگریشن‌ها روی remote اجرا شده‌اند:' : 'Run npx wrangler login again; check database_id in wrangler.jsonc and apply migrations remotely:'}</p><Code c="npm run db:migrate:remote" /></Fold>
      <Fold q={fa ? 'چطور چند دامنه داشته باشم؟' : 'How to use multiple domains?'}><p>{fa ? 'هر دامنه را در Cloudflare فعال کن، بعد در بخش «دامنه‌ها» اضافه‌اش کن و Catch-all همان دامنه را به همین Worker وصل کن.' : 'Enable each domain in Cloudflare, add it under Domains, and point its Catch-all to this worker.'}</p></Fold>
    </> },
  ]
  const shown = secs.filter((s) => !q || s.title.toLowerCase().includes(q.toLowerCase()) || s.k.includes(q.toLowerCase()))
  const { dark } = useTheme()
  const V = S.version || '3.3.3'
  const go = (k: string) => document.getElementById('h-' + k)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const facts: [any, string, string][] = [
    [Rocket01Icon, fa ? 'نسخه‌ی پنل' : 'Panel', 'v' + num(V)],
    [SmartPhone01Icon, fa ? 'نسخه‌ی اپ' : 'App', 'v' + num(native.state().version || '1.3.0')],
    [CloudServerIcon, fa ? 'میزبان' : 'Runs on', 'Cloudflare'],
    [LicenseIcon, fa ? 'مجوز' : 'License', 'GPL-3.0'],
  ]
  return (
    <div className="flex h-full flex-col">
      <Bar title={t('helpTitle')} back={() => S.go('mail')} />
      <div className="scroll flex-1 overflow-y-auto px-4 pb-36">
        <BorderGlow borderRadius={28} glowColor="145 70 55" colors={['#2fbf71', '#38e1b0', '#7fd8ff']} backgroundColor={dark ? '#121719' : '#ffffff'} animated>
          <div className="help-hero relative overflow-hidden px-5 pt-6 pb-5">
            <div className="flex items-center gap-4">
              <img src={logo} alt="" className="size-[72px] drop-shadow-[0_12px_28px_rgba(47,191,113,.45)]" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold tracking-widest text-[var(--accent)] uppercase">{fa ? 'راهنمای کامل' : 'The complete guide'}</div>
                <h3 className="text-[24px] leading-tight font-black">Cmail</h3>
                <p className="text-[12.5px] leading-6 text-[var(--muted)]">{fa ? 'از راه‌اندازی روی Cloudflare تا PDF رسمی و رفع اشکال.' : 'From deploying on Cloudflare to the official PDF and fixes.'}</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {facts.map(([ic, k, v]) => <div key={k} className="rounded-[14px] bg-[var(--surface-2)] px-1 py-2.5 text-center"><Icon i={ic} className="mx-auto size-[18px] text-[var(--accent)]" /><div className="pt-1 text-[10.5px] text-[var(--muted)]">{k}</div><b className="block truncate text-[11.5px]" dir="ltr">{v}</b></div>)}
            </div>
          </div>
        </BorderGlow>

        <section className="g-card maker mt-3 flex items-center gap-3.5 rounded-[22px] p-4">
          <span className="maker-av flex size-14 shrink-0 items-center justify-center rounded-[18px] text-[26px] font-black text-white">E</span>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-[var(--muted)]">{fa ? 'سازنده' : 'Made by'}</div>
            <b className="text-[17px]">Erfan</b> <span className="text-[12px] text-[var(--muted)]" dir="ltr">@Erfan-8910</span>
            <p className="text-[12px] leading-5 text-[var(--muted)]">{fa ? 'طراح و توسعه‌دهنده‌ی پنل، API، استودیوی چاپ و این اپ.' : 'Designer and developer of the panel, the API, the print studio and this app.'}</p>
          </div>
        </section>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <button className="g-card g-item flex flex-col items-center gap-1 rounded-[18px] py-3 text-[12px]" onClick={() => native.external('https://github.com/Erfan-8910/CMail')}><Icon i={GithubIcon} className="size-5" />{fa ? 'سورس پنل' : 'Panel source'}</button>
          <button className="g-card g-item flex flex-col items-center gap-1 rounded-[18px] py-3 text-[12px]" onClick={() => native.external('https://github.com/Erfan-8910/Cmail/releases')}><Icon i={Rocket01Icon} className="size-5" />{fa ? 'نسخه‌ها' : 'Releases'}</button>
          <button className="g-card g-item flex flex-col items-center gap-1 rounded-[18px] py-3 text-[12px]" onClick={() => native.external('https://github.com/Erfan-8910')}><Icon i={CodeIcon} className="size-5" />{fa ? 'پروژه‌ها' : 'Projects'}</button>
        </div>

        <div className="mt-4"><Field value={q} onChange={setQ} placeholder={t('helpSearchPh')} start={<Icon i={Search01Icon} className="size-4" />} /></div>
        {!q && <div className="scroll -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">{secs.map((s) => <button key={s.k} className="g-chip" onClick={() => go(s.k)}>{s.icon && <Icon i={s.icon} className="size-4" />}{s.title}</button>)}</div>}
        {shown.map((s, n) => (
          <section id={'h-' + s.k} key={s.k} className="g-card mt-3 flex scroll-mt-3 flex-col gap-2 rounded-[22px] p-4">
            <div className="flex items-center gap-3 pb-1">
              <span className="help-ic flex size-10 shrink-0 items-center justify-center rounded-[13px]"><Icon i={s.icon} className="size-5" /></span>
              <div><div className="text-[11px] font-bold text-[var(--muted)]">{fa ? 'بخش ' : 'Part '}{num(n + 1)}</div><h3 className="text-[16px] font-bold">{s.title}</h3></div>
            </div>
            {s.body}
          </section>
        ))}
        <p className="pt-6 text-center text-[12px] text-[var(--muted)]">Cmail · {fa ? 'ساخته‌شده با ♥ توسط عرفان' : 'made with ♥ by Erfan'}</p>
      </div>
    </div>
  )
}
