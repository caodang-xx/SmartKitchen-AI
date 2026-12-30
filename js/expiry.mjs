export function classify(lots,today){
 const end=new Date(Date.parse(today+'T00:00:00Z')+172800000).toISOString().slice(0,10)
 const urgent=[],past=[],undated=[],later=[]
 for(const lot of lots){
  if(!(lot.amount>0))continue
  if(!lot.expiry)undated.push(lot)
  else if(lot.expiry<today)past.push(lot)
  else if(lot.expiry<=end)urgent.push(lot)
  else later.push(lot)
 }
 urgent.sort((a,b)=>a.expiry.localeCompare(b.expiry))
 return {urgent,past,undated,later,end}
}
export function describe(lot,today){
 if(!lot.expiry)return 'Chưa đặt hạn'
 const d=(Date.parse(lot.expiry)-Date.parse(today))/86400000
 return d<0?'Quá hạn · bỏ qua':d===0?'Hết hạn hôm nay':d===1?'Hết hạn ngày mai':d===2?'Còn 2 ngày':'Hạn dùng'
}
export function alertText(groups,today){
 const details=[]
 if(groups.urgent.length){
  const names=[...new Set(groups.urgent.map(l=>l.name))]
  const suffix=names.length>3?' và '+(names.length-3)+' loại khác':''
  details.push('Dùng trước · '+names.slice(0,3).join(', ')+suffix)
  details.push(describe(groups.urgent[0],today)+' · '+groups.urgent[0].name)
 }
 if(groups.past.length)details.push(groups.past.length+' lô quá hạn đã được loại khỏi lượng có sẵn')
 return details
}
