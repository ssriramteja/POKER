import { BlobPreconditionFailedError, get, head, put } from '@vercel/blob'
import { check, Problem, type Room } from '../src/game.js'

const local = new Map<string, Room>()
const deployed = !!process.env.VERCEL
const stored = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
export const persistent = stored || !deployed

export async function transact(id: string, change: (current?: Room) => Room) {
  check(persistent, 'This preview needs a private Vercel Blob store for shared sessions. The demo runs locally.', 503)
  if (!stored) {
    const next = change(local.get(id))
    local.set(id, next)
    return next
  }
  const path = 'rooms/' + id + '.json'
  // Always read the origin. Concurrent voters can race across separate instances.
  for (let attempt = 0; attempt < 8; attempt++) {
    // Compression can change the response ETag. For retries, pin the canonical
    // storage ETag *before* reading, so an intervening write still fails safely.
    const pinned = attempt ? (await head(path)).etag : undefined
    const blob = await get(path, {access:'private', useCache:false, headers:{'accept-encoding':'identity'}})
    const current: Room | undefined = blob?.stream ? await new Response(blob.stream).json() : undefined
    const next = change(current)
    if (next === current) return next
    const etag = pinned ?? blob?.blob.etag
    check(!blob || etag, 'Room version unavailable. Try again.', 503)
    try {
      await put(path, JSON.stringify(next), {
        access:'private', contentType:'application/json', addRandomSuffix:false,
        allowOverwrite: !!blob, ifMatch:etag, ttlDays:7,
      })
      return next
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError)) throw error
      await new Promise(resolve => setTimeout(resolve, 30 + Math.random() * (attempt + 1) * 75))
    }
  }
  throw new Problem('The session changed while saving. Please try again.', 409)
}
