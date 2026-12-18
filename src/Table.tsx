import { useEffect, useState } from 'react'
import { ArrowRight, Check, CircleHelp, Crown, Eye, Pause, Play, RotateCcw, Timer, UsersRound } from 'lucide-react'
import {Celebration} from './Appearance'
import { Avatar, CardFace } from './Art'
import { isModerator, remaining, results, type Action, type View } from './game'

export type Controls = {
  room:View
  act:(action:Action)=>Promise<boolean>
  open:(name:string)=>void
  notify:(text:string)=>void
  busy:boolean
}

export function Clock({room,act,open}: Controls) {
  const [,tick] = useState(0)
  const timer = room.timer
  const left = remaining(timer)
  const running = left>0 && !!timer.ends
  useEffect(()=>{
    if (!running) return
    const t = setInterval(()=>tick(Date.now()),500)
    return ()=>clearInterval(t)
  },[running])
  return <div className={'clock '+(left === 0 ? 'ended' : '')}>
    <button onClick={()=>open('timer')} aria-label="Timer settings"><Timer size={18}/>{String(Math.floor(left/60)).padStart(2,'0')}:{String(left%60).padStart(2,'0')}</button>
    {isModerator(room) && !room.revealed && <button aria-label={running?'Pause timer':'Start timer'} onClick={()=>act({type:'timer',command:running?'pause':'play'})}>
      {running?<Pause size={14} fill="currentColor"/>:<Play size={14} fill="currentColor"/>}
    </button>}
  </div>
}
function Center({room,act,open,busy}: Controls) {
  const n = Object.keys(room.votes).length
  const voters = room.players.filter(p=>!p.observer).length
  const can = isModerator(room)
  const {mean,consensus} = results(room.votes)
  if (room.revealed) return <div className="center">
    <strong>{consensus?'Consensus!':mean !== null ? 'Average  '+mean : n+' votes'}</strong>
    <button className="button white" onClick={()=>open('results')}><Eye size={17}/>View results</button>
  </div>
  return <div className="center">
    <button className="vote-count" onClick={()=>open('players')}><UsersRound size={19}/><span aria-live="polite">{n} of {voters} voted</span></button>
    {can ? <button className="button white" disabled={busy || !n || (room.rules.strict && voters!==n)} onClick={()=>act({type:'reveal'})}>
      <Eye size={18}/> Reveal cards
    </button> : <strong>Voting in progress</strong>}
  </div>
}
export function Table(props:Controls) {
  const {room,open} = props
  const players = room.players.filter(p=>!p.observer)
  const me = players.find(p=>p.id === room.me)
  const seats = me ? [me,...players.filter(p=>p!==me)] : players
  const count = seats.length
  const places = [
    [],['b'],['l','r'],['b','tl','tr'],['b','l','t','r'],['b','tl','tr','r','l'],['bl','tl','tr','r','br','l']
  ][count]
  return <div className={'arena '+(!places?'crowded':'')}>
    {room.inspection && <ul id="vote-sizes" hidden aria-hidden="true">
      {room.inspection.map(({name,size},i)=><li key={i} data-player={name} data-size={size??''}>{name} — {size??'Waiting'}</li>)}
    </ul>}
    <div className="felt">
      <div className="cloth"/>
      <Center {...props}/><Celebration room={room}/>
      {places && seats.map((p,i)=><span key={p.id} className={'slot '+places[i]}>
        <Vote room={room} id={p.id}/>
      </span>)}
    </div>
    <div className="guests">
      {seats.map((p,i)=><button className={'player '+(places?.[i] ?? '')} key={p.id} onClick={()=>open('players')} title={p.name}>
        <span className={'portrait '+(room.votes[p.id]?'has-vote':'')}><Avatar index={p.avatar}/>{room.votes[p.id] && <span className="checked"><Check size={11} strokeWidth={3.5}/></span>}</span>
        <span className="name">{room.host===p.id && <Crown size={15} color="#d3880b" fill="#ffbf41"/>}<span>{p.id===room.me?'You':p.name}</span></span>
        {!places && <Vote room={room} id={p.id}/>}
      </button>)}
    </div>
  </div>
}
function Vote({room,id}:{room:View;id:string}) {
  const vote = room.votes[id]
  return <span key={room.round+':'+room.revealed+':'+vote} className={'played '+(!vote?'blank':room.revealed?'shown':'back')+(vote && vote!=='coffee' && vote.length>2?' long':'')} aria-label={!vote?'Waiting':room.revealed?vote:'Voted'}>
    {vote && (room.revealed ? <CardFace card={vote}/> : <span className="gem"/>)}
  </span>
}
export function Hand({room,act,open,busy,notify}: Controls) {
  const card = room.votes[room.me]
  const spectator = room.players.find(p=>p.id===room.me)?.observer
  const issue = room.issues.find(i=>i.id===room.active)
  const moderator = isModerator(room)
  const next = room.issues.find(i=>i.id !== room.active && i.points === undefined)
  const {median} = results(room.votes)
  const answers = Object.values(room.votes).filter(v=>!['?','coffee'].includes(v))
  const [estimate,setEstimate] = useState(issue?.points ?? String(median ?? answers[0] ?? ''))
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || room.revealed || spectator || e.target instanceof HTMLInputElement) return
      if (room.rules.cards.includes(e.key)) void act({type:'vote',card:card===e.key?null:e.key})
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[room,act,spectator,card])
  if (room.revealed) return <div className="hand outcome">
    <h3>{issue?.points !== undefined?'Final estimate · '+issue.points:'Choose a final estimate'}</h3>
    {moderator ? <form className="row wrap" onSubmit={async e=>{
      e.preventDefault()
      if (await act({type:'estimate',points:estimate})) notify(issue?'Estimate saved for '+issue.key:'Round saved')
    }}>
      <button className="button" type="button" onClick={()=>act({type:'reset'})}><RotateCcw size={16}/>Vote again</button>
      <input placeholder="Value" aria-label="Final estimate" value={estimate} onChange={e=>setEstimate(e.target.value)} maxLength={12} list="options" required/>
      <datalist id="options">{room.rules.cards.map(c=><option key={c}>{c}</option>)}</datalist>
      {issue?.points !== estimate ? <button className="button primary" disabled={busy || !estimate.trim()}>Save estimate</button> : <>
        {issue.url && Number.isFinite(Number(estimate)) && <button type="button" className="button" onClick={()=>open('sync')}>Sync to Jira</button>}
        <button type="button" className="button primary" onClick={()=>next?act({type:'select',id:next.id}):act({type:'quick'})}>{next?'Next issue':'Next round'}<ArrowRight size={16}/></button>
      </>}
    </form> : <button className="button" onClick={()=>open('results')}>Voting results</button>}
  </div>
  if (spectator) return <div className="hand"><h3><Eye size={18}/> You’re observing this round</h3></div>
  return <div className="hand">
    <h3>{card?'Your card is in':'Choose your card'}<button aria-label="How to play" onClick={()=>open('help')}><CircleHelp size={16}/></button></h3>
    <div className={'deck '+(room.rules.cards.length>11?'many':'')}>
      {room.rules.cards.map((c,i)=><button style={{animationDelay:i*27+'ms'}} key={c} aria-label={'Vote '+c} disabled={busy}
        className={'card '+(c===card?'picked':'')+(c.length>2&&c!=='coffee'?' long':'')} aria-pressed={card===c}
        title={c==='coffee'?'Need a break':c==='?'?'Unsure':c} onClick={()=>act({type:'vote',card:c===card?null:c})}>
        <CardFace card={c}/>{card===c && <span className="shine"/>}
      </button>)}
    </div>
  </div>
}
