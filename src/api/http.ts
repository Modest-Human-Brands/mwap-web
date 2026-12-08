import { FetchError, ofetch } from 'ofetch'
import { config } from '@/config'

export interface FieldError {
  field: string
  message: string
  code: string
}

/** Nitro error shape: { statusCode, statusMessage, message, data?: { errors } }. */
export class ApiError extends Error {
  readonly status: number
  readonly errors: FieldError[]

  constructor(status: number, message: string, errors: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: Record<string, string | number | undefined>
  body?: unknown
  /** Sends x-api-key, x-org-id and x-user-id: every site call but a preview needs them. */
  access?: boolean
  /** Replaces the default headers, e.g. to check a key that has not been saved yet. */
  headers?: Record<string, string>
  signal?: AbortSignal
}

/**
 * The app's one HTTP client. ofetch serialises JSON bodies, builds the query string, reads JSON
 * answers and throws FetchError on a non-2xx status (mapped to ApiError in `request`). Its
 * default retry stays: one retry for GET/HEAD only, never for writes.
 */
export const http = ofetch.create({
  timeout: 60_000,
  onRequestError({ error }) {
    // No answer at all: callers get the platform error (AbortError, TypeError) as before.
    throw error
  },
})

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const query = Object.fromEntries(
    Object.entries(opts.query ?? {}).filter(([, value]) => value !== undefined && value !== ''),
  )

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (opts.access) {
    headers['x-api-key'] = config.apiKey
    headers['x-org-id'] = config.orgId
    if (config.userId) headers['x-user-id'] = config.userId
  }
  Object.assign(headers, opts.headers)

  try {
    const payload = await http<T>(`${config.apiBaseUrl}/api${path}`, {
      method: opts.method ?? 'GET',
      query,
      headers,
      body: opts.body as Record<string, unknown> | undefined,
      signal: opts.signal,
      responseType: 'json',
    })
    // DELETE answers 204 with no body.
    return (payload ?? null) as T
  } catch (error) {
    if (!(error instanceof FetchError) || !error.response) throw error
    const err = (error.data && typeof error.data === 'object' ? error.data : {}) as {
      message?: string
      data?: { errors?: FieldError[] }
    }
    throw new ApiError(
      error.response.status,
      err.message ?? error.response.statusText,
      err.data?.errors ?? [],
    )
  }
}