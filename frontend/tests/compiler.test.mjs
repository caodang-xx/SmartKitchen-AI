import test from 'node:test'
import assert from 'node:assert/strict'
import { compileRecipe, instructions } from '../src/cooking/compiler.ts'
test('numbered steps, line breaks and decimals', () => {
  assert.deepEqual(instructions('1. Thái 0.5 kg thịt bò.\nBước 2: Xào bò; 3) Bày ra đĩa.'), [
    'Thái 0.5 kg thịt bò.',
    'Xào bò',
    'Bày ra đĩa.',
  ])
})
test('cooking state persists between clauses, separate from prep', () => {
  const p = compileRecipe(
    'Thái thịt bò. Cắt hành tây và băm tỏi. Phi thơm tỏi, cho thịt bò vào xào. Thêm hành tây rồi đảo đều. Nêm vừa ăn. Bày ra đĩa.',
  )
  assert.deepEqual(
    p.rows.map((r) => r.length),
    [1, 2, 2, 2, 1, 1],
  )
  assert.deepEqual(p.rows[2][1].food, ['beef', 'garlic'])
  assert.deepEqual(p.rows[5][0].food, ['bulb', 'beef', 'garlic'])
  assert.equal(p.missed.flat().length, 0)
})
test('soups, common aliases and unaccented text', () => {
  const p = compileRecipe(
    'Rua va cat ca chua. Xao ca chua, them nuoc va dun soi. Rot trung vao, rac hanh la.',
  )
  assert.deepEqual(
    p.rows.flat().map((s) => s.motion),
    ['wash', 'chop', 'stir', 'water', 'boil', 'eggSoup', 'herbsSoup'],
  )
  assert.deepEqual(
    compileRecipe('Thái thịt heo và đậu hũ.').rows[0].map((s) => s.food[0]),
    ['pork', 'tofu'],
  )
})
test('skip unknown or negated actions, flag partial steps', () => {
  const p = compileRecipe(
    'Thái thịt bò. Nướng cá hồi. Không xào thịt bò. Thái cà chua rồi hấp cá. Xào mực.',
  )
  assert.deepEqual(
    p.rows.map((r) => r.length),
    [1, 0, 0, 1, 0],
  )
  assert.deepEqual(
    p.missed.map((r) => r.length),
    [0, 1, 1, 1, 1],
  )
})
test('separate recipes never share pan state', () => {
  compileRecipe('Phi tỏi.')
  assert.equal(compileRecipe('Nêm muối.').rows[0].length, 0)
})
test('cá is now supported alongside cà chua', () => {
  const p = compileRecipe('Xào cá với cà chua.')
  assert.deepEqual(p.rows[0][0].food, ['fish','tomato'])
})
