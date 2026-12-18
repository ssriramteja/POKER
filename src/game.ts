import { animals } from './avatars.js'

export const deck = ['0','1','2','3','5','8','13','21','?','coffee'] as const
export type Card = string
export const decks:Record<string, readonly string[]> = {
  Fibonacci:deck, 'Extended Fibonacci':['0','½','1','2','3','5','8','13','20','40','100','?','coffee'],
  'T-shirt sizes':['XS','S','M','L','XL','XXL','?','coffee'], 'Powers of two':['0','1','2','4','8','16','32','64','?','coffee'],
  'Days':['½','1','2','3','4','5','10','15','?','coffee']
}
export type Rules = {cards:string[]; strict:boolean; automatic:boolean; async:boolean; advance:boolean; locked:boolean; showDetails:boolean; inspectSizes?:boolean}
export const defaults: Rules = {cards:[...deck], strict:false, automatic:false, async:false, advance:false, locked:false, showDetails:true, inspectSizes:true}
export type Note = {author:string; text:string}
export type Ballot = {votes:Record<string,string>; revealed:boolean}
export function isModerator(room: View) {
  return room.host === room.me || !!room.players.find(p=>p.id === room.me)?.moderator
}
export type Kind = 'story' | 'task' | 'bug'
export type Draft = { title?: string; key?: string; url?: string; kind?: Kind; description?: string }
export type Issue = Draft & { title:string; id: string; key: string; kind: Kind; points?: string; comments:Note[] }
export type Profile = { name: string; avatar: number }
export type Player = Profile & { id: string; observer?:boolean; moderator?:boolean }
export type Room = {
  id: string; name: string; host: string; players: Player[]
  issues: Issue[]; active: string; revision: number; round: number
  votes: Record<string, Card>; revealed: boolean
  rules:Rules; saved:Record<string,Ballot>
  timer: { duration: number; remaining: number; ends: number }
}
export type View = Room & { me: string; inspection?:{name:string;size:string|null}[] }
export type Action =
  | { type: 'join' | 'profile'; profile: Profile }
  | { type: 'leave' | 'reveal' | 'reset' | 'read' | 'quick' }
  | { type: 'removePlayer' | 'select' | 'delete'; id: string }
  | { type: 'vote'; card: Card | null }
  | { type: 'rename'; name: string }
  | { type: 'add'; issues: Draft[] }
  | { type: 'edit'; id: string; title: string; description?:string }
  | { type: 'estimate'; points: string }
  | { type: 'rules'; rules:Rules; name:string }
  | { type: 'role'; id:string; role:'observer'|'moderator'|'player' }
  | { type: 'ahead'; id:string; card:string|null }
  | { type: 'comment'; id:string; text:string }
  | { type: 'move'; id:string; delta:1|-1 }
  | { type: 'timer'; command: 'play' | 'pause' | 'reset'; seconds?: number }

export class Problem extends Error {
  constructor(message: string, public status = 400) { super(message) }
}
export function check(condition: unknown, message: string, status?: number): asserts condition {
  if (!condition) throw new Problem(message, status)
}
function label(input: string, max: number) {
  check(typeof input === 'string' && input.trim() && input.trim().length <= max, 'Enter between 1 and ' + max + ' characters.')
  return input.trim()
}
function makePlayer(id: string, profile: Profile): Player {
  check(profile && Number.isInteger(profile.avatar) && profile.avatar >= 0 && profile.avatar < animals.length, 'Choose an avatar.')
  return { id, name: label(profile.name, 24), avatar: profile.avatar }
}
export const jiraKey = /^[A-Z][A-Z0-9_]{0,39}-[1-9]\d{0,11}$/
export function parseJira(value: string) {
  const text = value.trim()
  if (jiraKey.test(text.toUpperCase())) return {key: text.toUpperCase(), url: ''}
  try {
    const url = new URL(text)
    const key = url.pathname.match(/^\/browse\/([^/]+)\/?$/i)?.[1]?.toUpperCase()
    if (url.protocol === 'https:' && /^[a-z0-9-]+\.atlassian\.net$/.test(url.hostname) && !url.port && key && jiraKey.test(key)) {
      return {key, url: url.origin + '/browse/' + key}
    }
  } catch { /* Plain text is not a Jira URL. */ }
}
function optionalText(value:string|undefined,max:number) {
  if (value === undefined || (typeof value === 'string' && !value.trim())) return ''
  return label(value,max)
}
export function quickKey(room: Room) {
  let n = 1
  while (room.issues.some(i=>i.key==='ROUND-'+n)) n++
  return 'ROUND-'+n
}
function addIssues(room: Room, drafts: Draft[]) {
  check(Array.isArray(drafts) && drafts.length && drafts.length + room.issues.length <= 100, 'Add at least one issue, up to 100 per session.')
  for (const draft of drafts) {
    check(!!draft && typeof draft === 'object', 'Invalid issue.')
    const ref = draft.url ? parseJira(draft.url) : undefined
    check(!draft.url || (ref?.url && ref.key === draft.key), 'Use a Jira Cloud issue link.')
    let n = room.issues.length + 1
    while (room.issues.some(i => i.key === 'TASK-' + n)) n++
    const key = optionalText(draft.key,60) || 'TASK-' + n
    check(typeof key === 'string' && jiraKey.test(key), 'Invalid issue key.')
    check(!room.issues.some(i => i.key === key), key + ' is already in this session.')
    const kind: Kind = draft.kind === 'bug' || draft.kind === 'task' ? draft.kind : 'story'
    const issue:Issue = {description:optionalText(draft.description,2000), comments:[], id: crypto.randomUUID(), title: optionalText(draft.title,255) || (draft.key?.trim() ? key : 'Untitled issue '+n), key, kind, url: ref?.url}
    room.issues.push(issue)
    if (!room.active) room.active = issue.id
  }
}
export function createRoom(id: string, host: string, profile: Profile, name: string, drafts: Draft[]): Room {
  const room: Room = {
    id, host, name: label(name, 50), players: [makePlayer(host, profile)], issues: [], active: '',
    rules:structuredClone(defaults), saved:{}, votes: {}, revealed: false, revision: 1, round: 1,
    timer: { duration: 120, remaining: 120, ends: 0 },
  }
  if (drafts?.length) addIssues(room, drafts)
  return room
}
export function view(room: Room, me: string): View {
  function visible(ballot:Ballot) {
    const votes: Record<string,string> = {}
    for (const [id, vote] of Object.entries(ballot.votes)) {
      votes[id] = ballot.revealed || id === me ? vote : 'hidden'
    }
    return {votes, revealed:ballot.revealed}
  }
  const saved = Object.fromEntries(Object.entries(room.saved).map(([id,b])=>[id,visible(b)]))
  // The host can opt into a readable roster for the active round only.
  // Keep the normal ballot masked so card faces still wait for reveal.
  const inspection = room.rules.inspectSizes && room.players.some(p=>p.id===me)
    ? room.players.filter(p=>!p.observer).map(p=>({name:p.name,size:room.votes[p.id]??null}))
    : undefined
  return { ...room, ...visible(room), saved, me, inspection }
}
function focus(room:Room, id:string) {
  if (room.active) room.saved[room.active] = {votes:room.votes, revealed:room.revealed}
  reset(room)
  room.active = id
  const saved = room.saved[id]
  if (saved) {
    room.votes = saved.votes
    room.revealed = saved.revealed
    delete room.saved[id]
  }
}
function reset(room: Room) {
  room.votes = {}
  room.round++
  room.revealed = false
  room.timer.ends = 0
  room.timer.remaining = room.timer.duration
}
export function remaining(timer: Room['timer'], now = Date.now()) {
  return timer.ends ? Math.max(0, Math.ceil((timer.ends - now) / 1000)) : timer.remaining
}
export function update(original: Room, me: string, action: Action, round: number): Room {
  const room = structuredClone(original)
  const player = room.players.find(p => p.id === me)
  if (action.type === 'join') {
    if (player) return original
    check(!room.rules.locked, 'The host has locked this session.', 403)
    check(room.players.length < 16, 'This session is full (16 players).')
    room.players.push(makePlayer(me, action.profile))
  } else {
    check(player, 'Please join this session first.', 403)
    if (action.type === 'read') return original
    if (!['profile','vote','leave','comment','ahead'].includes(action.type)) {
      check(me === room.host || player.moderator, 'Only moderators can do that.', 403)
    }
    if (['role','rules','removePlayer'].includes(action.type)) check(me === room.host,'Only the host can do that.',403)
    if (['vote','reveal','reset','estimate','select','timer','delete','ahead','rules','quick'].includes(action.type)) {
      check(round === room.round, 'The round has changed. Please try again.', 409)
    }
    switch (action.type) {
      case 'profile': Object.assign(player, makePlayer(me, action.profile)); break
      case 'rename': room.name = label(action.name, 50); break
      case 'leave':
      case 'removePlayer': {
        const id = action.type === 'removePlayer' ? action.id : me
        check(id !== room.host || action.type === 'leave', 'You are hosting this session.')
        room.players = room.players.filter(p => p.id !== id)
        delete room.votes[id]
        for (const ballot of Object.values(room.saved)) delete ballot.votes[id]
        if (room.host === id) room.host = room.players[0]?.id ?? ''
        break
      }
      case 'role': {
        const p = room.players.find(p=>p.id === action.id)
        check(p && (action.role !== 'moderator' || p.id !== room.host), 'Invalid role.')
        p.observer = action.role === 'observer'
        p.moderator = action.role === 'moderator'
        if (p.observer) {
          delete room.votes[p.id]
          for (const b of Object.values(room.saved)) delete b.votes[p.id]
        }
        break
      }
      case 'comment': {
        const issue = room.issues.find(i=>i.id === action.id)
        check(issue && issue.comments.length < 50, 'Cannot add more comments.')
        issue.comments.push({author:player.name, text:label(action.text,500)})
        break
      }
      case 'move': {
        const index = room.issues.findIndex(i=>i.id === action.id)
        const dest = index + action.delta
        check(index>=0 && [1,-1].includes(action.delta) && dest>=0 && dest<room.issues.length, 'Cannot move issue.')
        room.issues.splice(dest,0,...room.issues.splice(index,1))
        break
      }
      case 'rules': {
        const rules = action.rules
        const cards = rules?.cards
        check(Array.isArray(cards) && cards.length >= 2 && cards.length <= 15 && cards.every(c=>typeof c==='string' && c.trim()===c && c.length && c.length<=8 && c!=='hidden') && new Set(cards).size === cards.length,
          'Use 2–15 unique cards with up to 8 characters each.')
        if (JSON.stringify(room.rules.cards)!==JSON.stringify(cards)) {
          room.saved = {}
          reset(room)
        }
        room.rules = {cards, strict:!!rules.strict, automatic:!!rules.automatic, advance:!!rules.advance, locked:!!rules.locked, async:!!rules.async, showDetails:!!rules.showDetails, inspectSizes:!!rules.inspectSizes}
        room.name = label(action.name,50)
        break
      }
      case 'ahead':
      case 'vote': {
        check(!player.observer, 'Observers cannot vote.',403)
        let ballot:Ballot = room
        if (action.type === 'ahead' && action.id !== room.active) {
          check(room.rules.async && room.issues.some(i=>i.id === action.id), 'Vote on the active issue.')
          ballot = room.saved[action.id] ??= {votes:{},revealed:false}
        }
        check(!ballot.revealed, 'This round has been revealed.', 409)
        if (action.card === null) delete ballot.votes[me]
        else {
          check(room.rules.cards.includes(action.card), 'Choose a card from the deck.')
          ballot.votes[me] = action.card
        }
        break
      }
      case 'reveal':
        check(!room.rules.strict || room.players.every(p=>p.observer || room.votes[p.id]), 'Everyone must vote before reveal.')
        check(Object.keys(room.votes).length, 'Wait for a vote first.')
        room.revealed = true
        room.timer.remaining = remaining(room.timer)
        room.timer.ends = 0
        break
      case 'reset': reset(room); break
      case 'quick':
        focus(room,'')
        break
      case 'estimate': {
        check(room.revealed, 'Reveal the cards first.')
        if (!room.active) {
          const key = quickKey(room)
          addIssues(room,[{key,title:'Quick round '+key.slice(6)}])
        }
        const issue = room.issues.find(i => i.id === room.active)!
        issue.points = label(action.points,12)
        if (room.rules.advance) {
          const next = room.issues.find(i=>i.points === undefined)
          if (next) focus(room,next.id)
        }
        break
      }
      case 'add': addIssues(room, action.issues); break
      case 'edit': {
        const issue = room.issues.find(i => i.id === action.id)
        check(issue, 'Issue not found.')
        issue.title = optionalText(action.title,255) || issue.key
        issue.description = optionalText(action.description,2000)
        break
      }
      case 'select':
        check(room.issues.some(i => i.id === action.id), 'Issue not found.')
        if (room.active !== action.id) {
          focus(room,action.id)
        }
        break
      case 'delete': {
        const index = room.issues.findIndex(i => i.id === action.id)
        check(index >= 0, 'Issue not found.')
        room.issues.splice(index, 1)
        if (room.active === action.id) {
          focus(room,room.issues[Math.min(index, room.issues.length - 1)]?.id ?? '')
        }
        delete room.saved[action.id]
        break
      }
      case 'timer': {
        const t = room.timer
        if (action.command === 'reset') {
          if (action.seconds !== undefined) {
            check([30,60,90,120,180,300].includes(action.seconds), 'Invalid timer duration.')
            t.duration = action.seconds
          }
          t.remaining = t.duration
          t.ends = 0
        } else if (action.command === 'play') {
          check(!room.revealed, 'Start another round to use the timer.')
          t.ends = Date.now() + (remaining(t) || t.duration) * 1000
        } else {
          t.remaining = remaining(t)
          t.ends = 0
        }
        break
      }
      default: throw new Problem('Unknown action.')
    }
  }
  if (room.rules.automatic) {
    for (const b of [room,...Object.values(room.saved)]) {
      if (!b.revealed && Object.keys(b.votes).length && room.players.every(p=>p.observer || b.votes[p.id])) {
        b.revealed = true
        if (b === room) {
          room.timer.remaining = remaining(room.timer)
          room.timer.ends = 0
        }
      }
    }
  }
  room.revision++
  return room
}

export function results(votes: View['votes']) {
  const values = Object.values(votes).map(c=>c==='½' ? 0.5 : Number(c)).filter(Number.isFinite).sort((a,b) => a-b)
  const mean = values.length ? +(values.reduce((a,b) => a+b, 0) / values.length).toFixed(1) : null
  const median = values[Math.floor(values.length / 2)]
  return {mean, median, consensus: new Set(Object.values(votes)).size === 1}
}
