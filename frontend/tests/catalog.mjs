import test from 'node:test'
import assert from 'node:assert/strict'
import {getStory} from '../src/cooking/storyboard.ts'
import {instructions,ingredientKind} from '../src/cooking/compiler.ts'
import sample from '../src/dishes.json' with {type:'json'}
import actions from '../src/cooking/actions.json' with {type:'json'}

test('every recipe step has an illustration and the new scene codes resolve',()=>{
  assert.ok(sample.length>=50)
  for(const dish of sample){
    const {rows}=getStory(dish)
    assert.equal(rows.length,instructions(dish.steps).length,dish.name)
    for (const item of dish.items) assert.ok(ingredientKind(item),item)
    rows.forEach((row,i)=>{
      assert.ok(row.length && row.every(s=>s.label),dish.name)
      if(Object.hasOwn(actions,dish.name)){
        const code=actions[dish.name].split(' ')[i]
        assert.equal(row[0].food.length,code.match(/\d/g).length,code)
      }
    })
  }
})
