export const normalize = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim()

// Preserve typed accents on ambiguous short words, e.g. cá, cà, cả.
export function matcher(query: string) {
  const words = query.normalize('NFC').toLowerCase().trim().split(/\s+/)
  return (source: string) => {
    const exact = source.normalize('NFC').toLowerCase().split(/[\s|]+/)
    const plain = normalize(source)
    return words.every(w => ['cá','cà','cả'].includes(w) ? exact.includes(w) : plain.includes(normalize(w)))
  }
}
