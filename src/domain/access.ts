/**
 * Who this browser connects to MWap as. The details stay in this browser; they are checked against the
 * service before they are saved, and they take priority over runtime and build configuration.
 */
export interface Access {
  /** The Notion page ID of the organization. */
  organizationId: string
  /** The Notion page ID of the caller's Organization Member row. */
  userId: string
  apiKey: string
  /** The Notion User page the member links to, as the service reported it; sites saved before members recorded it as owner. */
  userPageId?: string
}

export const ACCESS_KEY = 'mwap.access'
/** The organizations this browser has connected to, for the top bar's switcher. */
export const ORGANIZATIONS_KEY = 'mwap.organizations'

/** The organization ID and the member ID are Notion page IDs: 32 hex characters, dashes optional. */
export function isNotionPageId(value: string): boolean {
  return /^[\da-f]{32}$/i.test(value.trim().replaceAll('-', ''))
}

/** One spelling of a Notion page ID (lowercase, with dashes); anything else is left as typed. */
export const toUuid = (value: string) =>
  isNotionPageId(value)
    ? value
        .trim()
        .replaceAll('-', '')
        .toLowerCase()
        .replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
    : value

export const emptyAccess = (): Access => ({ organizationId: '', userId: '', apiKey: '' })

const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

export function normalizeAccess(input: Partial<Access> | null | undefined): Access {
  return {
    organizationId: toUuid(clean(input?.organizationId)),
    userId: toUuid(clean(input?.userId)),
    apiKey: clean(input?.apiKey),
    ...(clean(input?.userPageId) && { userPageId: clean(input?.userPageId) }),
  }
}

function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

export function loadAccess(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): Access {
  try {
    const raw = storage?.getItem(ACCESS_KEY)
    return raw ? normalizeAccess(JSON.parse(raw) as Partial<Access>) : emptyAccess()
  } catch {
    return emptyAccess()
  }
}

export function saveAccess(
  access: Access,
  storage: Pick<Storage, 'setItem'> | undefined = safeStorage(),
): void {
  try {
    storage?.setItem(ACCESS_KEY, JSON.stringify(normalizeAccess(access)))
  } catch {
    // Storage is blocked (private window): the details last until the page closes.
  }
}

export function clearAccess(
  storage: Pick<Storage, 'removeItem'> | undefined = safeStorage(),
): void {
  try {
    storage?.removeItem(ACCESS_KEY)
  } catch {
    // Nothing to clear.
  }
}

export type AccessErrors = Partial<Record<keyof Access, string>>

export function accessErrors(access: Access): AccessErrors {
  const errors: AccessErrors = {}
  const org = access.organizationId.trim()
  if (!org) errors.organizationId = 'Enter your organization ID'
  else if (!isNotionPageId(org))
    errors.organizationId = 'Enter a valid organization ID: 32 characters, dashes optional'
  if (!access.userId.trim()) errors.userId = 'Enter your member ID'
  else if (!isNotionPageId(access.userId))
    errors.userId = 'Enter a valid member ID: 32 characters, dashes optional'
  if (!access.apiKey.trim()) errors.apiKey = 'Enter your API key'
  return errors
}

export const isConnected = (access: { userId?: string; apiKey?: string }) =>
  Boolean(access.userId?.trim() && access.apiKey?.trim())

/** Shown wherever the service refuses a change because the site was created by someone else (403). */
export const NOT_OWNER_MESSAGE =
  'This site was created by another user of your organization, so only they can edit or delete it.'

/**
 * Only the member who created a site may change it; a site saved before owners were recorded is open to its organization.
 * `ownerIds` are the member ID and, for sites saved before members were sent, the User page it links to.
 */
export const canChange = (site: { createdBy?: string }, ownerIds: (string | undefined)[]) =>
  !site.createdBy || ownerIds.includes(site.createdBy)

/** Only same-app paths are allowed as a return target after connecting. */
export function safeNext(value: unknown): string {
  return typeof value === 'string' && /^\/(?!\/)/.test(value) && !value.startsWith('/setup')
    ? value
    : '/'
}