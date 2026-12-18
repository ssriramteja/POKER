import { useEffect, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Check, CircleHelp as CardHelp, Copy, Download, ExternalLink, History, LogOut, Plus, Settings2, Trash2, UsersRound, X } from 'lucide-react'
import { Avatar, CardFace, IssueIcon, JiraIcon } from './Art'
import { animals } from './avatars'
import { decks, isModerator, parseJira, results, type Draft, type Issue, type Kind, type Profile, type Rules } from './game'
import { demo, exportCsv, getProfile, post, sessionUrl, type useSession } from './session'
import type { Controls } from './Table'

type Props = Controls & {name:string;close:()=>void; create:ReturnType<typeof useSession>['create']}
type IdentityProps = {mode:string;busy:boolean;children?:ReactNode;current?:Profile;save:(profile:Profile)=>Promise<void>}
export function Identity({mode,busy,save,current,children}:IdentityProps) {
  const [profile,set] = useState(()=>current ? {name:current.name,avatar:current.avatar} : getProfile())
  return <form className="stack" onSubmit={e=>{e.preventDefault(); if(!busy) void save(profile)}}>
    {mode === 'join' && <h2>Join session</h2>}
    {children}
    <label>Your name<input value={profile.name} required maxLength={24} placeholder="Enter your name" onChange={e=>set({...profile,name:e.target.value})}/></label>
    <div>
      <div className="row between"><h4>Choose an avatar</h4><span className="avatar-name">{animals[profile.avatar]}</span></div>
      <div className="avatars" role="group" aria-label="Avatars">
        {animals.map((name,i)=><button type="button" key={name} title={name} aria-label={name}
          aria-pressed={profile.avatar===i} onClick={()=>set({...profile,avatar:i})}>
          <Avatar index={i}/>
          {profile.avatar===i && <span className="avatar-choice"><Check size={12} strokeWidth={3.5}/></span>}
        </button>)}
      </div>
    </div>
    <button className="button primary" disabled={busy || !profile.name.trim()}>{busy?'Saving…':mode==='join'?'Join session':mode==='profile'?'Save profile':mode==='invite'?'Create invite link':'Create session'}</button>
  </form>
}

function Setup({room,act,close,busy}:Props) {
  const [rules,set] = useState(room.rules)
  const [name,rename] = useState(room.name)
  const [preset,choose] = useState(Object.keys(decks).find(d=>decks[d].join()===rules.cards.join()) || 'Custom')
  const [custom,edit] = useState(rules.cards.join(', '))
  const cards = preset==='Custom'?custom.split(',').map(s=>s.trim()):[...decks[preset]]
  const owner = room.host===room.me
  const options:[Exclude<keyof Rules,'cards'>,string][] = [
    ['strict','Require every voter before revealing'], ['automatic','Reveal automatically when everyone votes'],
    ['advance','Move to the next issue after saving'], ['async','Allow voting ahead on other issues'],
    ['showDetails','Show the issue description at the table'], ['inspectSizes','Allow participants to inspect names and votes before reveal'], ['locked','Lock the session to new players']
  ]
  return <form className="stack" onSubmit={async e=>{
    e.preventDefault()
    if (await act({type:'rules',rules:{...rules,cards},name})) close()
  }}>
    <h2>Session settings</h2>
    <fieldset disabled={!owner} className="stack">
      <label>Session name<input value={name} onChange={e=>rename(e.target.value)} maxLength={50} required/></label>
      <label>Card deck<select value={preset} onChange={e=>choose(e.target.value)}>{[...Object.keys(decks),'Custom'].map(d=><option key={d}>{d}</option>)}</select></label>
      {preset==='Custom' && <label>Cards, separated by commas<input value={custom} onChange={e=>edit(e.target.value)} required/></label>}
      <div className="mini-cards">{cards.map((c,i)=><span key={i}><CardFace card={c}/></span>)}</div>
      {cards.join()!==room.rules.cards.join() && <p>Changing the deck clears all votes. Saved estimates stay in the session.</p>}
      {options.map(([key,label])=><label key={key} className="checkbox"><input type="checkbox" checked={rules[key]} onChange={()=>set({...rules,[key]:!rules[key]})}/>{label}</label>)}
    </fieldset>
    {owner ? <button disabled={busy} className="button primary">Save settings</button>:<p>The host controls these settings.</p>}
  </form>
}

function Details({room,act,notify,close,open,busy,name}:Props) {
  const id = name.split('/')[1]
  const issue = room.issues.find(i=>i.id===id)
  const [title,setTitle] = useState(issue?.title||'')
  const [description,describe] = useState(issue?.description||'')
  const [key,ref] = useState('')
  const [kind,changeKind] = useState<Kind>('story')
  const [comment,write] = useState('')
  const [remove,confirm] = useState(false)
  const mod = isModerator(room)
  const ballot = room.active===id ? room : room.saved[id]
  const selected = ballot?.votes[room.me]
  const index = room.issues.findIndex(i=>i.id===id)
  if (id && !issue) return <h2>Issue removed</h2>
  const dirty = !issue || title!==issue.title || description!==(issue.description||'')
  return <div className="stack">
    <h2>{issue ? <><IssueIcon kind={issue.kind}/>{issue.key}{issue.url && <a href={issue.url} target="_blank" rel="noreferrer"><ExternalLink size={17}/></a>}</>:'Add issue'}</h2>
    <form className="stack" onSubmit={async e=>{
      e.preventDefault()
      if (!mod) return
      const link = key.trim() ? parseJira(key) : undefined
      if (key.trim() && !link) return notify('Enter a key like WEB-123 or an Atlassian Cloud issue link.')
      const success = issue ? await act({type:'edit',id,title,description}) : await act({type:'add',issues:[{...link,title,description,kind}]})
      if (success) close()
    }}>
      <label>Summary (optional)<input readOnly={!mod} value={title} onChange={e=>setTitle(e.target.value)} maxLength={255} placeholder="What needs estimating?"/></label>
      {!issue && <div className="row"><label className="grow">Jira key or link (optional)<input value={key} onChange={e=>ref(e.target.value)} placeholder="WEB-147"/></label>
        <label>Type<select value={kind} onChange={e=>changeKind(e.target.value as Kind)}><option value="story">Story</option><option value="task">Task</option><option value="bug">Bug</option></select></label></div>}
      <label>Description (optional)<textarea rows={3} readOnly={!mod} value={description} onChange={e=>describe(e.target.value)} maxLength={2000} placeholder="Context and acceptance criteria"/></label>
      {mod && dirty && <button className="button primary" disabled={busy}>{issue?'Save changes':'Add issue'}</button>}
    </form>
    {issue && <>
      {issue.points !== undefined && <h4>Estimate · {issue.points}</h4>}
      {ballot?.revealed ? <div className="mini-cards">{Object.values(ballot.votes).map((c,i)=><span key={i}><CardFace card={c}/></span>)}</div> :
        room.rules.async && !room.players.find(p=>p.id===room.me)?.observer && <div>
          <h4>Your vote · {Object.keys(ballot?.votes||{}).length} cast</h4>
          <div className="mini-cards">{room.rules.cards.map(c=><button key={c} aria-label={'Vote '+c+' on '+issue.key} aria-pressed={selected===c} onClick={()=>act({type:'ahead',id,card:selected===c?null:c})}><CardFace card={c}/></button>)}</div>
        </div>}
      {mod && <div className="row wrap">
        {issue.id!==room.active && <button className="button primary" onClick={async()=>{if(await act({type:'select',id})) close()}}>Bring to table</button>}
        <button className="button" aria-label="Move up" disabled={index===0} onClick={()=>act({type:'move',id,delta:-1})}><ArrowUp size={16}/></button>
        <button className="button" aria-label="Move down" disabled={index===room.issues.length-1} onClick={()=>act({type:'move',id,delta:1})}><ArrowDown size={16}/></button>
        <button className="button danger" aria-label="Remove issue" onClick={async()=>{if(!remove) confirm(true);else if(await act({type:'delete',id})) close()}}><Trash2 size={16}/>{remove?'Confirm removal':''}</button>
      </div>}
      {mod && issue.url && issue.points && Number.isFinite(Number(issue.points)) && <button className="button" onClick={()=>open('sync/'+id)}><JiraIcon/>Sync estimate</button>}
      <h4>Comments ({issue.comments.length})</h4>
      {issue.comments.map((note,i)=><p key={i} className="comment"><b>{note.author}</b> {note.text}</p>)}
      <form className="row" onSubmit={async e=>{e.preventDefault(); if(await act({type:'comment',id,text:comment})) write('')}}>
        <input aria-label="Add comment" value={comment} onChange={e=>write(e.target.value)} maxLength={500} placeholder="Comment on this issue…" required/>
        <button className="button" disabled={busy}>Post</button>
      </form>
    </>}
  </div>
}
type Site = {url:string;name:string}
function ImportIssues({room,act,close,notify,name}: Props) {
  const [text,set] = useState('')
  const [loading,wait] = useState(false)
  const [sites,connect] = useState<Site[]>([])
  const [site,pick] = useState('')
  const [available,enable] = useState(false)
  const target = name.startsWith('sync') ? room.issues.find(i=>i.id===(name.split('/')[1]||room.active)) : undefined
  useEffect(()=>{
    post<{configured:boolean;sites:Site[]}>('jira',{type:'status'}).then(r=>{
      enable(r.configured); connect(r.sites);pick(r.sites[0]?.url || '')
    }).catch(()=>enable(false))
  },[])
  async function run(fn:()=>Promise<void>) {
    wait(true)
    try {await fn()} catch(e){notify(e instanceof Error?e.message:'Please try again.')} finally{wait(false)}
  }
  const drafts:Draft[] = text.split('\n').filter(s=>s.trim()).map(row=>{
    const [first,...rest]=row.trim().split(/[\s,]+/)
    const link = parseJira(first)
    return link ? {...link,title:rest.join(' ') || link.key} : {title:row.trim()}
  })
  const connected = sites.length>0
  return <div className="stack">
    <h2>{target?'Save to Jira':'Import issues'}</h2>
    {target ? <p>Set the story points for <b>{target.key}</b> on {new URL(target.url!).host} to <b>{target.points}</b>. This replaces the existing Jira estimate.</p> : <>
      <p>Paste one issue per line. Use titles, Jira keys or Jira links with an optional summary. No sign-in required.</p>
      <textarea rows={6} aria-label="Issues" value={text} onChange={e=>set(e.target.value)} placeholder={'WEB-147 Add a search bar\nFix checkout on mobile'}/>
      <button className="button primary" disabled={loading || !drafts.length} onClick={async()=>{if(await act({type:'add',issues:drafts})) close()}}>Import {drafts.length||''} {drafts.length===1?'issue':'issues'}</button>
    </>}
    {available ? !connected ? <button className="button" disabled={loading} onClick={()=>run(async()=>{
      const {url}=await post<{url:string}>('jira',{type:'connect',room:room.id})
      location.assign(url)
    })}><JiraIcon/>Connect Jira Cloud</button>:<>
      {!target && <label>Jira site<select value={site} onChange={e=>pick(e.target.value)}>{sites.map(s=><option key={s.url} value={s.url}>{s.name}</option>)}</select></label>}
      <button className="button" disabled={loading} onClick={()=>run(async()=>{
        if (target) {
          await post('jira',{type:'sync',site:new URL(target.url!).origin,keys:[target.key],points:Number(target.points)})
          close(); notify('Saved to '+target.key)
        } else {
          const keys = drafts.map(d=>d.key)
          if(drafts.some(d=>!d.key || (d.url && new URL(d.url).origin!==site))) throw new Error('Use keys from the selected Jira site.')
          const r = await post<{issues:Issue[]}>('jira',{type:'import',keys,site})
          if (await act({type:'add',issues:r.issues})) close()
        }
      })}><JiraIcon/>{target?'Confirm Jira update':'Fetch summaries from Jira'}</button>
      <button className="text-link" onClick={()=>run(async()=>{await post('jira',{type:'disconnect'});connect([])})}>Disconnect Jira</button>
    </> : target && <p>Jira sync is not configured. Export the estimates as CSV from session history.</p>}
  </div>
}

export function DialogBody(props:Props) {
  const {name,room,act,busy,open,close,notify,create}=props
  const [title,rename]=useState(room.name)
  const [copy,keep]=useState(false)
  const [copied,mark]=useState(false)
  const [filter,search]=useState('')
  const [seconds,duration]=useState(room.timer.duration)
  const owner=room.host===room.me
  const mod=isModerator(room)
  if (name==='add' || name.startsWith('issue/')) return <Details {...props}/>
  if (name==='import' || name.startsWith('sync')) return <ImportIssues {...props}/>
  if (name==='settings') return <Setup {...props}/>
  if (name==='players') return <div className="stack">
    <h2>Players <span className="count">{room.players.length}</span></h2>
    {room.players.map(p=><div className="person row" key={p.id}>
      <Avatar index={p.avatar}/><div className="grow"><strong>{p.name}{p.id===room.me && p.name!=='You'?' (you)':''}</strong>
      <small>{p.id===room.host?'Host · ':''}{p.observer?'Observing':room.votes[p.id]?'Voted':'Waiting'}</small></div>
      {owner ? <select aria-label={'Role for '+p.name} value={p.observer?'observer':p.moderator?'moderator':'player'} onChange={e=>act({type:'role',id:p.id,role:e.target.value as 'moderator'|'observer'|'player'})}>
        <option value="player">Voter</option><option value="observer">Observer</option>{p.id!==room.host && <option value="moderator">Moderator</option>}
      </select> : p.moderator && <span>Moderator</span>}
      {owner && p.id!==room.host && <button className="icon" title={'Remove '+p.name} aria-label={'Remove '+p.name} onClick={()=>act({type:'removePlayer',id:p.id})}><X size={16}/></button>}
    </div>)}
    <button className="button primary" onClick={()=>open('invite')}>Invite players</button>
  </div>
  if (name==='session') return <div className="stack">
    <h2>Sessions</h2><p>Current session · {room.name}</p>
    <div className="menu">
      <button onClick={()=>open('new')}><Plus/>New session</button>
      {mod && room.active && <button onClick={async()=>{if(await act({type:'quick'}))close()}}><Plus/>Start quick round</button>}
      <button onClick={()=>open('settings')}><Settings2/>Session settings</button>
      <button onClick={()=>open('players')}><UsersRound/>Manage players</button>
      <button onClick={()=>open('history')}><History/>History & references</button>
      <button onClick={()=>open('help')}><CardHelp/>How to play</button>
      {!demo && <button onClick={()=>open('leave')}><LogOut/>Leave session</button>}
    </div>
    {Object.entries(JSON.parse(localStorage.getItem('sessions')||'{}') as Record<string,string>).reverse().filter(([id])=>id!==room.id).slice(0,8).map(([id,label])=><a key={id} href={sessionUrl(id)}>{label}</a>)}
    {demo && <button className="text-link" onClick={()=>{sessionStorage.removeItem('sample-v1');location.reload()}}>Reset demo</button>}
  </div>
  if (name==='leave') return <div className="stack"><h2>Leave this session?</h2><p>Your votes will be removed. {owner?'The next player becomes host. If nobody remains, this session will close.':''}</p><button className="button danger" onClick={()=>act({type:'leave'})}>Leave session</button></div>
  if (name==='invite' && !demo) return <div className="stack">
    <h2>Invite players</h2><p>{room.rules.locked?'This session is locked. The host can unlock it in settings.':'Anyone with this link can join and see the issues. Share it with your team only.'}</p>
    <input aria-label="Invite link" readOnly value={sessionUrl(room.id)} onFocus={e=>e.target.select()}/>
    <button className="button primary" onClick={async()=>{
      try {await navigator.clipboard.writeText(sessionUrl(room.id));mark(true)} catch {notify('Select the link above and copy it.')}
    }}>{copied?<><Check size={17}/>Copied</>:<><Copy size={17}/>Copy link</>}</button>
  </div>
  if (['new','invite','profile'].includes(name)) return <>
    <h2>{name==='profile'?'Your profile':name==='invite'?'Invite your team':'New session'}</h2>
    <Identity busy={busy} mode={name} current={name==='profile' && !demo ? room.players.find(p=>p.id===room.me) : undefined} save={async profile=>{
      if (name==='profile') {if (await act({type:'profile',profile})) close()}
      else await create(title,profile,copy?room.issues.map(({title,kind,key,url,description})=>({title,kind,key,url,description})):[],name==='invite')
    }}>
      {name!=='profile' && <>
        {name==='invite' && <p>Create a shared session without the demo players. You’ll get a link to send to your team.</p>}
        <label>Session name<input value={title} maxLength={50} required onChange={e=>rename(e.target.value)}/></label>
        {!!room.issues.length && <label className="checkbox"><input type="checkbox" checked={copy} onChange={()=>keep(!copy)}/>Copy the {room.issues.length} current issues without votes</label>}
      </>}
    </Identity>
  </>
  if (name==='timer') return <div className="stack"><h2>Round timer</h2>
    <p>The timer is shared. Voting stays open when it reaches zero.</p>
    <label>Duration<select disabled={!mod} value={seconds} onChange={e=>duration(Number(e.target.value))}>{[30,60,90,120,180,300].map(t=><option key={t} value={t}>{t} seconds</option>)}</select></label>
    {mod && <button className="button primary" onClick={async()=>{if(await act({type:'timer',command:'reset',seconds}))close()}}>Reset timer</button>}
  </div>
  if (name==='results') {
    const {mean,consensus}=results(room.votes)
    return <div className="stack"><h2>Voting results</h2>
      <p>{consensus?'Consensus reached. ':''}{Object.keys(room.votes).length} votes{mean!==null?' · Average '+mean:''}</p>
      {room.rules.cards.map(card=>{
        const voters=room.players.filter(p=>room.votes[p.id]===card)
        return voters.length>0 && <div className="row tally" key={card}>
          <b><CardFace card={card}/></b><div className="grow"><small>{voters.map(p=>p.name).join(', ')}</small>
          <progress value={voters.length} max={Object.keys(room.votes).length}/></div><strong>{voters.length}</strong>
        </div>
      })}
    </div>
  }
  if (name==='history') {
    const saved = room.issues.filter(i=>i.points!==undefined)
    const filtered = saved.filter(i=>(i.key+' '+i.title+' '+i.points).toLowerCase().includes(filter.toLowerCase()))
    return <div className="stack"><h2>History & references</h2>
      <p>{saved.length} of {room.issues.length} issues estimated{saved.length && saved.every(i=>Number.isFinite(Number(i.points)))?' · '+saved.reduce((total,i)=>total+Number(i.points),0)+' points':''}</p>
      <input placeholder="Search by title, key or estimate" value={filter} onChange={e=>search(e.target.value)} aria-label="Search history"/>
      {!filtered.length && <p>{saved.length?'No matches.':'Your estimated issues will appear here as references.'}</p>}
      {filtered.map(i=><button key={i.id} className="row between reference" onClick={()=>open('issue/'+i.id)}>{i.key} · {i.title}<b>{i.points}</b></button>)}
      <button className="button" disabled={!room.issues.length} onClick={()=>exportCsv(room)}><Download size={17}/>Export CSV</button>
    </div>
  }
  return <div className="stack">
    <h2>How to play</h2>
    {demo && <p>This is an interactive demo with simulated teammates. Start a new session to play with real people.</p>}
    <p><b>1. Start voting.</b> Pick a card immediately for a quick round. Optionally add issues or paste a list. Use the issue menu for descriptions, comments and voting ahead.</p>
    <p><b>2. Pick a card.</b> Click a card or press its single-character key. Select again to take it back. Use ? for uncertainty and the cup to request a break.</p>
    {room.rules.inspectSizes && <p>Participants can inspect the active votes in the page’s <code>#vote-sizes</code> list before reveal.</p>}
    <p><b>3. Reveal and discuss.</b> Moderators can reveal cards, repeat the round and save the team’s estimate. Compare earlier issues in History.</p>
    <button className="button primary" onClick={()=>demo?open('new'):close()}>{demo?'New session':'Got it'}</button>
  </div>
}
