export type Lot = { id?: number; name: string; amount: number; unit: string; expiry: string | null }

export async function api(path: string, method = 'GET', body?: unknown, signal?: AbortSignal) {
  const image = body instanceof Blob
  const response = await fetch('/api/' + path, {
    method,
    signal,
    headers: { 'Content-Type': image ? body.type : 'application/json', 'X-Kitchen': '1' },
    body: image ? body : body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  })
  if (response.status === 401 && path === 'auth/me') return null
  const data = await response.json()
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('auth/'))
      window.dispatchEvent(new Event('session-ended'))
    const missing = data.detail?.missing as Lot[] | undefined
    throw new Error(
      missing
        ? 'Trong tủ còn thiếu ' +
            missing.map((i) => i.name + ' ' + i.amount + ' ' + i.unit).join(', ')
        : typeof data.detail === 'string'
          ? data.detail
          : 'Không lưu được dữ liệu.',
    )
  }
  return data
}
export function message(e: unknown) {
  return e instanceof Error && !(e instanceof SyntaxError || e instanceof TypeError)
    ? e.message
    : 'Không kết nối được máy chủ. Vui lòng thử lại.'
}
export const todayVN = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
export function requestId() {
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 15) | 64
  b[8] = (b[8] & 63) | 128
  return Array.from(
    b,
    (v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + v.toString(16).padStart(2, '0'),
  ).join('')
}
