/**
 * Channel names and the MeshCore app.
 *
 * The key of a hashtag channel is calculated from its exact name, so #Test and #test are two channels.
 * RTFM-EV and other apps take a name as typed, with capitals, spaces and symbols. The MeshCore app makes
 * only names of a-z, 0-9 and hyphens.
 */

const APP_NAME = /^#[a-z0-9-]+$/

/** Can the MeshCore app make this channel from its name? A name without a # is a label, so nothing to say. */
export function isAppChannelName(name: string): boolean {
  return !name.startsWith('#') || APP_NAME.test(name)
}

/** The other channel that a name with capitals ends up in when it is typed in the MeshCore app, else ''. */
export function lowercaseChannel(name: string): string {
  const lower = name.toLowerCase()
  return lower !== name && APP_NAME.test(lower) ? lower : ''
}
