import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { check, jiraKey, Problem, type Draft } from '../src/game.js'
import { payload, json, failure, type Request, type Response } from '../server/http.js'

const api = 'https://api.atlassian.com'
type Site = {id:string; name:string; url:string; scopes:string[]}
type Body = {type:'status'|'connect'|'disconnect'|'import'|'sync'; room?:string; keys?:string[]; site?:string; points?:number}
type Ticket = {key:string; fields:{summary:string; issuetype:{name:string}}}
type Field = {name:string; operations:string[]; schema:{type:string}}

function key() {
  return createHash('sha256').update('rounddeck-jira:' + process.env.JIRA_CLIENT_SECRET).digest()
}
// Keep the short-lived OAuth token in an encrypted browser cookie, outside room state.
function seal(value:string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const data = Buffer.concat([cipher.update(value), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url')
}
function read(req:Request, name:string) {
  try {
    const value = req.headers.cookie?.split(/;\s*/).find(c => c.startsWith(name+'='))?.slice(name.length+1)
    if (!value) return ''
    const data = Buffer.from(value, 'base64url')
    const decipher = createDecipheriv('aes-256-gcm', key(), data.subarray(0,12))
    decipher.setAuthTag(data.subarray(12,28))
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString()
  } catch { return '' }
}
function cookie(name:string, value:string, age:number) {
  const secure = process.env.JIRA_REDIRECT_URI?.startsWith('https:') ? '; Secure' : ''
  return name+'='+value+'; HttpOnly; SameSite=Lax; Path=/api/jira; Max-Age='+age+secure
}
async function jira<T>(token:string, path:string, fields?:Record<string,number>): Promise<T> {
  const response = await fetch(api + path, {
    headers:{ Authorization:'Bearer '+token, Accept:'application/json', 'Content-Type':'application/json' },
    method:fields ? 'PUT' : 'GET', body:fields ? JSON.stringify({fields}) : undefined,
    signal:AbortSignal.timeout(10000),
  })
  if (response.status === 401) throw new Problem('Jira sign-in expired. Connect again.', 401)
  check(response.ok, 'Jira could not '+ (fields ? 'save these points.' : 'load this request.') +' Check your issue keys and permissions.', 422)
  return fields ? undefined as T : response.json()
}
export async function tickets(token:string, site:Site, keys:string[]): Promise<Draft[]> {
  return Promise.all(keys.map(async key => {
    const ticket = await jira<Ticket>(token, '/ex/jira/'+site.id+'/rest/api/3/issue/'+key+'?fields=summary,issuetype')
    const kind = ticket.fields.issuetype.name.toLowerCase()
    return {key:ticket.key, title:ticket.fields.summary, url:site.url+'/browse/'+ticket.key,
      kind: kind === 'bug' ? 'bug' : kind === 'task' ? 'task' : 'story'}
  }))
}
export async function writeEstimate(token:string, site:Site, issue:string, points:number) {
  const path = '/ex/jira/'+site.id+'/rest/api/3/issue/'+issue
  const {fields} = await jira<{fields:Record<string,Field>}>(token, path+'/editmeta')
  const configured = process.env.JIRA_POINTS_FIELD
  const matches = Object.entries(fields).filter(([id,field]) =>
    /^customfield_\d+$/.test(id) && field.schema?.type === 'number' && field.operations?.includes('set') &&
    (configured ? id === configured : /^story points?( estimate)?$/i.test(field.name)))
  check(matches.length === 1, 'No unique editable story points field. Check the Jira screen or set JIRA_POINTS_FIELD.', 422)
  await jira(token, path, {[matches[0][0]]:points})
}
export default async function handler(req: Request, res: Response) {
  const { JIRA_CLIENT_ID:client_id, JIRA_CLIENT_SECRET:client_secret, JIRA_REDIRECT_URI:redirect_uri } = process.env
  const configured = !!(client_id && client_secret && redirect_uri)
  try {
    if (req.method === 'GET') {
      const params = new URL(req.url ?? '', 'http://localhost').searchParams
      const [state,room] = read(req,'jira_state').split(':')
      check(configured && state && state === params.get('state'), 'Jira sign-in expired. Try connecting again.', 403)
      const dest = new URL('/', redirect_uri)
      if (room) dest.searchParams.set('room', room)
      const cookies = [cookie('jira_state','',0)]
      if (params.get('code')) {
        const exchange = await fetch('https://auth.atlassian.com/oauth/token', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify({grant_type:'authorization_code', client_id, client_secret, code:params.get('code'), redirect_uri}),
          signal: AbortSignal.timeout(10000),
        })
        const result = await exchange.json()
        if (exchange.ok && result.access_token) {
          cookies.push(cookie('jira_session', seal(result.access_token), Math.min(result.expires_in || 3600,3600)))
        }
      }
      dest.searchParams.set('jira', cookies.length === 2 ? 'connected' : 'cancelled')
      res.writeHead(302, {'Set-Cookie':cookies, 'Cache-Control':'no-store', Location:dest.href})
      res.end()
      return
    }
    const body = await payload<Body>(req)
    const token = read(req,'jira_session')
    if (body.type === 'disconnect') {
      res.setHeader('Set-Cookie',cookie('jira_session','',0))
      return json(res, {ok:true})
    }
    if (body.type === 'status' && (!configured || !token)) return json(res,{configured, sites:[]})
    check(client_id && client_secret && redirect_uri, 'Jira OAuth is not configured.', 503)
    if (body.type === 'connect') {
      check(req.headers.origin === new URL(redirect_uri).origin, 'Connect from the configured Jira callback domain.')
      const state = randomBytes(32).toString('hex')
      const room = body.room && /^[a-f0-9-]{36}$/.test(body.room) ? body.room : ''
      res.setHeader('Set-Cookie',cookie('jira_state',seal(state+':'+room),600))
      const params = new URLSearchParams({audience:'api.atlassian.com', client_id, redirect_uri, scope:'read:jira-work write:jira-work', state, response_type:'code', prompt:'consent'})
      return json(res,{url:'https://auth.atlassian.com/authorize?'+params})
    }
    check(token, 'Please connect Jira again.', 401)
    const sites = (await jira<Site[]>(token, '/oauth/token/accessible-resources')).filter(s => s.scopes.includes('read:jira-work'))
    if (body.type === 'status') return json(res, {configured,sites})
    const site = sites.find(s => s.url === body.site)
    check(site, 'Select an authorized Jira site.', 403)
    const keys = body.keys
    check(Array.isArray(keys) && keys.length > 0 && keys.length <= 10 && keys.every(k => typeof k === 'string' && jiraKey.test(k)), 'Enter 1–10 Jira issue keys.')
    if (body.type === 'import') return json(res, {issues:await tickets(token, site, keys)})
    const points = body.points
    check(body.type === 'sync' && keys.length === 1 && typeof points === 'number' && Number.isFinite(points) && points >= 0 && points <= 999, 'Invalid estimate.')
    await writeEstimate(token, site, keys[0], points)
    json(res, {ok:true})
  } catch (error) {
    if (error instanceof Problem && error.status === 401) res.setHeader('Set-Cookie',cookie('jira_session','',0))
    failure(res, error)
  }
}
