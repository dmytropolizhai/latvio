import { afterEach, expect, it, vi } from 'vitest'
import { getJson } from './http.ts'

const URL_ = new URL('https://example.com/words')
const never = () => new AbortController().signal

function answer(status: number, body: string) {
  vi.stubGlobal('fetch', async () => new Response(body, { status }))
}

/** Accepts the request and then stays silent, like a stalled connection. */
function stall() {
  vi.stubGlobal(
    'fetch',
    (_url: URL, { signal }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason)),
      ),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('tells apart an answer, nothing there and a failure', async () => {
  answer(200, '{"a":1}')
  expect(await getJson(URL_, never())).toEqual({ a: 1 })
  answer(404, '')
  expect(await getJson(URL_, never())).toBeNull()
  answer(429, '')
  await expect(getJson(URL_, never())).rejects.toMatchObject({ kind: 'quota' })
  answer(200, '<html>')
  await expect(getJson(URL_, never())).rejects.toMatchObject({ kind: 'service' })
})

it('gives up on a connection that never answers', async () => {
  vi.useFakeTimers()
  stall()
  const request = expect(getJson(URL_, never())).rejects.toMatchObject({ kind: 'network' })
  await vi.advanceTimersByTimeAsync(20_000)
  await request
})

it('passes on that the lookup was cancelled', async () => {
  stall()
  const controller = new AbortController()
  const request = expect(getJson(URL_, controller.signal)).rejects.toMatchObject({
    name: 'AbortError',
  })
  controller.abort()
  await request
})
