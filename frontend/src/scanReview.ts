// Input is grouped by label, with detections ordered by confidence.
export function splitScan<T extends { name: string; top_confidence: number }>(list: T[]) {
  const primary: T[] = []
  const review: T[] = []
  const seen = new Set<string>()
  for (const item of [...list].sort((a,b) => b.top_confidence - a.top_confidence)) {
    const p = item.top_confidence
    if (!Number.isFinite(p) || p < .15 || p > 1 || seen.has(item.name)) continue
    seen.add(item.name)
    if (p >= .25) primary.push(item)
    else if (review.length < 3) review.push(item)
  }
  return { primary, review }
}
