import {useEffect, useRef, useState} from 'react'
import {ArrowUp, ArrowUpRight, BookOpen, MessageCircle, X} from 'lucide-react'
import {findTopic, topics, type GuideContext} from './guideTopics'
import './guide.css'

export function GuideButton({onClick}:{onClick:()=>void}){
  return <button type="button" className="button guide-launch" title="Ask the POKER guide" aria-label="Ask the POKER guide" aria-haspopup="dialog" onClick={onClick}>
    <MessageCircle size={17}/><span>Guide</span>
  </button>
}

type Turn={question:string;topic?:string;text:string}
const followUps:Record<string,string[]>={
  start:['invite','quick'],join:['unavailable','vote'],invite:['join','unavailable'],
  vote:['reveal','points'],reveal:['results','save'],save:['history','quick'],results:['save','comments'],
  issues:['comments','ahead'],quick:['save','issues'],import:['jira','issues'],jira:['import','history'],
  roles:['vote','deck'],theme:['market','profile'],market:['theme'],unavailable:['join','connection']
}
export function Guide({context,visible,close,navigate}:{
  context:GuideContext;visible:boolean;close:()=>void;navigate:(destination:string)=>void
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const log=useRef<HTMLDivElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const [draft,setDraft]=useState('')
  const [turns,setTurns]=useState<Turn[]>([])
  const [browse,setBrowse]=useState(false)
  useEffect(()=>{
    if(!visible || !dialog.current)return
    const panel=dialog.current
    panel.showModal()
    return ()=>panel.close()
  },[visible])
  useEffect(()=>{
    if(log.current)log.current.scrollTop=log.current.scrollHeight
  },[turns,browse,visible])
  if(!visible)return null

  const current=context.room
  const role=current?.players.find(player=>player.id===current.me)
  let suggestions=['next','vote','theme']
  if(context.gate!=='open')suggestions=['next','join','unavailable']
  else if(context.offline)suggestions=['connection','next','unavailable']
  else if(context.screen)suggestions=['next','roles','connection']
  else if(context.demo)suggestions=['start','vote','invite']
  else if(current?.revealed)suggestions=['results','save','history']
  else if(role?.observer)suggestions=['roles','results','comments']
  else if(current?.host===current?.me || role?.moderator)suggestions=['next','invite','reveal']

  const last=turns.at(-1)
  if(last?.topic)suggestions=followUps[last.topic]??['next','roles','history']
  function ask(question:string,topic=findTopic(question)){
    if(!question.trim())return
    const answer=topic?topics[topic].answer(context).text:'I couldn’t match that question to a POKER feature. Choose a topic below, or try a control name like “timer” or “export CSV”.'
    setTurns(previous=>[...previous.slice(-29),{question:question.trim(),topic,text:answer}])
    setDraft('')
    setBrowse(!topic)
    input.current?.focus()
  }
  const answer=last?.topic?topics[last.topic].answer(context):undefined
  const canNavigate=context.gate==='open' && current && !context.screen && answer?.text===last?.text && answer?.destination
  return <dialog ref={dialog} className="guide-dialog" aria-labelledby="guide-title" onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div className="guide-panel">
      <div className="guide-top">
        <MessageCircle size={21}/><h2 id="guide-title">POKER guide</h2>
        <button type="button" className="icon" aria-label="Close guide" onClick={close}><X size={18}/></button>
      </div>
      <div className="guide-scroll" ref={log}>
        <p>Ask about your session, or pick a question to get started.</p>
        <div role="log" aria-live="polite" aria-label="Guide conversation">
          {turns.map((turn,i)=><div className="guide-turn" key={i}>
            <p className="guide-question">{turn.question}</p>
            <p className="guide-answer">{turn.text}</p>
          </div>)}
        </div>
        {canNavigate && <button className="guide-shortcut" onClick={()=>navigate(answer.destination!)}>{answer.action}<ArrowUpRight size={14}/></button>}
        <div className="guide-chips">{suggestions.map(id=><button key={id} onClick={()=>ask(topics[id].title,id)}>{topics[id].title}</button>)}</div>
      </div>
      <div className="guide-compose">
        <button className="guide-browse" aria-expanded={browse} onClick={()=>setBrowse(!browse)}><BookOpen size={15}/>{browse?'Hide topics':'Browse topics'}</button>
        {browse && <div className="guide-topic-list" aria-label="Guide topics">{Object.entries(topics).map(([id,topic])=><button key={id} onClick={()=>ask(topic.title,id)}>{topic.title}</button>)}</div>}
        <form onSubmit={e=>{e.preventDefault();ask(draft)}}>
          <input ref={input} aria-label="Ask the guide" placeholder="Ask about POKER…" maxLength={400} value={draft} onChange={e=>setDraft(e.target.value)}/>
          <button type="submit" className="button primary" disabled={!draft.trim()} aria-label="Send question"><ArrowUp size={19}/></button>
        </form>
      </div>
    </div>
  </dialog>
}
