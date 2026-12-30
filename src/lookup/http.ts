import { LookupError } from './types.ts'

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

  if (response.status === 404) return null
  if (response.status === 429) {
    throw new LookupError('quota', `${url.hostname} rate limit reached`)
  }
  if (!response.ok) {
    throw new LookupError('service', `${url.hostname} answered ${response.status}`)
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new LookupError('service', `${url.hostname} sent an unreadable answer`)
  }
}
