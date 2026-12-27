import { compileRecipe, ingredientKind } from './compiler.ts'
import actions from './actions.json' with {type:'json'}
import sample from '../dishes.json' with {type:'json'}
import type { Dish } from '../catalog'

export type Food =
  | 'fish' | 'lemongrass' | 'pineapple' | 'sprouts' | 'noodles' | 'cucumber'
  | 'gourd' | 'bitter' | 'radish' | 'aubergine' | 'lemon' | 'beans' | 'broccoli' | 'cauliflower' | 'potato'
  | 'beef'
  | 'bulb'
  | 'tomato'
  | 'egg'
  | 'onion'
  | 'shrimp'
  | 'pork'
  | 'chicken'
  | 'tofu'
  | 'gold'
  | 'rice'
  | 'garlic'
  | 'cabbage'
  | 'greens'
  | 'spinach'
  | 'carrot'
  | 'pumpkin'
  | 'ginger'
  | 'mushroom'
  | 'omelette'
export type Motion =
  | 'stuff' | 'steam' | 'roast'
  | 'chop'
  | 'mince'
  | 'grate'
  | 'peel'
  | 'dry'
  | 'clean'
  | 'wash'
  | 'crack'
  | 'whisk'
  | 'fluff'
  | 'stir'
  | 'fry'
  | 'flip'
  | 'boil'
  | 'water'
  | 'egg'
  | 'eggSoup'
  | 'salt'
  | 'sauce'
  | 'herbs'
  | 'herbsSoup'
  | 'saltSoup'
  | 'serve'
  | 'serveSoup'
export type Shot = { motion: Motion; label: string; food: Food[] }
export const shot = (motion: Motion, label: string, ...food: Food[]): Shot => ({ motion, label, food })
const garlic = shot('mince', 'Băm tỏi', 'garlic')
const fragrant = shot('stir', 'Phi thơm tỏi', 'garlic')
const onions = shot('chop', 'Cắt hành lá', 'onion')
const whisk = shot('whisk', 'Đánh tan trứng', 'egg')
const fluff = shot('fluff', 'Tách tơi cơm', 'rice')
const tofu = shot('chop', 'Cắt đậu phụ', 'tofu')
const tomato = shot('chop', 'Thái cà chua', 'tomato')
const soften = shot('stir', 'Xào mềm cà chua', 'tomato')
const ginger = shot('grate', 'Thái sợi gừng', 'ginger')
const washOnions = shot('wash', 'Rửa hành lá', 'onion')
const mushroom = shot('chop', 'Sơ chế nấm', 'mushroom')
const pumpkin = [shot('peel', 'Gọt bí đỏ', 'pumpkin'), shot('chop', 'Cắt miếng bí đỏ', 'pumpkin')]

// One row per instruction. The order of food in a shot also determines what goes on top.
const stories: Record<string, Shot[][]> = {
  'Trứng xào cà chua': [
    [shot('chop', 'Thái cà chua múi cau', 'tomato'), whisk],
    [soften],
    [
      shot('egg', 'Rót trứng vào chảo', 'tomato'),
      shot('stir', 'Đảo trứng với cà chua', 'tomato', 'egg'),
      shot('salt', 'Nêm vừa ăn', 'tomato', 'egg'),
    ],
  ],
  'Canh trứng cà chua': [
    [tomato, onions, whisk],
    [soften, shot('water', 'Thêm nước', 'tomato'), shot('boil', 'Đun sôi', 'tomato')],
    [
      shot('eggSoup', 'Rót trứng vào canh', 'tomato'),
      shot('boil', 'Khuấy nhẹ, nấu chín', 'tomato', 'egg'),
      shot('herbsSoup', 'Thêm hành lá', 'tomato', 'egg'),
    ],
  ],
  'Đậu sốt cà chua': [
    [tofu, tomato, onions],
    [shot('fry', 'Rán vàng đậu', 'tofu')],
    [
      soften,
      shot('water', 'Thêm đậu và chút nước', 'tomato', 'gold'),
      shot('boil', 'Om đậu với cà chua', 'tomato', 'gold'),
      shot('herbsSoup', 'Rắc hành lá', 'tomato', 'gold'),
    ],
  ],
  'Rau muống xào tỏi': [
    [shot('wash', 'Nhặt và rửa rau muống', 'spinach'), shot('mince', 'Đập dập tỏi', 'garlic')],
    [
      fragrant,
      shot('stir', 'Xào rau muống lửa lớn', 'spinach', 'garlic'),
      shot('salt', 'Nêm muối', 'spinach', 'garlic'),
    ],
  ],
  'Trứng chiên hành': [
    [onions, shot('crack', 'Đập trứng vào bát', 'egg')],
    [shot('whisk', 'Đánh trứng với hành và nước mắm', 'egg', 'onion')],
    [shot('flip', 'Lật trứng, chiên đều hai mặt', 'omelette')],
  ],
  'Thịt rang tỏi': [
    [shot('peel', 'Bóc vỏ tỏi', 'garlic'), garlic],
    [shot('chop', 'Thái thịt mỏng', 'pork'), shot('stir', 'Rang thịt chín kỹ', 'pork')],
    [
      shot('sauce', 'Thêm tỏi và nước mắm', 'pork', 'garlic'),
      shot('salt', 'Thêm chút đường', 'pork', 'garlic'),
      shot('stir', 'Đảo thịt cho thơm', 'pork', 'garlic'),
    ],
  ],
  'Bắp cải xào cà rốt': [
    [shot('chop', 'Thái nhỏ bắp cải', 'cabbage'), shot('grate', 'Bào sợi cà rốt', 'carrot'), garlic],
    [
      fragrant,
      shot('stir', 'Xào cà rốt', 'carrot', 'garlic'),
      shot('stir', 'Thêm bắp cải', 'cabbage', 'carrot', 'garlic'),
    ],
    [
      shot('stir', 'Đảo đều rau củ', 'cabbage', 'carrot', 'garlic'),
      shot('salt', 'Nêm muối', 'cabbage', 'carrot', 'garlic'),
    ],
  ],
  'Canh bí đỏ thịt băm': [
    [...pumpkin, washOnions],
    [shot('mince', 'Băm thịt', 'pork'), shot('stir', 'Xào thịt chín kỹ', 'pork')],
    [
      shot('water', 'Thêm nước và bí', 'pumpkin', 'pork'),
      shot('boil', 'Nấu mềm bí', 'pumpkin', 'pork'),
      shot('herbsSoup', 'Thêm hành lá', 'pumpkin', 'pork'),
    ],
  ],
  'Đậu phụ chiên mắm tỏi': [
    [tofu, shot('dry', 'Thấm khô đậu', 'tofu'), garlic],
    [shot('fry', 'Chiên vàng đậu', 'tofu')],
    [
      fragrant,
      shot('sauce', 'Thêm nước mắm pha loãng', 'garlic'),
      shot('salt', 'Thêm chút đường', 'garlic'),
      shot('stir', 'Đảo đậu với mắm tỏi', 'gold', 'garlic'),
    ],
  ],
  'Bắp cải xào trứng': [
    [shot('wash', 'Rửa bắp cải', 'cabbage'), whisk],
    [shot('stir', 'Xào mềm bắp cải', 'cabbage')],
    [
      shot('egg', 'Cho trứng vào chảo', 'cabbage'),
      shot('stir', 'Đảo đến khi trứng chín', 'cabbage', 'egg'),
    ],
  ],
  'Cơm rang trứng': [
    [whisk, onions, fluff],
    [shot('stir', 'Đảo trứng chín', 'egg'), shot('stir', 'Thêm cơm, rang tơi', 'rice', 'egg')],
    [shot('salt', 'Nêm vừa miệng', 'rice', 'egg'), shot('herbs', 'Rắc hành lá', 'rice', 'egg')],
  ],
  'Gà xào gừng': [
    [ginger, onions],
    [shot('chop', 'Thái thịt gà', 'chicken')],
    [
      shot('stir', 'Phi thơm gừng', 'ginger'),
      shot('sauce', 'Thêm gà và nước mắm', 'chicken', 'ginger'),
      shot('stir', 'Xào gà chín kỹ', 'chicken', 'ginger'),
    ],
    [shot('herbs', 'Thêm hành lá', 'chicken', 'ginger')],
  ],
  'Canh bí đỏ nấu tôm': [
    [washOnions, shot('clean', 'Bóc vỏ tôm', 'shrimp')],
    pumpkin,
    [
      shot('boil', 'Nấu mềm bí', 'pumpkin'),
      shot('boil', 'Thêm tôm, nấu chín kỹ', 'pumpkin', 'shrimp'),
      shot('herbsSoup', 'Rắc hành lá', 'pumpkin', 'shrimp'),
    ],
  ],
  'Tôm rang tỏi': [
    [shot('clean', 'Bóc vỏ, bỏ chỉ lưng tôm', 'shrimp'), garlic],
    [
      fragrant,
      shot('sauce', 'Thêm tôm và nước mắm', 'shrimp', 'garlic'),
      shot('stir', 'Rang tôm chín kỹ', 'shrimp', 'garlic'),
    ],
  ],
  'Cơm rang rau củ': [
    [fluff, garlic, shot('wash', 'Rửa rau củ', 'carrot', 'cabbage')],
    [fragrant, shot('stir', 'Xào rau củ', 'carrot', 'cabbage', 'garlic')],
    [shot('stir', 'Rang nóng đều cơm', 'rice', 'carrot', 'cabbage')],
  ],
  'Canh cải thịt băm': [
    [
      shot('wash', 'Rửa cải', 'greens'),
      shot('chop', 'Cắt cải', 'greens'),
      shot('mince', 'Đập dập gừng', 'ginger'),
    ],
    [
      shot('stir', 'Xào thịt với gừng', 'pork', 'ginger'),
      shot('water', 'Thêm nước', 'pork', 'ginger'),
      shot('boil', 'Đun sôi, nấu mềm cải', 'greens', 'pork', 'ginger'),
    ],
  ],
  'Cải xanh xào tỏi': [
    [shot('wash', 'Rửa cải xanh', 'greens'), shot('chop', 'Cắt khúc cải', 'greens'), garlic],
    [
      fragrant,
      shot('stir', 'Xào chín cải', 'greens', 'garlic'),
      shot('salt', 'Nêm muối', 'greens', 'garlic'),
    ],
  ],
  'Nấm xào đậu phụ': [
    [mushroom, tofu, garlic],
    [shot('fry', 'Áp chảo đậu', 'tofu')],
    [
      shot('stir', 'Xào nấm với tỏi', 'mushroom', 'garlic'),
      shot('stir', 'Trộn cùng đậu', 'gold', 'mushroom', 'garlic'),
      shot('salt', 'Nêm vừa ăn', 'gold', 'mushroom', 'garlic'),
    ],
  ],
  'Cháo gà': [
    [ginger, onions],
    [shot('boil', 'Nấu nhừ cơm với gừng', 'rice', 'ginger')],
    [
      shot('boil', 'Thêm gà, nấu chín kỹ', 'rice', 'chicken', 'ginger'),
      shot('herbsSoup', 'Thêm hành lá', 'rice', 'chicken', 'ginger'),
    ],
  ],
  'Canh nấm đậu phụ': [
    [mushroom, tofu, onions],
    [
      shot('boil', 'Nấu chín nấm', 'mushroom'),
      shot('boil', 'Đun nóng đậu', 'mushroom', 'tofu'),
      shot('saltSoup', 'Nêm muối', 'mushroom', 'tofu'),
      shot('herbsSoup', 'Rắc hành lá', 'mushroom', 'tofu'),
    ],
  ],
}

// The authored scenes are valid only for these exact instructions, even after a dataset edit.
const scriptedText: Record<string, string> = {
  'Trứng xào cà chua':
    'Thái múi cau cà chua và đánh tan trứng. Xào cà chua cho mềm. Đổ trứng đã đánh vào, đảo đến khi chín hẳn rồi nêm vừa ăn.',
  'Canh trứng cà chua':
    'Thái cà chua, cắt nhỏ hành lá và đánh trứng. Xào cà chua, thêm nước và đun sôi. Rót trứng đã đánh, khuấy nhẹ, nấu chín rồi thêm hành.',
  'Đậu sốt cà chua':
    'Cắt đậu miếng vừa ăn, thái cà chua và hành lá. Rán đậu vàng nhẹ. Nấu mềm cà chua, thêm đậu và chút nước, om cho thấm rồi rắc hành.',
  'Rau muống xào tỏi':
    'Nhặt, rửa rau muống và đập dập tỏi. Phi thơm tỏi, cho rau vào xào lửa lớn đến chín rồi nêm muối.',
  'Trứng chiên hành':
    'Thái nhỏ hành lá, đập trứng vào bát. Đánh trứng với hành thái nhỏ và chút nước mắm. Chiên chín đều hai mặt.',
  'Thịt rang tỏi':
    'Bóc vỏ và băm tỏi. Thái thịt mỏng, rang chín kỹ. Thêm tỏi băm, nước mắm và chút đường, đảo đến khi thơm.',
  'Bắp cải xào cà rốt':
    'Thái nhỏ bắp cải, bào sợi cà rốt và băm tỏi. Phi tỏi, xào cà rốt thái sợi trước rồi thêm bắp cải. Đảo chín và nêm muối.',
  'Canh bí đỏ thịt băm':
    'Gọt bí, cắt miếng nhỏ và rửa hành lá. Băm thịt và xào chín kỹ. Thêm nước và bí cắt nhỏ, nấu mềm rồi cho hành lá.',
  'Đậu phụ chiên mắm tỏi':
    'Cắt đậu thành miếng, thấm khô và băm tỏi. Chiên vàng đậu. Phi tỏi, thêm nước mắm pha loãng với chút đường rồi đảo cùng đậu.',
  'Bắp cải xào trứng':
    'Rửa bắp cải, đánh trứng trong bát. Xào bắp cải thái sợi đến mềm. Cho trứng đã đánh vào và đảo đến khi trứng chín hẳn.',
  'Cơm rang trứng':
    'Đánh trứng, cắt nhỏ hành lá và tách tơi cơm. Đảo trứng chín, thêm cơm và rang tơi. Nêm vừa miệng rồi thêm hành.',
  'Gà xào gừng':
    'Thái sợi gừng và cắt hành lá. Thái gà thành miếng nhỏ. Phi gừng, thêm gà, nêm nước mắm và xào chín kỹ. Thêm hành.',
  'Canh bí đỏ nấu tôm':
    'Rửa hành lá, chuẩn bị tôm bóc vỏ. Gọt và cắt bí. Nấu bí mềm trong nước, thêm tôm bóc vỏ và nấu chín kỹ, rắc hành.',
  'Tôm rang tỏi':
    'Bóc vỏ tôm, bỏ chỉ lưng và băm tỏi. Phi tỏi, thêm tôm và rang chín kỹ với chút nước mắm.',
  'Cơm rang rau củ':
    'Tách tơi cơm, băm tỏi và rửa rau củ. Phi tỏi, xào cà rốt và bắp cải thái nhỏ. Thêm cơm và rang nóng đều.',
  'Canh cải thịt băm':
    'Rửa và cắt cải, đập dập gừng. Xào chín thịt băm với gừng, đổ nước vào đun sôi rồi cho cải vào nấu mềm.',
  'Cải xanh xào tỏi': 'Rửa cải, cắt khúc và băm tỏi. Phi thơm tỏi, cho cải vào xào chín với ít muối.',
  'Nấm xào đậu phụ':
    'Sơ chế nấm, cắt đậu và băm tỏi. Áp chảo đậu. Xào chín nấm với tỏi rồi trộn cùng đậu và nêm vừa ăn.',
  'Cháo gà':
    'Thái sợi gừng và cắt nhỏ hành lá. Nấu cơm với nước và gừng đến khi nhừ. Thêm thịt gà thái nhỏ, đun chín kỹ rồi thêm hành.',
  'Canh nấm đậu phụ':
    'Sơ chế nấm, thái đậu thành khối và cắt hành lá. Nấu chín nấm trong nước sôi, cho đậu vào đun nóng đều, nêm muối và rắc hành.',
}
const labels: Partial<Record<Motion,string>> = {
  serve:'Dọn món', serveSoup:'Múc ra tô', eggSoup:'Rót trứng vào canh',
  peel:'Gọt vỏ', mince:'Băm nhỏ', stir:'Đảo trên chảo', boil:'Nấu trong nồi', chop:'Cắt nguyên liệu',
  egg:'Cho trứng vào', stuff:'Cho nhân vào giữa', whisk:'Đánh trứng', herbsSoup:'Hoàn thiện món nước',
  sauce:'Rưới gia vị', roast:'Nướng chín', fry:'Chiên vàng', herbs:'Thêm rau thơm', wash:'Rửa sạch',
  clean:'Sơ chế tôm', steam:'Hấp chín', flip:'Trở trứng', water:'Thêm nước', salt:'Nêm gia vị'
}
export function getStory(dish: Pick<Dish, 'name' | 'steps'>) {
  if (scriptedText[dish.name] === dish.steps.trim()) return { rows: stories[dish.name], missed: [] }
  const recipe = sample.find(d=>d.name===dish.name && d.steps===dish.steps.trim())
  const codes = (actions as Record<string,string>)[dish.name]
  if (recipe && codes) {
    const rows = codes.split(' ').map(code=>{
      const motion = code.split(/\d/)[0] as Motion
      const food = Array.from(code.slice(motion.length),i=>ingredientKind(recipe.items[Number(i)]))
      return [shot(motion,labels[motion]!,...food.filter((f):f is Food=>!!f))]
    })
    return {rows,missed:[]}
  }
  return compileRecipe(dish.steps)
}
