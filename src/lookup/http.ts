import { CapacitorHttp, type HttpResponse } from '@capacitor/core'
import { LookupError } from './types.ts'

const PAGE_TIMEOUT_MS = 15_000

/** False for 404; throws for any other unsuccessful status. */
function isFound(status: number, url: URL): boolean {
  if (status === 404) return false
  if (status === 429) {
    throw new LookupError('quota', `${url.hostname} rate limit reached`)
  }
  if (status < 200 || status >= 300) {
    throw new LookupError('service', `${url.hostname} answered ${status}`)
  }
  return true
}

/**
 * Fetches JSON, mapping transport failures to `LookupError`.
 * Returns `null` for 404 so callers can treat "not there" as a normal answer.
 */
export async function getJson<T>(url: URL, signal: AbortSignal): Promise<T | null> {
  let response: Response
  try {
    response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  } catch (error) {
    if (signal.aborted) throw error
    throw new LookupError('network', `Could not reach ${url.hostname}`)
  }

  if (!isFound(response.status, url)) return null

  try {
    return (await response.json()) as T
  } catch {
    throw new LookupError('service', `${url.hostname} sent an unreadable answer`)
  }
}

/**
 * Fetches a web page through Capacitor, which on Android goes around the
 * WebView's CORS rules. It can't be cancelled, so an aborted request is only
 * discarded once it finishes. Returns `null` for 404.
 */
export async function getPage(url: URL, signal: AbortSignal): Promise<string | null> {
  let response: HttpResponse
  try {
    response = await CapacitorHttp.get({
      url: url.href,
      responseType: 'text',
      connectTimeout: PAGE_TIMEOUT_MS,
      readTimeout: PAGE_TIMEOUT_MS,
    })
  } catch {
    signal.throwIfAborted()
    throw new LookupError('network', `Could not reach ${url.hostname}`)
  }
  signal.throwIfAborted()

  return isFound(response.status, url) ? String(response.data) : null
}
