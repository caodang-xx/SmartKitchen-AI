export const deepNames:Record<number,string> = {
  3:'Mướp đắng', 4:'Bầu', 29:'Khoai tây', 30:'Củ cải'
}

export function additions<T extends {name:string;top_confidence:number}>(
  hits:T[], existing:string[], canonical:(name:string)=>string
) {
  const seen = new Set(existing.map(canonical))
  return hits.filter(hit => {
    const key = canonical(hit.name)
    if (!Object.values(deepNames).includes(hit.name) || seen.has(key) ||
        !(hit.top_confidence >= .25 && hit.top_confidence <= 1)) return false
    seen.add(key)
    return true
  })
}
