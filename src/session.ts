import { useEffect, useRef, useState } from 'react'
import {animals} from './avatars'
import {createRoom, update, view, Problem, type Action, type Card, type Draft, type Profile, type Room, type View} from './game'

export const params = new URLSearchParams(location.search)
export const roomId = params.get('room') || ''
export const demo = !roomId

const examples: Draft[] = [
  {key:'WEB-142', title:'Add Google sign-in to login page'},
  {key:'WEB-143', title:'Build password reset flow', kind:'task'},
  {key:'WEB-144', title:'Fix mobile navigation overlap', kind:'bug'},
  {key:'WEB-145', title:'Add filters to the dashboard'},
  {key:'WEB-146', title:'Update email notification settings', kind:'task'},
]
export function getProfile(): Profile {
  return JSON.parse(localStorage.getItem('profile') || 'null') || {name:'', avatar:demo ? 0 : Math.floor(Math.random()*animals.length)}
}
function initial(): Room {
  const stored = sessionStorage.getItem('sample-v1')
  if (stored) {
    const room:Room = JSON.parse(stored)
    room.rules.inspectSizes ??= true
    return room
  }
  const profile = getProfile()
  const sample = createRoom('demo', 'self', {...profile, name:profile.name || 'You'}, 'Sprint Planning', examples)
  sample.players.push(...['Maya','Alex','Sam','Jordan','Leo'].map((name,i) => ({id:'bot'+i, name, avatar:i+1})))
  sample.votes = {bot0:'3',bot1:'5',bot3:'5',bot4:'8'}
  return sample
}
export async function post<T>(path:string, data:unknown): Promise<T> {
  const res = await fetch('/api/'+path, {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data), signal:AbortSignal.timeout(20000),
  })
  if (!res.headers.get('content-type')?.includes('application/json')) throw new Problem('The session service is unavailable.', 503)
  const result = await res.json()
  if (!res.ok) throw new Problem(result.error || 'Please try again.',res.status)
  return result
}
const storageKey = 'player:'+roomId
const secret = localStorage.getItem(storageKey) || crypto.randomUUID()
export const sessionUrl = (id:string) => location.origin+'/?room='+id
export function useSession(notify:(text:string)=>void) {
  const sample = useRef<Room | null>(null)
  const [room,setRoom] = useState<View | null>(() => {
    if (!demo) return null
    sample.current = initial()
    return view(sample.current,'self')
  })
  const [gate,setGate] = useState<'join'|'loading'|'closed'|'open'>(demo ? 'open' : localStorage.getItem(storageKey) ? 'loading' : 'join')
  const [busy,setBusy] = useState(false)
  const [offline,setOffline] = useState(false)
  const current = useRef(room)
  function accept(next: View) {
    if (current.current && next.revision < current.current.revision) return
    current.current = next
    setRoom(next)
    setGate('open')
    setOffline(false)
  }
  useEffect(() => {
    if (demo || gate === 'join' || gate === 'closed') return
    let alive = true
    let timer:number
    let inFlight = false
    async function poll() {
      if (inFlight) return
      inFlight = true
      window.clearTimeout(timer)
      try {
        if (!document.hidden) {
          const result = await post<View | {unchanged:true}>('room',{id:roomId, secret, action:{type:'read'}, revision:current.current?.revision})
          if (alive) {
            setOffline(false)
            if (!('unchanged' in result)) accept(result)
          }
        }
      } catch (error) {
        if (!alive) return
        if (error instanceof Problem && [400,403,404].includes(error.status)) {
          setGate(error.status === 403 ? 'join' : 'closed')
          return
        }
        setOffline(true)
      }
      inFlight = false
      if (alive) timer = window.setTimeout(poll, document.hidden ? 15000 : 2500)
    }
    void poll()
    function wake() { if (!document.hidden) void poll() }
    document.addEventListener('visibilitychange',wake)
    return () => {alive = false; window.clearTimeout(timer); document.removeEventListener('visibilitychange',wake)}
  },[gate])

  async function act(action:Action) {
    if (busy) return false
    setBusy(true)
    try {
      if (demo && sample.current) {
        const prev = sample.current
        const next = update(prev,'self',action,prev.round)
        if (next.round !== prev.round && next.active && !next.revealed && !Object.keys(next.votes).length) {
          const cards:Card[] = next.rules.cards.filter(c=>!['?','coffee'].includes(c))
          next.players.slice(1).forEach((p,i) => {
            if ((p.id !== 'bot2' || next.players[0].observer) && !p.observer && cards.length) next.votes[p.id] = cards[(i+next.round)%cards.length]
          })
        }
        if (['vote','role'].includes(action.type) && !next.revealed && next.players.some(p=>p.id === 'bot2' && !p.observer)) next.votes.bot2 = next.rules.cards[Math.floor((next.rules.cards.length-1)/2)]
        if (next.rules.automatic && Object.keys(next.votes).length && next.players.every(p=>p.observer || next.votes[p.id])) next.revealed = true
        sample.current = next
        sessionStorage.setItem('sample-v1',JSON.stringify(next))
        accept(view(next,'self'))
      } else {
        const next = await post<View>('room',{id:roomId,secret,action,round:room?.round})
        if (action.type === 'join') localStorage.setItem(storageKey,secret)
        if (action.type === 'leave') {
          localStorage.removeItem(storageKey)
          location.assign('/')
          return true
        }
        accept(next)
      }
      if (action.type === 'profile' || action.type === 'join') localStorage.setItem('profile',JSON.stringify(action.profile))
      return true
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not update the session.')
      return false
    } finally {setBusy(false)}
  }
  async function create(name:string, profile:Profile, issues:Draft[], invite:boolean) {
    setBusy(true)
    try {
      const password = crypto.randomUUID()
      const next = await post<View>('room',{secret:password, action:{type:'create', name, profile, issues}})
      localStorage.setItem('player:'+next.id,password)
      localStorage.setItem('profile',JSON.stringify(profile))
      location.assign(sessionUrl(next.id)+(invite ? '&invite=1' : ''))
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Session could not be created.')
      setBusy(false)
    }
  }
  return {room,gate,offline,act,busy,create}
}

export function exportCsv(room:View) {
  const cells = [['Issue key','Summary','Estimate','URL'],...room.issues.map(i=>[i.key,i.title,i.points??'',i.url??''])]
  const text = cells.map(row=>row.map(value=>{
    const safe = String(value).replace(/^\s*[=+\-@]/,"'$&")
    return '"'+safe.replaceAll('"','""')+'"'
  }).join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob(['\uFEFF'+text], {type:'text/csv;charset=utf-8'}))
  link.download = 'poker-estimates.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
