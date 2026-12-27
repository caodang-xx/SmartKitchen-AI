import { guestPlan } from './src/menuLogic.ts'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const dishes = JSON.parse(readFileSync(new URL('./src/dishes.json',import.meta.url)))
const settings = {days:1,people:2,max_minutes:120,max_repeats:1,budget:0,avoid:[],personalize:false}
const stock = Object.fromEntries(dishes.flatMap(d=>d.items.map((n,i)=>[n,d.amounts[i]])))
for (const d of dishes) d.items.forEach((n,i)=>stock[n]=Math.max(stock[n], d.amounts[i]))
let base=0,personal=0
for(const liked of dishes){
  for(const personalize of [false,true]){
    const plan=guestPlan({...settings,personalize},dishes,stock,[liked.name],'2026-12-27')
    assert.equal(plan.estimated_vnd,0)
    if(plan.meals[0].dish===liked.name) personalize ? personal++ : base++
  }
}
console.log({scenarios:dishes.length,base,personal})
