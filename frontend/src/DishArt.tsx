import type { Dish } from './catalog'
import { Ingredient } from './cooking/Food'
import { ingredientKind } from './cooking/compiler'

export function DishArt({dish, cover=false}:{dish:Dish;cover?:boolean}) {
  const seed = Array.from(dish.name).reduce((n,c)=>n+c.charCodeAt(0),0)
  const background = ['#efcd99','#c7ddc2','#efd1be','#c3dcd6'][seed%4]
  const soup = /^(Cháo|Canh)/.test(dish.name)
  const kinds = dish.items.map(ingredientKind)
  return <svg aria-hidden="true" className={'dish-art'+(cover?' dish-cover':'')} viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
    <rect width="320" height="220" fill={background}/>
    <path d="M-10 0L94 0 21 230H-10Z" fill="#fff" opacity=".34"/>
    <ellipse cx="155" cy="119" rx="116" ry="96" fill="#754027" opacity=".18"/>
    <ellipse cx="152" cy="110" rx="116" ry="96" fill="#fffcf0"/>
    <ellipse cx="152" cy="110" rx="107" ry="88" stroke="#23766a" strokeWidth="3" strokeDasharray="3 6" fill="none"/>
    <ellipse cx="152" cy="110" rx="97" ry="78" fill={soup?'#efbc66':'#f4e2ba'}/>
    {Array.from({length:18},(_,i)=>{
      const a=i*2.4+seed, r=Math.sqrt(i/18)
      const kind=kinds[i%kinds.length]
      return kind && <g key={i} transform={`translate(${152+Math.cos(a)*r*79},${110+Math.sin(a)*r*60}) rotate(${i*67}) scale(.72)`}><Ingredient kind={kind}/></g>
    })}
    <path d="M302 4L244 214M313 7L256 217" stroke="#733824" strokeWidth="6" strokeLinecap="round"/>
  </svg>
}
