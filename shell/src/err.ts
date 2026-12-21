import { t } from './i18n'
import { dict } from './i18n'
const MAP: Record<string, string> = {
  invalid_credentials: 'invalidCredentials', address_taken: 'addressTaken', invalid_local_part: 'invalidLocal', invalid_domain: 'invalidDomain',
  address_limit: 'addrLimit', rate_limited: 'rateLimited', invalid_secret: 'invalidSecret', invalid_uri: 'invalidUri', invalid_code: 'totpBadCode',
  pending_expired: 'totpPendingExpired', not_found: 'error', name_required: 'nameRequired', sending_not_configured: 'sendingNotConfigured',
  empty_body: 'emptyBody', invalid_recipient: 'invalidRecipient', invalid_email: 'invalidRecipient', invalid_sender: 'invalidSender',
  domain_not_ready: 'errDomainNotReady', forbidden: 'forbidden', device_limit: 'deviceLimit', suspended_share: 'suspendedShare',
  session_locked: 'lockTitle', send_failed: 'sendFailed', domain_not_sending: 'domainNotSending', db_error: 'dbErrGeneric',
  weak_password: 'weakPassword', invalid_username: 'invalidUsername', totp_enabled: 'totpEnabled', totp_not_enabled: 'totpNotEnabled',
  folder_limit: 'folderLimit', vault_limit: 'vaultLimit',
}
/** The web panel's own words for an API error. */
export function err(e: any): string {
  const code = e?.code ?? e?.message ?? 'error'
  if (code === 'offline') return t('networkError') !== 'networkError' ? t('networkError') : 'Offline'
  const key = MAP[code]
  const detail = e?.data?.detail ? String(e.data.detail) : ''
  if (key && dict.en[key]) {
    if (code === 'send_failed') return t(key) + (detail ? ' — ' + detail.slice(0, 140) : '')
    if (code === 'domain_not_sending') return t(key) + (detail ? ' (' + detail.slice(0, 100) + ')' : '')
    return t(key)
  }
  return t('error') + (detail ? ' — ' + detail : '')
}
