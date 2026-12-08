import type { Access } from '@/domain/access'

import { ApiError, request } from './http'

/** Who the service says is calling: the answer of `GET /api/access`, the same in every service. */
export interface Profile {
  organization: { id: string; slug: string }
  /** The Organization Member; `userId` is the Notion User page it links to. */
  member: { id: string; userId: string | null; name: string | null; role: string | null }
  role: 'client' | 'team'
  sites: number
}

/**
 * Checks the typed details against the service before they are saved, with the typed key, organisation and
 * member rather than the configured ones. Resolves with who the service says is calling, otherwise throws an ApiError.
 * The service checks the key first (401), then the IDs (400), the organisation (404) and the membership (403).
 */
export async function verifyAccess(access: Access, signal?: AbortSignal): Promise<Profile> {
  try {
    return await request<Profile>('/access', {
      headers: {
        'x-api-key': access.apiKey.trim(),
        'x-org-id': access.organizationId.trim(),
        'x-user-id': access.userId.trim(),
      },
      signal,
    })
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401)
        throw new ApiError(401, 'The service rejected this API key. Check it and try again.')
      if (error.status === 400 || error.status === 404) {
        const field = error.errors[0]?.field
        throw new ApiError(
          error.status,
          field === 'x-user-id'
            ? 'The service did not accept this member ID. Check it.'
            : 'The service did not find this organization. Check its ID.',
        )
      }
    }
    throw error
  }
}