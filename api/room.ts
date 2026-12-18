import { createHash, randomUUID } from 'node:crypto'
import { check, createRoom, update, view, type Action, type Draft, type Profile } from '../src/game.js'
import { transact } from '../server/storage.js'
import { payload, json, failure, type Request, type Response } from '../server/http.js'

type ActionRequest = {
  id: string; secret: string; round: number; revision?: number
  action: Action | {type:'create'; name:string; profile:Profile; issues:Draft[]}
}
const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

export default async function handler(req: Request, res: Response) {
  try {
    const body = await payload<ActionRequest>(req)
    const {secret, action, round, revision} = body
    check(action && typeof action.type === 'string', 'Missing action.')
    const id = action.type === 'create' ? randomUUID() : body.id
    check(typeof id === 'string' && validId.test(id) && typeof secret === 'string' && validId.test(secret), 'Invalid session or player ID.')
    const me = createHash('sha256').update(id + ':' + secret).digest('hex')
    const room = await transact(id, current => {
      if (action.type === 'create') {
        check(!current, 'Please try creating a session again.', 409)
        return createRoom(id, me, action.profile, action.name, action.issues)
      }
      check(current?.host, 'Session expired or unavailable.', 404)
      return update(current, me, action, round)
    })
    if (action.type === 'read' && room.revision === revision) return json(res, {unchanged:true})
    json(res, view(room, me))
  } catch (error) { failure(res,error) }
}
