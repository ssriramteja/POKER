import {CandlestickChart, Database, Monitor, TrendingUp} from 'lucide-react'
import {useId} from 'react'

const largeCap = {
  name:'Russell 1000', level:'3,412.60', change:0.72,
  samples:[24,29,26,31,33,26,30,37,28,40,36,51,47,55,47,48,36,39,44,47,53,51,57,63,55,61,66,61,72,65,70,78,74,86,80,88],
}
const smallCap = {
  name:'Russell 2000', level:'2,185.40', change:-0.46,
  samples:[83,68,75,59,70,56,65,73,77,69,55,45,53,58,50,54,50,43,36,44,40,26,36,24,29,39,35,48,43,41,37,27,33,22,27,16],
}

const indexes = {largeCap,smallCap}
const services = {
  workspace:{name:'LSEG Workspace', category:'Data & analytics', icon:Monitor},
  datascope:{name:'DataScope Select', category:'Data delivery', icon:Database},
}

export type MarketProduct = keyof typeof indexes | keyof typeof services
export type ChartStyle = 'line' | 'candles'

function isIndex(product: MarketProduct): product is keyof typeof indexes {
  return product in indexes
}

function Chart({index,style='line',thumbnail=false}:{
  index:typeof largeCap
  style?:ChartStyle
  thumbnail?:boolean
}) {
  const gradient = useId()
  const steps = 100 / index.samples.length
  const points = index.samples.map((sample,i)=>({x:steps*(i+.5),y:100-sample}))
  const line = points.map(({x,y})=>x+','+y).join(' ')
  const direction = index.change>=0?'rise':'fall'
  return <svg className={'market-chart '+direction} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {style==='candles' ? points.map(({x,y},i)=>{
      const previous = points[i-1]?.y ?? y+4
      const top = Math.min(y,previous)
      const body = Math.max(Math.abs(y-previous),1)
      return <g key={i} className={y<=previous?'rise':'fall'} fill="currentColor">
        <rect x={x-.14} y={top-4} width={.28} height={body+8}/>
        <rect x={x-steps*.32} y={top} width={steps*.64} height={body} rx={.18}/>
      </g>
    }) : <>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity={.26}/>
          <stop offset="100%" stopColor="currentColor" stopOpacity={0}/>
        </linearGradient>
      </defs>
      <polygon points={line+' '+points.at(-1)!.x+',100 '+points[0].x+',100'} fill={'url(#'+gradient+')'}/>
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth={thumbnail?1.4:2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round"/>
    </>}
  </svg>
}

export function MarketStrip({selected,onSelect}:{
  selected:MarketProduct
  onSelect:(product:MarketProduct)=>void
}) {
  return <section className="market-strip" aria-label="US markets and LSEG products">
    {(['largeCap','smallCap'] as const).map(product=>{
      const index = indexes[product]
      const rising = index.change>0
      const change = (rising?'+':'−')+Math.abs(index.change).toFixed(2)+'%'
      return <button key={product} aria-pressed={selected===product} onClick={()=>onSelect(product)}
        aria-label={index.name+', sample index data, '+index.level+', '+change}>
        <span className="market-product"><strong>{index.name}</strong><span>{index.level}</span></span>
        <span className="market-sparkline"><Chart index={index} thumbnail/></span>
        <span className={'market-change '+(rising?'rise':'fall')}><span aria-hidden="true">{rising?'▲':'▼'}</span> {change}</span>
      </button>
    })}
    {(['workspace','datascope'] as const).map(product=>{
      const {name,category,icon:Icon} = services[product]
      return <button key={product} aria-pressed={selected===product} onClick={()=>onSelect(product)}>
        <span className="market-product"><strong>{name}</strong><span>{category}</span></span>
        <span className="market-product-icon"><Icon size={17}/></span>
      </button>
    })}
  </section>
}

export function MarketBackdrop({product,style}:{product:MarketProduct;style:ChartStyle}) {
  return <div className="market-backdrop" aria-hidden="true">
    {isIndex(product) && <Chart index={indexes[product]} style={style}/>}
  </div>
}

export function MarketCaption({product,style,onStyle}:{
  product:MarketProduct
  style:ChartStyle
  onStyle:(style:ChartStyle)=>void
}) {
  if (!isIndex(product)) {
    const {name,category,icon:Icon} = services[product]
    return <div className="market-caption" aria-live="polite">
      <span><Icon size={15}/><strong>{name}</strong> · {category}</span>
    </div>
  }
  return <div className="market-caption">
    <span aria-live="polite">{indexes[product].name} · Sample index data</span>
    <div className="market-chart-controls" role="group" aria-label="Index chart style">
      <button aria-label="Line chart" aria-pressed={style==='line'} onClick={()=>onStyle('line')}><TrendingUp size={17}/></button>
      <button aria-label="Candlesticks" aria-pressed={style==='candles'} onClick={()=>onStyle('candles')}><CandlestickChart size={17}/></button>
    </div>
  </div>
}
