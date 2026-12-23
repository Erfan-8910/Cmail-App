// Cmail's API, same origin: the app is served from the panel's own host, so the session cookie rides every call.
export class ApiError extends Error {
  code: string
  status: number
  data: any
  constructor(code: string, status: number, data: any) { super(code); this.code = code; this.status = status; this.data = data }
}

async function call(method: string, path: string, body?: unknown) {
  let res: Response
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('offline', 0, null)
  }
  let data: any = null
  try { data = await res.json() } catch { data = null }
  if (data && data.ok && data.suspended === true && path.startsWith('/api/emails')) window.dispatchEvent(new CustomEvent('cmail:share-frozen'))
  if (!res.ok || (data && data.ok === false)) {
    const code = data?.error ?? `http_${res.status}`
    if (res.status === 401 && code !== 'invalid_credentials' && code !== 'invalid_code' && code !== 'pending_expired') window.dispatchEvent(new CustomEvent('cmail:signedout'))
    // a guest whose share was suspended: the worker refuses with suspended_share — the winter room rises at once
    if (code === 'suspended_share') window.dispatchEvent(new CustomEvent('cmail:share-frozen'))
    throw new ApiError(code, res.status, data)
  }
  return data
}

/** A POST whose upload can be watched: onProgress(sent, total) while the body leaves the phone. */
function upload(path: string, body: unknown, onProgress: (sent: number, total: number) => void) {
  return new Promise<any>((resolve, reject) => {
    const x = new XMLHttpRequest()
    x.open('POST', path)
    x.withCredentials = true
    x.setRequestHeader('Content-Type', 'application/json'); x.setRequestHeader('Accept', 'application/json')
    x.upload.onprogress = (e) => onProgress(e.loaded, e.lengthComputable ? e.total : e.loaded)
    x.upload.onload = () => onProgress(1, 1)
    x.onerror = () => reject(new ApiError('offline', 0, null))
    x.ontimeout = () => reject(new ApiError('offline', 0, null))
    x.onload = () => {
      let data: any = null
      try { data = JSON.parse(x.responseText) } catch { data = null }
      if (x.status < 200 || x.status >= 300 || (data && data.ok === false)) {
        const code = data?.error ?? `http_${x.status}`
        if (x.status === 401) window.dispatchEvent(new CustomEvent('cmail:signedout'))
        reject(new ApiError(code, x.status, data)); return
      }
      resolve(data)
    }
    x.send(JSON.stringify(body))
  })
}

export const api = {
  upload,
  get: (p: string) => call('GET', p),
  post: (p: string, b: unknown = {}) => call('POST', p, b),
  put: (p: string, b: unknown = {}) => call('PUT', p, b),
  patch: (p: string, b: unknown = {}) => call('PATCH', p, b),
  del: (p: string) => call('DELETE', p),
}

export type Email = {
  id: string; address_id: string; from_name: string | null; from_addr: string; to_addr: string; subject: string | null
  preview: string | null; size: number; is_read: number; starred: number; has_note: number; received_at: number
  folder_id: string | null; direction?: string; has_att?: number; address: string; address_label?: string | null
  text_body?: string | null; html_body?: string | null; cc?: string | null
}
export type Address = { id: string; address: string; label: string | null; kind: string; expires_at: number | null; created_at: number; last_mail_at: number | null; domain: string; unread: number; total: number; notes?: string; forward_to?: string | null }
export type Folder = { id: string; name: string; color?: string; icon?: string; count?: number; unread?: number; sort_from?: string | null; address_id: string }
export type Attachment = { id: string; filename: string; content_type: string; size: number; content_id?: string | null; available?: number }
export type Note = { body: string; color: string; pinned: number; updated_at: number } | null
export type User = { id: string; username: string; role: string; display_name?: string; totp_enabled?: number; share?: any }
export type Domain = { id: string; name: string; label: string | null; active?: number; catch_all?: number; status?: string; stage?: number; address_count?: number }
export type Totp = { id: string; name: string; issuer: string | null; digits: number; period: number; color?: string; code: string | null; remaining: number; address_id?: string | null }

/** What the server's error codes mean, in both languages. */
export function errText(code: string, T: (fa: string, en: string, zh?: string) => string): string {
  const m: Record<string, [string, string]> = {
    offline: ['به پنل وصل نشد. اینترنت را چک کن.', 'Could not reach the panel. Check your connection.'],
    invalid_credentials: ['نام کاربری یا رمز اشتباه است.', 'Wrong username or password.'],
    invalid_code: ['کد درست نیست.', 'That code is not right.'],
    pending_expired: ['زمان ورود تمام شد؛ دوباره وارد شو.', 'The sign-in timed out. Try again.'],
    rate_limited: ['تلاش زیاد بود؛ چند دقیقه صبر کن.', 'Too many tries. Wait a few minutes.'],
    weak_password: ['رمز حداقل ۸ کاراکتر، با حرف و عدد.', 'Password needs 8+ characters with a letter and a digit.'],
    invalid_username: ['نام کاربری: ۳ تا ۳۲ حرف انگلیسی، عدد، _ . -', 'Username: 3–32 letters, digits, _ . -'],
    already_setup: ['راه‌اندازی قبلاً انجام شده.', 'Already set up.'],
    tables_missing: ['اول جدول‌ها را بساز.', 'Create the tables first.'],
    invalid_domain: ['دامنه درست نیست.', 'That domain is not valid.'],
    domain_exists: ['این دامنه قبلاً اضافه شده.', 'That domain is already added.'],
    domain_not_ready: ['دامنه هنوز تأیید نشده.', 'That domain is not verified yet.'],
    invalid_local_part: ['بخش قبل از @ درست نیست.', 'The part before @ is not valid.'],
    address_limit: ['به سقف تعداد آدرس رسیدی.', 'You reached the address limit.'],
    address_taken: ['این آدرس قبلاً ساخته شده.', 'That address is taken.'],
    invalid_recipient: ['آدرس گیرنده درست نیست.', 'The recipient address is not valid.'],
    empty_body: ['متن نامه خالی است.', 'The message is empty.'],
    invalid_sender: ['فرستنده را انتخاب کن.', 'Pick a sender.'],
    sending_not_configured: ['ارسال هنوز تنظیم نشده. از پنل کلاسیک ← تنظیمات ← ارسال، سرویس ارسال را وصل کن.', 'Sending is not set up yet. Connect a sending service in the classic panel → Settings → Sending.'],
    domain_not_sending: ['این دامنه سرویس ارسال ندارد.', 'This domain has no sending service.'],
    attachment_too_big: ['پیوست‌ها بیش از ۲۰ مگابایت است.', 'Attachments exceed 20 MB.'],
    forbidden: ['اجازه‌ی این کار را نداری.', 'You are not allowed to do that.'],
    session_locked: ['نشست قفل است.', 'The session is locked.'],
    not_found: ['پیدا نشد.', 'Not found.'],
    device_limit: ['سقف دستگاه‌های این دسترسی پر است — یکی از دستگاه‌های قبلی باید خارج شود.', 'This credential has hit its device cap — one of the signed-in devices must leave first.'],
    suspended_share: ['این دسترسی اشتراکی موقتاً معلق است.', 'This shared access is suspended for now.'],
  }
  const v = m[code]
  return v ? T(v[0], v[1]) : T('خطا: ', 'Error: ') + code
}
