import type { Food, Motion, Shot } from './storyboard'

export function instructions(text: string) {
  return text
    .replace(/\r/g, '')
    .split(/\n+|(?<=[.!?])\s+|;+/)
    .map((line) =>
      line
        .trim()
        .replace(/^(?:[-*•]\s*|(?:bước\s*)?\d+\s*[.):\-]\s*)/iu, '')
        .trim(),
    )
    .filter(Boolean)
}

function fold(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'd')
    .replace(/\s+/g, ' ')
    .trim()
}
const names: Partial<Record<Food, string[]>> = {
  fish: ['cá', 'phi lê cá'],
  lemongrass: ['sả'],
  pineapple: ['dứa', 'khóm'],
  sprouts: ['giá đỗ', 'giá sống'],
  noodles: ['bún', 'bún tươi'],
  cucumber: ['dưa chuột', 'dưa leo'],
  gourd: ['bầu'],
  bitter: ['mướp đắng', 'khổ qua'],
  radish: ['củ cải'],
  aubergine: ['cà tím'],
  lemon: ['chanh'],
  beans: ['đậu cô ve', 'đậu que'],
  broccoli: ['bông cải xanh', 'súp lơ xanh'],
  cauliflower: ['súp lơ trắng', 'bông cải trắng'],
  potato: ['khoai tây'],
  beef: ['thịt bò', 'bò'],
  bulb: ['hành tây', 'củ hành tây'],
  tomato: ['cà chua'],
  egg: ['trứng', 'trứng gà', 'trứng vịt'],
  pork: ['thịt heo', 'thịt lợn', 'thịt băm', 'thịt ba chỉ'],
  chicken: ['thịt gà', 'gà', 'ức gà'],
  shrimp: ['tôm', 'tôm sú'],
  spinach: ['rau muống'],
  cabbage: ['bắp cải', 'cải bắp'],
  greens: ['cải xanh', 'rau cải', 'cải thìa'],
  carrot: ['cà rốt'],
  pumpkin: ['bí đỏ', 'bí ngô'],
  ginger: ['gừng'],
  garlic: ['tỏi'],
  rice: ['cơm', 'cơm nguội'],
  onion: ['hành lá', 'hành hoa'],
  tofu: ['đậu phụ', 'đậu hũ', 'tàu hũ'],
  mushroom: ['nấm', 'nấm hương', 'nấm rơm'],
}
const aliases = new Map<string, Food>()
for (const [key, words] of Object.entries(names)) {
  for (const word of words) aliases.set(fold(word), key as Food)
}
export const ingredientKind = (s:string) => aliases.get(fold(s))
const longestFirst = [...aliases.keys()].sort((a, b) => b.length - a.length)
const pattern = new RegExp('\\b(' + longestFirst.join('|') + ')\\b', 'g')
function unique(items: Food[]) {
  return [...new Set(items)]
}
function foods(text: string) {
  return unique(Array.from(text.matchAll(pattern), (m) => aliases.get(m[0])!))
}
const prep: Record<string, Motion> = {
  rua: 'wash',
  cat: 'chop',
  thai: 'chop',
  xat: 'chop',
  bam: 'mince',
  'dap dap': 'mince',
  bao: 'grate',
  got: 'peel',
  'tham kho': 'dry',
  'boc vo': 'peel',
  'tach toi': 'fluff',
  danh: 'whisk',
  khuay: 'whisk',
  dap: 'crack',
}
const verbs = [
  ...Object.keys(prep),
  'ap chao',
  'chien',
  'ran',
  'lat',
  'tro',
  'xao',
  'dao',
  'phi',
  'rang',
  'nau',
  'dun',
  'luoc',
  'om',
  'kho',
  'them',
  'cho',
  'do',
  'rot',
  'nem',
  'rac',
  'bay',
  'trinh bay',
  'muc',
  'don',
  'hap',
  'nuong',
  'uop',
  'tron',
]
const boundary = new RegExp(
  '(?:[,]+\\s*|\\s+(?:roi|sau do|va|tiep den)\\s+)(?=(?:' + verbs.join('|') + ')\\b)',
  'g',
)
const leading = new RegExp('^(' + verbs.join('|') + ')\\b')
const title = (food: Food) => names[food]?.[0] ?? 'đậu phụ'
export type Plan = { steps: string[]; rows: Shot[][]; missed: string[][] }

// Parse one recipe in order. Prep work stays off the heat until explicitly added.
export function compileRecipe(text: string): Plan {
  const steps = instructions(text)
  let pan: Food[] = [],
    last: Food[] = [],
    soup = false
  const missed: string[][] = []
  const rows = steps.map((line) => {
    const row: Shot[] = [],
      gaps: string[] = []
    missed.push(gaps)
    const emit = (motion: Motion, label: string, food: Food[]) => {
      if (!food.length) return
      row.push({ motion, label, food: [...food] })
    }
    const parts = fold(line.replace(/\bbỏ\s/giu, 'loại ').replace(/\bbơ\b/giu, 'butter'))
      .replace(/[.!?]+$/, '')
      .replace(/,\s*(roi|va|sau do) /g, ', ')
      .replace(/^(sau do|roi|tiep theo|cuoi cung),? /, '')
      .split(boundary)
    // Look ahead for shared objects in "rửa và cắt cải".
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i],
        verb = part.match(leading)?.[1] ?? ''
      const before = row.length
      let items = foods(part)
      if (!items.length && /^(xao|chien|ran) dau( vang|$)/.test(part) && last.includes('tofu'))
        items = ['tofu']
      if (!items.length && part === verb && verb in prep && parts[i + 1]) items = foods(parts[i + 1])
      if (
        !items.length &&
        (verb !== 'dao' || !pan.length) &&
        /^(cat|thai|bam|xao|rang|dao|chien|ran|lat|danh|rua|got)( nho| mong| deu| vang| toi| tan| chin| ky| thanh mieng)*$/.test(
          part,
        )
      )
        items = last
      if (/\b(khong|dung|tranh)\b/.test(part)) {
        gaps.push(part)
        continue
      }
      if (Object.hasOwn(prep, verb) && items.length && (verb !== 'khuay' || items.includes('egg'))) {
        let motion = prep[verb]
        if (verb === 'boc vo' && items.includes('shrimp')) motion = 'clean'
        if (motion === 'whisk' || motion === 'crack') {
          if (items.includes('egg'))
            emit(motion, motion === 'whisk' ? 'Đánh trứng' : 'Đập trứng', items)
        } else if (motion === 'fluff') {
          if (items.includes('rice')) emit(motion, 'Tách tơi cơm', ['rice'])
        } else
          for (const f of items) {
            const labels: Partial<Record<Motion, string>> = {
              chop: 'Thái',
              wash: 'Rửa',
              peel: 'Gọt vỏ',
              clean: 'Bóc vỏ',
              mince: 'Băm',
              grate: 'Bào sợi',
              dry: 'Thấm khô',
            }
            const action = labels[motion] ?? 'Sơ chế'
            if (motion === 'peel' && !['pumpkin', 'garlic', 'carrot', 'ginger', 'bulb'].includes(f))
              continue
            emit(
              motion,
              (verb === 'dap dap' ? 'Đập dập' : verb === 'boc vo' ? 'Bóc vỏ' : action) + ' ' + title(f),
              [f],
            )
          }
      } else if (/^(bay|muc|don|trinh bay)$/.test(verb)) {
        emit(soup ? 'serveSoup' : 'serve', 'Dọn món', pan)
      } else if (
        /^(nem|rac|them|cho|rot|do)$/.test(verb) &&
        /\b(nuoc mam|xi dau|nuoc tuong)\b/.test(part)
      ) {
        if (!soup) emit('sauce', 'Thêm gia vị', pan)
      } else if (/^(them|cho|rot|do)$/.test(verb) && /\bnuoc( soi| loc| dung)?( vao|$)/.test(part)) {
        soup = true
        pan = unique([...items, ...pan])
        emit('water', 'Thêm nước', pan)
      } else if (
        /^(nem|rac|them|cho)$/.test(verb) &&
        (/\b(muoi|duong|gia vi|hat nem|tieu)\b/.test(part) || verb === 'nem')
      ) {
        emit(soup ? 'saltSoup' : 'salt', 'Nêm gia vị', pan)
      } else if (/^(rac|them|cho)$/.test(verb) && items.includes('onion')) {
        emit(soup ? 'herbsSoup' : 'herbs', 'Rắc hành lá', pan)
        pan = unique([...pan, 'onion'])
      } else if (/^(them|cho|rot|do)$/.test(verb) && items.includes('egg') && pan.length) {
        emit(soup ? 'eggSoup' : 'egg', 'Thêm trứng', pan)
        pan = unique(['egg', ...pan])
      } else if (/^(chien|ran|ap chao|lat|tro)$/.test(verb)) {
        if (items.includes('egg') || (pan.includes('omelette') && /^(lat|tro)$/.test(verb))) {
          pan = ['omelette']
          emit('flip', 'Chiên trứng', pan)
        } else if (items.length) {
          pan = items
          emit('fry', 'Chiên ' + title(items[0]), pan)
          pan = pan.map((f) => (f === 'tofu' ? 'gold' : f))
        }
        soup = false
      } else if (/^(phi|xao|dao|rang|nau|dun|luoc|om|kho|them|cho|do|khuay)$/.test(verb)) {
        const continuing =
          /^(dao|dun|nau|khuay|rang|xao)( soi| deu| chin| ky| mem| toi| nhe| tiep| den khi| cho| thom| nong| hon hop)*$/.test(
            part,
          )
        if (items.length || continuing) {
          if (/^(phi|xao|rang)$/.test(verb)) soup = false
          if (/^(nau|dun|luoc|om|kho)$/.test(verb)) soup = true

          pan = unique([...items, ...pan])
          const action = soup
            ? 'Nấu'
            : verb === 'phi'
              ? 'Phi'
              : verb === 'rang'
                ? 'Rang'
                : verb === 'dao' || !items.length
                  ? 'Đảo'
                  : 'Xào'
          emit(
            soup ? 'boil' : 'stir',
            action + (items.length ? ' ' + title(items[0]) : soup ? ' trên bếp' : ' đều'),
            pan,
          )
        }
      }
      if (row.length === before) gaps.push(part)
      else if (
        part
          .split(/\s+(?:va|cung voi)\s+/)
          .slice(1)
          .some((chunk) => !foods(chunk).length)
      )
        gaps.push(part)
      else if (items.length) last = items
    }
    return row
  })
  return { steps, rows, missed }
}
