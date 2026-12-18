import {useEffect, useState, type CSSProperties} from 'react'
import {Check, Monitor, Sparkles, TrendingUp} from 'lucide-react'
import {results, type View} from './game'

const themes=['Blue','Violet','Emerald','Ocean','Sunset','Midnight']
const patterns=['Diamond','Stars','Waves']
const shapes=['Classic','Outline','Bold']
const options={theme:themes, pattern:patterns, shape:shapes}
type Choice=keyof typeof options
const categories:Record<Choice,string>={theme:'Table felt',pattern:'Card backs',shape:'Voting cards'}

export type AppTheme = 'classic' | 'exchange-blue'

export function getAppTheme(): AppTheme {
  return localStorage.getItem('poker-app-theme') === 'exchange-blue' ? 'exchange-blue' : 'classic'
}

export function setAppTheme(theme: AppTheme) {
  document.documentElement.dataset.appTheme = theme
  localStorage.setItem('poker-app-theme', theme)
}

export function loadAppearance() {
  const root=document.documentElement
  root.dataset.appTheme = getAppTheme()
  for(const key of Object.keys(options) as Choice[]){
    const value=localStorage.getItem(key) || ''
    root.dataset[key]=options[key].includes(value) ? value : options[key][0]
  }
  root.dataset.motion=localStorage.getItem('motion')==='off'?'off':'on'
}
export function Appearance({close,appTheme,onTheme}:{
  close:()=>void
  appTheme:AppTheme
  onTheme:(theme:AppTheme)=>void
}){
  const [settings,refresh]=useState({...document.documentElement.dataset})
  function set(key:string,value:string) {
    localStorage.setItem(key,value)
    loadAppearance()
    refresh({...document.documentElement.dataset})
  }
  return <div className="stack">
    <h2><Sparkles size={20}/>Table style</h2>
    <p>Personalize this browser. Your teammates keep their own styles.</p>
    <fieldset>
      <legend>App theme</legend>
      <div className="choices app-themes">
        <button aria-pressed={appTheme==='classic'} onClick={()=>onTheme('classic')}>
          <Monitor size={19}/>Classic
        </button>
        <button aria-pressed={appTheme==='exchange-blue'} onClick={()=>onTheme('exchange-blue')}>
          <TrendingUp size={19}/>Exchange Blue
        </button>
      </div>
    </fieldset>
    {(Object.keys(options) as Choice[]).map(key=><div key={key}>
      <h4>{categories[key]}</h4>
      <div className={'choices '+key} role="group" aria-label={categories[key]}>
        {options[key].map(option=><button key={option} aria-label={option} aria-pressed={settings[key]===option}
          onClick={()=>set(key,option)}>
          {key==='theme'?<span className="swatch" data-theme={option}>{settings[key]===option && <Check size={16} strokeWidth={3}/>}</span>:
            key==='pattern'?<span data-pattern={option}><span className="played back"><span className="gem"/></span></span>:
            <span data-shape={option}><span className="card">5</span></span>}
          {option}
        </button>)}
      </div>
    </div>)}
    <label className="checkbox"><input type="checkbox" checked={settings.motion!=='off'} onChange={e=>set('motion',e.target.checked?'on':'off')}/>Animations and celebrations</label>
    <button className="button primary" onClick={close}>Done</button>
  </div>
}

export function Celebration({room}:{room:View}) {
  const consensus=room.revealed && results(room.votes).consensus && Object.keys(room.votes).length>1 &&
    !['?','coffee'].includes(Object.values(room.votes)[0])
  const [visible,show]=useState(false)
  useEffect(()=>{
    if(!consensus || document.documentElement.dataset.motion==='off' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    show(true)
    const timer=setTimeout(()=>show(false),2300)
    return ()=>clearTimeout(timer)
  },[consensus,room.round])
  if(!visible || !consensus) return null
  return <div className="celebration" aria-hidden="true">
    {Array.from({length:54},(_,i)=>{
      const dx=(i%2===0?1:-1)*(14+(i*19%59))
      return <i key={i} style={{
        '--dx':dx+'%', '--apex':(-70-i*17%76)+'%', '--twist':(dx*15)+'deg',
        '--delay':(i*13%245)+'ms', '--duration':(1260+i*37%670)+'ms',
        '--piece':['#ffb735','#6678ff','#37ceaf','#ff80a8','#668bff','#fcd968'][i%6]
      } as CSSProperties}/>
    })}
  </div>
}
