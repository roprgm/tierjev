import { createHmac } from 'node:crypto'
import { ConsoleLogger } from 'chat'

export const CONSUMER_SECRET = 'consumer-secret'
export const silentLogger = new ConsoleLogger('silent')

export type Call = { method: string; path: string; body?: unknown }

// Serves GET /2/tweets/:id from the fixtures and records every request, including reply creation and media uploads.
export function startXStub(fixtures: Record<string, unknown>, port = 0) {
  const calls: Call[] = []
  const server = Bun.serve({
    port,
    async fetch(request) {
      const { pathname } = new URL(request.url)
      const json = request.headers.get('content-type')?.includes('application/json')
      const body = json ? await request.json() : undefined
      calls.push({ method: request.method, path: pathname, body })
      if (pathname.startsWith('/2/media/upload')) {
        return pathname.endsWith('/append')
          ? new Response(null, { status: 204 })
          : Response.json({ data: { id: '777' } })
      }
      if (request.method === 'POST' && pathname === '/2/tweets') {
        return Response.json({ data: { id: '900', text: (body as { text: string }).text } })
      }
      if (/^\/2\/users\/[^/]+\/mentions$/.test(pathname)) {
        return Response.json(fixtures.mentions ?? { data: [] })
      }
      const fixture = fixtures[pathname.match(/^\/2\/tweets\/([^/]+)$/)?.[1] ?? '']
      if (fixture) return Response.json(fixture)
      return Response.json({ errors: [{ title: 'Not Found Error', detail: pathname }] }, { status: 404 })
    },
  })
  return { url: `http://localhost:${server.port}`, calls, stop: () => server.stop(true) }
}

export function signedDelivery(
  event: unknown,
  secret = CONSUMER_SECRET,
  url = 'https://bot.example.com/api/webhooks/x',
) {
  const body = JSON.stringify({ data: event })
  const signature = createHmac('sha256', secret).update(body, 'utf8').digest('base64')
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-twitter-webhooks-signature': `sha256=${signature}` },
    body,
  })
}
