import type { ReactNode } from 'react'
import type { AdditionalAnimal } from './avatars'

const ink = '#292235'
const cream = '#fff4d8'
const pink = '#ff95a0'

// Draw the left side once and mirror it around the middle of the 80px canvas.
function pair(detail: ReactNode) {
  return <>{detail}<g transform="translate(80 0) scale(-1 1)">{detail}</g></>
}

function eyes(y = 42, x = 26) {
  return pair(<g stroke="none">
    <ellipse cx={x} cy={y} rx="3.3" ry="4.3" fill={ink}/>
    <circle cx={x-0.6} cy={y-1.4} r="1.3" fill="white"/>
    <ellipse cx={x-5} cy={y+9} rx="4.5" ry="2.8" fill={pink} opacity=".85"/>
  </g>)
}

function ears(fur:string, inside:string, radius=10, x=19, y=22) {
  return pair(<><circle cx={x} cy={y} r={radius} fill={fur}/>
    <circle cx={x} cy={y} r={radius*.62} fill={inside} stroke="none"/></>)
}

const head = <path d="M11 48Q11 17 40 17T69 48C69 76 11 76 11 48Z"/>
const muzzle = <ellipse cx="40" cy="55" rx="15" ry="11" fill={cream} stroke="none"/>
const smile = <path d="M33 53Q40 61 47 53" fill="none"/>
const nose = <><path d="M36 49Q40 47 44 49Q40 56 36 49Z" fill={ink}/>
  <path d="M33 55Q36 60 40 55Q44 60 47 55M40 55V51" fill="none"/></>
const beak = <path d="M32 49Q40 42 48 49L40 57Z" fill="#ff9b24"/>

function portrait(name:AdditionalAnimal, background:string, fur:string, face:ReactNode) {
  return <svg viewBox="0 0 80 80" className="avatar" data-avatar={name} aria-hidden="true" style={{background}}>
    <g stroke={ink} fill={fur} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 85Q16 60 40 60T66 85"/>
      <ellipse cx="40" cy="83" rx="16" ry="15" fill={cream} stroke="none"/>
      {face}
    </g>
  </svg>
}

export const portraits = {
  Lion: portrait('Lion','#ffe2a6','#ffc54c',<>
    <path fill="#dd6027" d="M30 10Q40 0 50 10Q65 7 67 23Q80 28 74 42Q81 55 67 62Q65 77 50 73Q40 83 30 73Q15 77 13 62Q0 55 6 42Q0 28 13 23Q15 7 30 10Z"/>
    {ears('#ffc54c','#bc5727',8,23,25)}
    <ellipse cx="40" cy="44" rx="25" ry="23"/>
    {muzzle}{eyes(42,28)}{nose}
  </>),
  Tiger: portrait('Tiger','#bbecfa','#ff9c36',<>
    {ears('#ff9c36',ink)}{head}
    <path fill={ink} stroke="none" d="M28 20L34 31L35 18M36 17L40 34L44 17M45 18L46 31L52 20"/>
    {pair(<path d="M12 37L22 40L12 43M11 46L21 48L12 52M15 57L24 55L19 60" stroke="none" fill={ink}/>)}
    {muzzle}{eyes(41,27)}{nose}
  </>),
  Monkey: portrait('Monkey','#ceefad','#935534',<>
    {ears('#935534','#f9bb81',11,12,44)}
    {head}
    <path d="M29 18Q41 7 34 4Q49 6 48 17" fill="#935534"/>
    <path fill="#ffda9e" stroke="none" d="M40 33C26 16 9 39 22 50C11 72 69 72 58 50C71 39 54 16 40 33Z"/>
    {eyes(42,28)}{pair(<circle cx="37" cy="49" r="1.5" stroke="none" fill={ink}/>)}{smile}
  </>),
  Pig: portrait('Pig','#ffe4ab','#ffacc0',<>
    {pair(<path d="M33 21Q22 9 11 16Q4 21 11 37L25 32Z" fill="#f57495"/>)}
    {head}{eyes(39,25)}
    <ellipse cx="40" cy="52" rx="13" ry="9.5" fill="#f8819c"/>
    {pair(<ellipse cx="35" cy="52" rx="2" ry="3.6" fill={ink} stroke="none"/>)}
  </>),
  Raccoon: portrait('Raccoon','#cad7ff','#8b96b0',<>
    {pair(<path d="M11 36Q7 1 32 21" fill="#42495c"/>)}
    {head}
    <path d="M11 43Q17 26 32 34L40 40L48 34Q63 26 69 43Q55 65 40 50Q25 65 11 43" fill="#3d4254" stroke="none"/>
    {pair(<ellipse cx="26" cy="42" rx="5.5" ry="6.7" fill="#e1e7ff" stroke="none"/>)}
    {muzzle}{eyes()}{nose}
  </>),
  Deer: portrait('Deer','#bde7ce','#c38759',<>
    {pair(<>
      <path d="M32 25Q22 18 23 7M26 18L17 14" fill="none" strokeWidth="4"/>
      <path d="M23 23Q0 14 8 30Q12 38 23 37" fill="#e6a67b"/>
    </>)}
    {head}
    {pair(<path d="M31 28L29 29M23 33L22 34M37 23L36 24" stroke={cream} strokeWidth="4"/>)}
    {muzzle}{eyes()}{nose}
  </>),
  Elephant: portrait('Elephant','#fdd4ec','#9bb9ed',<>
    {ears('#9bb9ed','#f8baca',15,16,40)}
    <ellipse cx="40" cy="42" rx="23" ry="26"/>
    {pair(<path d="M26 53Q23 66 34 60" fill="white"/>)}
    {eyes(40,28)}
    <path d="M33 50C30 79 57 82 55 64Q51 60 48 65Q44 67 46 50"/>
    <path d="M38 55H43M38 61H42" stroke="#506fa2"/>
  </>),
  Mouse: portrait('Mouse','#ffdabd','#b5acc8',<>
    {ears('#b5acc8','#ffacb7',15,18,24)}{head}{muzzle}{eyes()}
    <path d="M36 56H44V63H36ZM40 57V62" fill="white" strokeWidth="1.5"/>
    <circle cx="40" cy="51" r="4" fill={pink}/>
    {pair(<path d="M23 53L9 51M23 56L10 59" fill="none" strokeWidth="1.7"/>)}
  </>),
  Owl: portrait('Owl','#ffdf99','#9061c9',<>
    <path d="M13 34L10 12L27 21Q40 15 53 21L70 12L67 34C84 83 -4 83 13 34Z"/>
    {pair(<circle cx="26" cy="40" r="14.5" fill={cream}/>)}
    {eyes(39)}{beak}
    <path d="M30 60L33 63L36 60M44 60L47 63L50 60" stroke="#d6b3fc" fill="none"/>
  </>),
  Chick: portrait('Chick','#ffe4dc','#ffe057',<>
    {head}
    <path d="M33 19Q23 2 39 13Q48 0 47 18"/>
    {eyes()}{beak}
  </>),
  Penguin: portrait('Penguin','#abe4fe','#324064',<>
    <path d="M10 51Q11 12 40 12T70 51C72 80 8 80 10 51Z"/>
    <path d="M40 35Q26 16 19 37C2 80 78 80 61 37Q54 16 40 35" stroke="none" fill="white"/>
    {eyes(42,28)}{beak}
    <path d="M18 66Q40 74 62 66L64 73Q40 82 16 73Z" fill="#f35552"/>
  </>),
  Duck: portrait('Duck','#b4eddc','#fffdf1',<>
    {head}{eyes(38)}
    <path d="M22 53Q23 50 30 49Q40 41 50 49Q57 50 58 53C59 66 21 66 22 53Z" fill="#ffac34"/>
    <path d="M24 54Q40 58 56 54" fill="none" stroke="#aa5422"/>
  </>),
  Shark: portrait('Shark','#bddfff','#6c9fe6',<>
    <path d="M29 25Q32 11 52 4Q48 15 52 25"/>
    {head}
    <path d="M13 54Q40 31 67 54Q61 67 40 67Q19 67 13 54Z" fill="white" stroke="none"/>
    {eyes(37)}
    <path d="M26 50H54Q40 73 26 50Z" fill="#bd5069"/>
    <path d="M29 51L33 55L36 51L40 55L44 51L47 55L51 51Z" fill="white" stroke="none"/>
  </>),
  Axolotl: portrait('Axolotl','#c8f5f5','#ffcede',<>
    {pair(<path d="M21 33Q2 8 7 36Q-4 41 8 49Q3 65 22 56" fill="#ec598e"/>)}
    <ellipse cx="40" cy="44" rx="28" ry="23"/>
    {eyes(41,25)}{smile}
    <path d="M35 32H35.5M40 28H40.5M45 32H45.5" stroke="#ed82a2" strokeWidth="3"/>
  </>),
  Bee: portrait('Bee','#e4d4ff','#ffce32',<>
    {pair(<>
      <ellipse cx="14" cy="62" rx="10" ry="15" fill="#daf8ff" transform="rotate(-30 14 62)"/>
      <path d="M30 25Q32 16 23 11" fill="none" strokeWidth="3"/>
      <circle cx="23" cy="11" r="4" fill={ink}/>
    </>)}
    {head}
    <path d="M18 28Q40 20 62 28L66 35Q40 28 14 35Z" stroke="none" fill={ink}/>
    {eyes(44)}{smile}
    <path d="M22 73Q40 77 58 73" fill="none" strokeWidth="6"/>
  </>),
  Dragon: portrait('Dragon','#bfebff','#49c7a1',<>
    {pair(<>
      <path d="M21 30L19 9Q29 12 33 23" fill="#ffe187"/>
      <path d="M20 33L6 25L10 48L19 46" fill="#21a681"/>
    </>)}
    {head}
    <path d="M32 20L40 8L48 20L40 29Z" fill="#ffcc56"/>
    <ellipse cx="40" cy="54" rx="19" ry="12" fill="#c2f0b5" stroke="none"/>
    {eyes(38,25)}
    {pair(<><circle cx="34" cy="50" r="1.8" fill={ink} stroke="none"/>
      <path d="M28 55L32 62L35 57" fill="white" strokeWidth="1.4"/></>)}
    <path d="M27 55Q40 60 53 55" fill="none"/>
  </>),
} satisfies Record<AdditionalAnimal, ReactNode>
