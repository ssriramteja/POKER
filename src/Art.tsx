import { Bookmark, Bug, Check, Coffee } from 'lucide-react'
import type { Kind } from './game'
import { animals } from './avatars'
import { portraits } from './Portraits'

export function JiraIcon() {
  return <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="#1868db">
    <path d="M19.66 3H11c0 2.08 1.7 3.78 3.78 3.78h1.6v1.56c0 2.09 1.69 3.78 3.78 3.78V3.5a.5.5 0 0 0-.5-.5Z" transform="translate(1 -1)"/>
    <path d="M15.6 7.7H6.94a3.78 3.78 0 0 0 3.78 3.78h1.6v1.56c0 2.09 1.69 3.78 3.78 3.78V8.2a.5.5 0 0 0-.5-.5Z" fill="#2684ff"/>
    <path d="M10.53 13.3H1.87c0 2.09 1.7 3.78 3.78 3.78h1.6v1.56c0 2.09 1.69 3.78 3.78 3.78V13.8a.5.5 0 0 0-.5-.5Z"/>
  </svg>
}
export function IssueIcon({kind}:{kind:Kind}) {
  return <span className={'kind '+kind} title={kind}>
    {kind === 'bug' ? <Bug size={12} strokeWidth={2.6}/> : kind === 'task' ? <Check size={13} strokeWidth={3.5}/> : <Bookmark size={12} strokeWidth={1} fill="white"/>}
  </span>
}

export function CardFace({card}:{card:string}) {
  return card === 'coffee' ? <Coffee size="1em" strokeWidth={2}/> : <>{card}</>
}

const palettes = [
  ['#dcd1ff','#9480e5','#6551ba','#efe8ff'], // cat
  ['#ffdfaf','#f68a36','#a74b2e','#fff4de'], // fox
  ['#bde8ff','#fffcf4','#303043','#fffcf4'], // panda
  ['#ffd1dc','#9faabf','#727c94','#e0e5ef'], // koala
  ['#b7ecdb','#b67246','#773f2c','#ffd79a'], // bear
  ['#d3efad','#80c966','#46884d','#dcf7ae'], // frog
  ['#ffcea9','#fff0db','#c26a43','#fffaf1'], // dog
  ['#ffd4eb','#fff9fb','#fe9ab9','#ffffff'], // bunny
]

// All the portraits share the same eye line and circular crop.
export function Avatar({index}:{index:number}) {
  const name = animals[index] ?? animals[0]
  if (Object.hasOwn(portraits, name)) return portraits[name as keyof typeof portraits]
  const [bg,fur,accent,light] = palettes[index] ?? palettes[0]
  const ink = '#292235'
  const cat = index === 0, fox = index === 1, panda = index === 2
  const koala = index === 3, frog = index === 5, dog = index === 6, rabbit = index === 7
  const sides = [1, -1]
  return <svg aria-hidden="true" data-avatar={name} viewBox="0 0 80 80" className="avatar" style={{background:bg}}>
    <g stroke={ink} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 86Q17 61 40 61T65 86" fill={fur}/>
      <ellipse cx="40" cy="80" rx="15" ry="12" fill={light} stroke="none"/>
      {sides.map(s => <g key={s} transform={s === 1 ? '' : 'translate(80 0) scale(-1 1)'}>
        {cat || fox ? <>
          <path d="M13 43Q7 24 11 12Q13 7 33 24" fill={fox ? ink : fur}/>
          <path d="M16 34L15 17Q20 19 28 28" fill={fox ? '#f79b4b' : '#ffafc2'} stroke="none"/>
        </> : frog ? null : dog ? <path d="M29 20Q8 10 5 40T23 55" fill={accent}/>
          : rabbit ? <><ellipse cx="25" cy="24" rx="9" ry="23" transform="rotate(-12 25 24)" fill={fur}/><ellipse cx="25" cy="24" rx="4" ry="17" transform="rotate(-12 25 24)" fill={accent} stroke="none"/></>
          : <><circle cx={koala ? 15 : 19} cy={koala ? 31 : 23} r={koala ? 13.8 : 11} fill={panda ? accent : fur}/><circle cx={koala ? 15 : 19} cy={koala ? 31 : 23} r={koala ? 9 : 6} fill={koala ? '#ffd1cf' : accent} stroke="none"/></>}
      </g>)}
      <path fill={fur} d={frog ? 'M10 49Q9 40 14 35C8 14 33 9 37 26H43C47 9 72 14 66 35Q72 42 70 51Q66 67 40 68Q11 67 10 49Z'
        : fox || cat ? 'M20 24Q40 13 60 24L67 34L70 45L73 49L67 50L70 54Q58 67 40 68Q22 67 10 54L13 50L7 49L10 45L13 34Z'
        :'M11 49Q11 19 40 19Q69 19 69 49C69 77 11 77 11 49Z'}/>
      {(cat || fox) && sides.map(s => <path key={s} transform={s === 1 ? '' : 'translate(80 0) scale(-1 1)'} d="M12 25L14 36L29 24L23 20" fill={fur} stroke="none"/>)}
      <g stroke="none">
        {cat && <path d="M30 22L34 31L35 21M37 20L40 33L43 20M45 21L46 31L50 22" fill={accent}/>}
        {dog && <ellipse cx="25" cy="38" rx="12" ry="16" fill={accent}/>}
        {fox ? <path d="M13 45Q31 40 40 55Q49 40 67 45Q65 61 40 67Q15 62 13 45" fill={light}/>
          : <ellipse cx="40" cy={frog ? 58 : 56} rx={frog ? 23 : 15} ry={frog ? 8 : 10} fill={light}/>}
      </g>
      {sides.map(s => <g key={s} transform={s === 1 ? '' : 'translate(80 0) scale(-1 1)'} stroke="none">
        {panda && <ellipse cx="26" cy="43" rx="9" ry="11" transform="rotate(26 26 43)" fill={accent}/>}
        <ellipse cx="26" cy={frog ? 31 : 43} rx="3.1" ry="4.1" fill={ink}/>
        <circle cx="25.5" cy={frog ? 30 : 41.7} r="1.15" fill="white"/>
        <ellipse cx="19.8" cy={frog ? 42 : 52} rx="4.8" ry="2.9" fill="#ff8895" opacity=".78"/>
        {cat && <path d="M19 48L8 45M19 51L7 52" stroke={ink} strokeWidth="1.6"/>}
        {frog && <circle cx="36" cy="39" r="1.3" fill={ink}/>}
      </g>)}
      {frog ? <path d="M26 46Q40 57 54 46" fill="none"/> : <>
        <path d="M33 54Q36 59 40 54Q44 59 47 54M40 54V51" fill="none"/>
        {koala ? <ellipse cx="40" cy="45" rx="5.5" ry="7" fill={ink}/> : <path d="M36 49Q40 47 44 49Q40 56 36 49Z" fill={rabbit ? accent : ink} stroke={rabbit ? accent : ink}/>}
      </>}
    </g>
  </svg>
}
