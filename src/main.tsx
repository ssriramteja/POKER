import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, CircleHelp, Download, Ellipsis, History, ListTodo, Palette, PanelRightClose, PanelRightOpen, Plus, Settings2, UserPlus, UsersRound, X } from 'lucide-react'
import { Avatar, IssueIcon, JiraIcon } from './Art'
import { isModerator, quickKey, type Issue } from './game'
import { demo, params, roomId, useSession, exportCsv } from './session'
import { Table, Clock, Hand, type Controls } from './Table'
import { DialogBody, Identity } from './Dialogs'
import {Appearance, getAppTheme, loadAppearance, setAppTheme, type AppTheme} from './Appearance'
import {MarketBackdrop, MarketCaption, MarketStrip, type ChartStyle, type MarketProduct} from './Market'
import {Guide, GuideButton} from './Guide'
import './style.css'

loadAppearance()

function Logo() {
  return <span className="brand"><img src="/mark.svg" alt=""/>POKER</span>
}
function Modal({close,children,toast}:{close:()=>void;children:ReactNode;toast:string}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog ref={dialog} onCancel={close} onClick={e=>{if (e.target===dialog.current) close()}}>
    <div className="sheet">
      <button className="icon close" aria-label="Close dialog" onClick={close}><X size={20}/></button>
      {children}
      {toast && <div className="inline-message" role="status">{toast}</div>}
    </div>
  </dialog>
}

function Issues({room,act,open,hide}: Controls & {hide:()=>void}) {
  const mod = isModerator(room)
  const done = room.issues.filter(i=>i.points !== undefined).length
  function pick(issue:Issue) {
    if (!mod || room.active===issue.id) open('issue/'+issue.id)
    else {
      void act({type:'select',id:issue.id})
      if (window.innerWidth<900) hide()
    }
  }
  return <aside>
    <div className="side-top">
      <div className="row between">
        <h2>Issues <span className="count">{room.issues.length}</span></h2>
        <div className="row smallgap">
          <button className="icon" title="History & references" aria-label="History and references" onClick={()=>open('history')}><History size={19}/></button>
          <button className="icon" title="Hide issues" aria-label="Hide issues" onClick={hide}><PanelRightClose size={19}/></button>
        </div>
      </div>
      {mod && <div className="side-actions">
        <button className="button" onClick={()=>open('add')}><Plus size={17}/>Add issue</button>
        <button className="button" onClick={()=>open('import')}><JiraIcon/>Import</button>
      </div>}
    </div>
    <div className="queue">
      {room.issues.map(i=>{
        const active = room.active === i.id
        const voted = room.saved[i.id]?.votes[room.me]
        return <div key={i.id} className={'issue '+(active?'active':'')}>
          <button className="issue-main" onClick={()=>pick(i)} aria-current={active}>
            <span className="row issue-id"><IssueIcon kind={i.kind}/>{i.key}
              {i.points !== undefined ? <span className="tag green"><Check size={13}/>{i.points}</span> :
                active ? <span className="tag voting"><i/>{room.revealed?'Revealed':'Voting'}</span> :
                voted ? <span className="tag">Voted</span>:null}
            </span>
            <span className="issue-title">{i.title}</span>
          </button>
          <button className="icon dots" aria-label={'Details for '+i.key} onClick={()=>open('issue/'+i.id)}><Ellipsis size={18}/></button>
        </div>
      })}
      {!room.issues.length && <div className="empty"><ListTodo size={30}/><h3>No issues yet</h3><p>Vote without an issue or add one anytime. Saved rounds appear here.</p></div>}
    </div>
    <div className="side-bottom">
      <div className="row between"><button onClick={()=>open('history')}>{done} of {room.issues.length} estimated</button>
      <button className="icon" aria-label="Export CSV" title="Export CSV" disabled={!room.issues.length} onClick={()=>exportCsv(room)}><Download size={17}/></button></div>
      <progress max={room.issues.length || 1} value={done}/>
    </div>
  </aside>
}

function App() {
  const [toast,setToast] = useState('')
  const timeout = useRef(0)
  function notify(text:string) {
    window.clearTimeout(timeout.current)
    setToast(text)
    timeout.current=window.setTimeout(()=>setToast(''),4400)
  }
  const {room,gate,offline,act,busy,create} = useSession(notify)
  const [dialog,setDialog] = useState(params.get('invite')?'invite':params.get('jira')?'import':'')
  const [guideOpen,setGuideOpen] = useState(false)
  const [show,setShow] = useState(()=>innerWidth>=900)
  const [appTheme,updateTheme] = useState(getAppTheme)
  const [market,setMarket] = useState<MarketProduct>('largeCap')
  const [chartStyle,setChartStyle] = useState<ChartStyle>('line')
  const exchange = appTheme==='exchange-blue'
  function chooseTheme(theme:AppTheme) {
    setAppTheme(theme)
    updateTheme(theme)
  }
  function open(name:string) {setToast(''); setDialog(name)}
  function close(){open('')}
  useEffect(()=>{
    if (params.get('invite') || params.get('jira')) history.replaceState({},'',demo?'/':'/?room='+roomId)
    if (params.get('jira')==='cancelled') notify('Jira sign-in cancelled.')
    const narrow = matchMedia('(max-width: 899px)')
    function resize() { setShow(!narrow.matches) }
    narrow.addEventListener('change',resize)
    return ()=>narrow.removeEventListener('change',resize)
  },[])
  useEffect(()=>{
    if (!demo && room) {
      const recent = JSON.parse(localStorage.getItem('sessions') || '{}')
      localStorage.setItem('sessions',JSON.stringify({...recent,[room.id]:room.name}))
      document.title = room.name+' · POKER'
    }
  },[room?.name])
  const guideButton=<GuideButton onClick={()=>setGuideOpen(true)}/>
  const guide=<Guide key={gate==='open'?room?.id:'entry'} visible={guideOpen} close={()=>setGuideOpen(false)}
    context={{room:gate==='open'?room:null,gate,offline,demo,screen:dialog}}
    navigate={destination=>{setGuideOpen(false);open(destination)}}/>
  if (!room || gate !== 'open') return <div className="gate">
    <div className="sheet"><Logo/>
      {gate === 'join' ? <Identity mode="join" busy={busy} save={async profile=>{await act({type:'join',profile})}}/> :
        <h2>{gate==='closed'?'Session unavailable':offline?'Reconnecting…':'Opening session…'}</h2>}
      {toast && <div className="inline-message" role="status">{toast}</div>}
      <a className="text-link" href="/">Back to POKER</a>
      {guideButton}
    </div>
    {guide}
  </div>
  const issue = room.issues.find(i=>i.id===room.active)
  const profile = room.players.find(p=>p.id===room.me)!
  const controls = {room,act,open,notify,busy}
  return <>
    <header>
      <button className="home" aria-label="Session menu" onClick={()=>open('session')}><Logo/><ChevronDown size={14}/></button><span className="divider"/>
      <button className="session-title" onClick={()=>open('session')}><span>{room.name}</span><ChevronDown size={17}/></button>
      {demo && <button className="demo" onClick={()=>open('help')}>Demo</button>}
      {exchange && <span className="market-context">FTSE Russell · US markets</span>}
      <div className="right row">
        <button aria-label="Session settings" title="Session settings" className="icon settings" onClick={()=>open('settings')}><Settings2 size={21}/></button>
        <button className="button new" onClick={()=>open('new')}><Plus size={18}/>New session</button>
        <button aria-label="Invite players" className="button primary invite" onClick={()=>open('invite')}><UserPlus size={18}/>Invite<span> players</span></button>
        <span className="divider"/>
        <button aria-label="Edit profile" className="profile" onClick={()=>open('profile')}><Avatar index={profile.avatar}/><ChevronDown size={16}/></button>
      </div>
    </header>
    {exchange && <MarketStrip selected={market} onSelect={setMarket}/>}
    <div className="workspace">
      <main>
        <div className="toolbar">
          {issue ? <button className="current" onClick={()=>open('issue/'+issue.id)}>
            <span className="row issue-id"><IssueIcon kind={issue.kind}/>{issue.key}<ChevronDown size={14}/></span>
            <h1>{issue.title}</h1>
            {room.rules.showDetails && issue.description && <span className="description">{issue.description}</span>}
          </button> : <div className="current"><h1>Quick round {quickKey(room).slice(6)}</h1><p>Choose a card to vote. No issue needed.</p></div>}
          <div className="row tools">
            {guideButton}
            <button className="button palette" title="Table style" aria-label="Table style" onClick={()=>open('style')}><Palette size={18}/><span>Theme</span></button>
            <button title="Players" aria-label="Players" className="button roster" onClick={()=>open('players')}><UsersRound size={18}/>{room.players.length}</button>
            <Clock {...controls}/>
            {!show && <button className="button" title="Show issues" aria-label="Show issues" onClick={()=>setShow(true)}><PanelRightOpen size={18}/></button>}
          </div>
        </div>
        <div className="stage">
          {exchange && <MarketBackdrop product={market} style={chartStyle}/>}
          <Table {...controls}/>
        </div>
        {exchange && <MarketCaption product={market} style={chartStyle} onStyle={setChartStyle}/>}
        <Hand {...controls} key={room.round+String(room.revealed)}/>
        <button className="help icon" aria-label="Help" title="Help" onClick={()=>open('help')}><CircleHelp size={20}/></button>
      </main>
      {show && <><button className="scrim" aria-label="Dismiss issues" onClick={()=>setShow(false)}/><Issues {...controls} hide={()=>setShow(false)}/></>}
    </div>
    {dialog && <Modal key={dialog} close={close} toast={toast}>
      {dialog==='style'
        ? <Appearance close={close} appTheme={appTheme} onTheme={chooseTheme}/>
        : <DialogBody {...controls} name={dialog} close={close} create={create}/>}
      {guideButton}
    </Modal>}
    {guide}
    {((toast && !dialog)||offline) && <div role="status" className="toast">{offline?'Reconnecting to session…':toast}</div>}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
