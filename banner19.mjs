// Keep filtered menus in their original order, with a varied lineup for the full kitchen.
const lead=['Bò lúc lắc khoai tây','Canh trứng cà chua','Trứng cuộn cà rốt','Tôm rang tỏi','Nộm dưa chuột cà rốt','Cà tím nướng mỡ hành','Canh bí đỏ nấu tôm','Bò cuộn nấm áp chảo','Bông cải xanh xào tôm']
export function featured(dishes,ranked){
 if(ranked)return dishes
 const priority=d=>{const i=lead.indexOf(d.name);return i<0?lead.length:i}
 return [...dishes].sort((a,b)=>priority(a)-priority(b))
}
const paths={prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',play:'M7 4l12 8-12 8Z',pause:'M8 5v14M16 5v14',open:'M4 12h16M13 5l7 7-7 7'}
export function makeBanner(React){
 const {createElement:h,useState,useEffect,useRef}=React
 const icon=name=>h('svg',{width:20,height:20,viewBox:'0 0 24 24','aria-hidden':true,stroke:'currentColor',strokeWidth:2,strokeLinecap:'round',strokeLinejoin:'round',fill:'none'},h('path',{d:paths[name]}))
 return function Suggestions({dishes,picture:lookup,open,ranked,selected}){
   const picture=dish=>lookup(dish.name)
   const deck=featured(dishes,ranked)
   const count=deck.length,signature=JSON.stringify(deck.map(x=>x.name))
   const [slot,setSlot]=useState({index:0,signature})
   const index=slot.signature===signature?slot.index:0
   const [pause,setPause]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
   const [hold,setHold]=useState(false)
   const [visible,setVisible]=useState(false)
   const root=useRef(null),touch=useRef(null),ignore=useRef(0)
   const item=deck[index],running=visible&&!pause&&!hold&&count>1
   const step=amount=>setSlot({signature,previous:index,index:(index+amount+count)%count})
   useEffect(()=>{
     let inView=true
     const update=()=>setVisible(inView&&!document.hidden&&!document.querySelector('dialog[open],[aria-modal="true"]'))
     const watch=new MutationObserver(update)
     watch.observe(document.body,{attributeFilter:['open','aria-modal'],subtree:true,childList:true})
     const view=typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;update()}):null
     view?.observe(root.current)
     document.addEventListener('visibilitychange',update)
     update()
     return ()=>{view?.disconnect();watch.disconnect();document.removeEventListener('visibilitychange',update)}
   },[])
   useEffect(()=>{
     if(!running)return
     const next=setTimeout(()=>step(1),6000)
     return ()=>clearTimeout(next)
   },[running,index,signature])
   useEffect(()=>{
     if(count>1){const next=new Image();next.src=picture(deck[(index+1)%count])}
   },[index,signature])
   const button=(title,glyph,fn)=>h('button',{type:'button','aria-label':title,title,onClick:fn},icon(glyph))
   const url=item?picture(item):'./food/table17.webp'
   const tag=selected?(item?.plan?.missing.length?'Gợi ý từ tủ bếp':'Có thể nấu ngay'):'Món gợi ý'
   return h('div',{ref:root,className:'cover feast'+(running?' running':''),role:'region','aria-label':'Gợi ý món ăn','aria-roledescription':'Băng chuyền'},
     h('button',{type:'button',className:'feast-main',disabled:!item,'aria-label':item?'Mở công thức '+item.name:'Không có món phù hợp',
       onFocus:e=>{if(e.target.matches(':focus-visible'))setHold(true)},onBlur:()=>setHold(false),
       onTouchStart:e=>{const t=e.touches[0];touch.current=[t.clientX,t.clientY];setHold(true)},
       onTouchCancel:()=>{touch.current=null;setHold(false)},
       onTouchEnd:e=>{setHold(false);if(!touch.current)return
         const t=e.changedTouches[0],dx=t.clientX-touch.current[0],dy=t.clientY-touch.current[1];touch.current=null
         if(count>1&&Math.abs(dx)>Math.max(36,Math.abs(dy)*1.4)){ignore.current=performance.now()+400;step(dx<0?1:-1)}},
       onClick:()=>{if(item&&performance.now()>=ignore.current)open(item)}},
       h('span',{className:'feast-pic'},...([index,slot.previous].slice(0,count>1&&slot.signature===signature&&slot.previous!=null?2:1).map((delta,i)=>{
         const dish=deck[delta]
         return h('img',{key:dish?.name||'empty',src:i?picture(dish):url,alt:'',className:i?'past':'cover-photo',fetchPriority:i?'low':'high',draggable:false})
       }))),
       item&&h('span',{className:'feast-label',key:item.name},h('span',{className:'feast-tag'},tag,' · ',item.time,' phút'),h('span',{className:'feast-title'},item.name,icon('open')))),
     count>1&&h('div',{className:'feast-rail'},
       h('span',{className:'feast-number'},String(index+1).padStart(2,'0')),
       h('span',{className:'feast-track','aria-hidden':true},running&&h('i',{key:item.name})),
       h('span',{className:'feast-total'},String(count).padStart(2,'0')),
       button('Món trước','prev',()=>step(-1)),
       button(pause?'Tự chuyển món':'Tạm dừng chuyển món',pause?'play':'pause',()=>setPause(!pause)),
       button('Món tiếp theo','next',()=>step(1))))
 }
}
