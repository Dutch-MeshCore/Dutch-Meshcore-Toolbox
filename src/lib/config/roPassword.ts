// Read-only login password (`ro.password`, v1.19+). Pure helpers so the hook and
// the tests share them. Firmware side: CommonCLI.cpp, NodePrefs::ro_password[16].

/** char ro_password[16] holds 15 characters plus the terminator. */
export const RO_PASSWORD_MAX_LENGTH = 15

/**
 * The write command. A blank field sends the bare `set ro.password`, which the
 * firmware takes as "clear it" and so turns read-only logins off.
 */
export function roPasswordSetCommand(value: string): string {
  return value.trim() ? `set ro.password ${value}` : 'set ro.password'
}

/**
 * The firmware's own message when a `set` was refused (for example "Error, must
 * differ from admin and guest passwords"), or null when it was accepted.
 */
export function setReplyError(reply: string | null | undefined): string | null {
  const r = (reply ?? '').trim()
  return /^(Error|ERR)\b/i.test(r) ? r : null
}
