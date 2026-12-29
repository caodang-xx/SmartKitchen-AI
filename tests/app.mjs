import assert from 'node:assert/strict'
import fs from 'node:fs'
import {smallImage,windowsFor,mergeTiles,suggestMenu} from '../scan-policy.mjs'
const s=fs.readFileSync('./assets/index-final19b.js','utf8')
const between=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
const {zy,jr,sr}=Function("classify",'const '+between('re=h=>h==="Trứng"','const k0=h=>')+between('function zy(','const Sr=')+';const '+between('jr=JSON.parse',',L=(h,m')+';return {zy,jr,sr}')(classify)
const today='2026-12-29',lots=[{name:'Trứng',amount:3,unit:'quả'},{name:'Cà chua',amount:200,unit:'g'}]
let settings={avoid:[],budget:null,people:2,max_minutes:60,prioritize_expiry:true}
function plan(opts={},confirmed=lots){return suggestMenu({plan:zy,confirmed,dishes:jr,lots,stock:sr(lots,today),liked:[],today,settings:{...settings,...opts}})}
console.log(jr.length,plan().result.meals.map(m=>m.dish))
assert.equal(plan().result.meals.length,3)
assert.equal(plan({budget:0}).result.estimated_vnd,0)
assert.equal(plan({avoid:['Trứng','Cà chua']}),null)
assert.equal(plan({max_minutes:1}),null)
assert.equal(plan({},[{...lots[0],expiry:'2025-01-01'}]),null)
assert.equal(lots[0].amount,3)
assert.equal(plan({people:10,budget:0}),null)
assert(smallImage(300,300)&&!smallImage(640,640))
assert.equal(windowsFor(1280,960).length,4)
assert.equal(windowsFor(300,300).length,0)
let box={id:1,x1:.1,y1:.1,x2:.5,y2:.5,score:.6},tile={rect:[340,340,660,660],hits:[box,box,{...box,id:2,score:.2},{...box,id:3,x1:.001}]}
let a=mergeTiles([],[tile],1000,1000)
assert.equal(a.length,1);assert.equal(a[0].x1,.406);assert.equal(a[0].x2,.67)
assert.deepEqual(mergeTiles([box],[tile],1000,1000),[box])
console.log('OK')
const view=Function('q','u','K0','suggestMenu','zy','zc',s.slice(s.indexOf('function ScanPlan('))+';return ScanPlan')({useState:()=>[false,()=>{}]},{jsx:(tag,props)=>({tag,props})},'dialog',suggestMenu,zy,String)
const ui=view({confirmed:lots,dishes:jr,lots,stock:sr(lots,today),liked:[],today,settings,hasPlan:true})
assert(JSON.stringify(ui).includes('Thay thực đơn hiện tại'))
assert(JSON.stringify(ui).includes('Trứng xào cà chua'))
console.log('Preview OK')
import {classify,describe,alertText} from '../expiry14.mjs'
const t='2026-12-31'
const inventory=[{...lots[0],id:1,expiry:'2026-12-30',amount:100},{...lots[0],id:2,expiry:t},{...lots[1],id:3,expiry:'2027-01-02'}, {id:4,name:'Tỏi',amount:200,unit:'g',expiry:null},{id:5,name:'Bầu',amount:50,unit:'g',expiry:'2027-01-03'}]
const before=JSON.stringify(inventory)
const groups=classify(inventory,t)
assert.deepEqual(groups.urgent.map(x=>x.id),[2,3])
assert.deepEqual(groups.past.map(x=>x.id),[1])
assert.equal(groups.undated.length,1)
assert.equal(groups.later.length,1)
assert.equal(classify([],'2028-02-28').end,'2028-03-01')
assert.equal(describe(inventory[2],'2027-01-01'),'Hết hạn ngày mai')
assert.equal(sr(inventory,t)['Trứng'],3)
assert.deepEqual(alertText(classify([],t),t),[])
const props={confirmed:groups.urgent,lots:inventory,settings:{...settings,urgentOnly:true},dishes:jr,stock:sr(inventory,t),liked:[],today:t,plan:zy}
const p=suggestMenu(props)
console.log(alertText(groups,t),p.result.meals.map(m=>m.dish))
assert(p.result.meals[0].items.some(x=>x.name==='Trứng'&&x.buy<x.amount))
assert(!p.result.meals.slice(1).some(m=>m.items.some(x=>x.name==='Trứng'&&x.buy<x.amount)))
assert.equal(suggestMenu({...props,settings:{...props.settings,avoid:['Trứng','Cà chua']}}),null)
assert.equal(suggestMenu({...props,settings:{...props.settings,budget:0}}).result.estimated_vnd,0)
assert.equal(JSON.stringify(inventory),before)
const urgentUI=view({...props,urgent:true,hasPlan:true})
assert(JSON.stringify(urgentUI).includes('Thực đơn dùng đồ sắp hết hạn'))
console.log('Urgent menu OK')
import {guestKey,readPlan,memoryStore,secondsLeft,nextTimer} from '../kitchen16.mjs'
const store=memoryStore(t)
assert.equal(JSON.parse(store.getItem('sk-local-lots-v1'))[0].expiry,'2027-01-01')
store.setItem(guestKey,JSON.stringify(p))
assert.deepEqual(readPlan(store,jr),p)
store.setItem(guestKey,'bad')
assert.equal(readPlan(store,jr),undefined)
let clock=nextTimer({},60,1000)
assert.equal(secondsLeft(clock,16000),45)
clock=nextTimer(clock,'pause',16000)
assert.equal(secondsLeft(clock,90000),45)
clock=nextTimer(clock,'resume',91000)
assert.equal(secondsLeft(clock,136000),0)
assert.equal(nextTimer(clock,'reset',136000).started,false)
assert.equal(new Set(jr.map(d=>d.name)).size,27)
for(const d of jr){
 assert(d.amounts.length===d.items.length&&d.amounts.every(x=>x>0)&&d.servings>0&&d.time>0)
 assert(d.steps.trim())
}
const reduceStock=Function(between('function n0(','function G2(')+';return n0')()
assert.deepEqual(reduceStock(inventory,[{name:'Trứng',unit:'quả',amount:4}],t).next,inventory)
const reduced=reduceStock(inventory,[{name:'Trứng',unit:'quả',amount:2}],t)
assert.equal(reduced.next[1].amount,1)
assert.equal(reduced.next[0].amount,100)
console.log('27 recipes, guest menu, timer and inventory OK')
const all=new Set(jr.flatMap(x=>x.items))
assert.equal(all.size,20)
assert(JSON.parse(between('jy=[',',Ty=').slice(3)).every(x=>all.has(x)))
for(const days of [1,3,7]){
 const result=zy({...settings,days,max_repeats:1},jr,sr(lots,today),[],today,lots)
 assert.equal(result.meals.length,days)
 assert(result.meals.every(m=>jr.some(d=>d.name===m.dish)))
}
const img=JSON.parse('{'+s.split(',Tr={')[1].split('}')[0]+'}')
assert.equal(new Set(jr.map(d=>img[d.name])).size,27)
for(const d of jr) assert(fs.statSync('./food/'+img[d.name]+'.webp').size>5000)
console.log('27 photos OK')
import {featured,makeBanner} from '../feature19b.mjs'
assert.equal(featured(jr,false).length,27)
assert.deepEqual(featured([],true),[])
let states=[],ix=0,clicked
const fake={
 createElement(type,props,...children){return {type,props,children}},
 useEffect(){},useState(v){let id=ix++;if(!(id in states))states[id]=typeof v==='function'?v():v;return [states[id],s=>states[id]=s]},useRef(v){return {current:v}}
}
global.matchMedia=()=>({matches:false})
const banner=makeBanner(fake)
const lookupPhoto=Function('Tr','V0','return '+between('const Ya=',',S0=').slice(9))(img,x=>x)
function render(dishes=jr){ix=0;return banner({dishes,picture:lookupPhoto,open:d=>clicked=d.name,selected:dishes!==jr,ranked:dishes!==jr})}
const shown=new Set()
for(let i=0;i<27;i++){
 const [card,rail]=render().children
 card.props.onClick()
 assert.equal(card.props['aria-label'],'Mở công thức '+clicked)
 assert.equal(card.children[0].children[0].props.src,'./food/'+img[clicked]+'.webp')
 shown.add(clicked)
 rail.children.at(-1).props.onClick()
}
assert.equal(shown.size,27)
assert.equal(render().children[0].props['aria-label'],'Mở công thức Bò lúc lắc khoai tây')
assert.equal(render([]).children[0].props.disabled,true)
assert(!render([jr[0]]).children[1])
console.log('27/27 banner links, wraparound, single and empty states OK')
