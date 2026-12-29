// Both ONNX exports provide center x,y,width,height followed by class scores.
export function boxes(data, dims, classes, width, height, minScore = .25, only = -1) {
  const [batch, channels, n] = dims
  if (batch!==1 || channels!==classes+4 || n!==8400 || data.length!==channels*n)
    throw Error('Unexpected model output')
  const left = Math.floor((640-width)/2), top = Math.floor((640-height)/2)
  const clip = x=>Math.max(0,Math.min(1,x))
  const hits=[]
  for(let i=0;i<n;i++){
    let id=-1,score=0
    for(let k=0;k<classes;k++){
      const s=data[(k+4)*n+i]
      if(s>score){id=k;score=s}
    }
    if(only!==-1 && id!==only) continue
    if(score<minScore || score>1) continue
    const x=data[i]-left, y=data[n+i]-top, w=data[n*2+i]/2, h=data[n*3+i]/2
    const x1=clip((x-w)/width),x2=clip((x+w)/width)
    const y1=clip((y-h)/height),y2=clip((y+h)/height)
    if(x2>x1 && y2>y1) hits.push({id,score,x1,y1,x2,y2})
  }
  const kept=[]
  for(const a of hits.sort((a,b)=>b.score-a.score)){
    if(kept.some(b=>{
      const overlap=Math.max(0,Math.min(a.x2,b.x2)-Math.max(a.x1,b.x1))*
        Math.max(0,Math.min(a.y2,b.y2)-Math.max(a.y1,b.y1))
      const union=(a.x2-a.x1)*(a.y2-a.y1)+(b.x2-b.x1)*(b.y2-b.y1)-overlap
      return overlap/union>(a.id === b.id ? .5 : .85)
    })) continue
    kept.push(a)
    if(kept.length>=100) break
  }
  return kept
}
