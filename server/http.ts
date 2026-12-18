import type { IncomingMessage, ServerResponse } from 'node:http'
import { check, Problem } from '../src/game.js'

export type Request = IncomingMessage & {body?: unknown}
export type Response = ServerResponse
export async function payload<T>(req: Request): Promise<T> {
  check(req.method === 'POST', 'Use POST.', 405)
  check(req.headers['content-type']?.split(';')[0] === 'application/json', 'Expected JSON.', 415)
  if (req.headers.origin) {
    check(new URL(req.headers.origin).host === req.headers.host, 'Invalid origin.', 403)
  }
  let data = req.body
  if (data === undefined) {
    const chunks: Buffer[] = []
    let bytes = 0
    for await (const chunk of req) {
      bytes += chunk.length
      check(bytes <= 65536, 'Request too large.', 413)
      chunks.push(chunk)
    }
    data = Buffer.concat(chunks).toString()
  }
  check(JSON.stringify(data).length <= 131072, 'Request too large.', 413)
  try { if (typeof data === 'string') data = JSON.parse(data) }
  catch { throw new Problem('Invalid JSON.') }
  check(data && typeof data === 'object' && !Array.isArray(data), 'Invalid body.')
  return data as T
}
export function json(res: Response, body: unknown, status = 200) {
  res.writeHead(status, {'Content-Type':'application/json', 'Cache-Control':'private, no-store'})
  res.end(JSON.stringify(body))
}
export function failure(res: Response, error: unknown) {
  if (error instanceof Problem) return json(res, {error:error.message}, error.status)
  console.error('Request failed', error instanceof Error ? error.name : 'Unknown')
  json(res, {error:'Service unavailable. Please try again.'}, 503)
}
