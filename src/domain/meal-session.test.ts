import { describe, expect, it } from 'vitest'
import {
  aggregatePrepIngredients,
  applyChefDecision,
  getMealOrderSummary,
  selectDefaultMenuRecipeIds,
  toggleGuestOrder,
} from './meal-session'
import type { OrderItem, Recipe } from './types'

const RECIPES: Recipe[] = [
  {
    id: 'cake',
    householdId: 'h1',
    title: '海盐奥利奥可可裸蛋糕',
    status: 'regular',
    tags: [],
    ingredients: [
      { name: '鸡蛋', amount: '3个', group: 'main' },
      { name: '淡奶油', amount: '360g', group: 'main' },
    ],
    steps: [],
    createdBy: 'u1',
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'pudding',
    householdId: 'h1',
    title: '约克郡布丁',
    status: 'signature',
    tags: [],
    ingredients: [
      { name: '鸡蛋', amount: '2个', group: 'main' },
      { name: '牛奶', amount: '100g', group: 'main' },
    ],
    steps: [],
    createdBy: 'u1',
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'new-dish',
    householdId: 'h1',
    title: '待试做新菜',
    status: 'to_try',
    tags: [],
    ingredients: [],
    steps: [],
    createdBy: 'u1',
    createdAt: 1,
    updatedAt: 1,
  },
]

describe('meal-session domain', () => {
  it('selects only regular and signature recipes by default', () => {
    expect(selectDefaultMenuRecipeIds(RECIPES)).toEqual(['cake', 'pudding'])
  })

  it('merges duplicate guest orders into requesters list and toggles off cleanly', () => {
    let items: OrderItem[] = []
    items = toggleGuestOrder(items, 'cake', 'g1', '小明')
    expect(items).toHaveLength(1)
    expect(items[0]?.requesters).toEqual([{ guestId: 'g1', guestName: '小明' }])

    // Second guest requests same dish -> merged, never duplicated
    items = toggleGuestOrder(items, 'cake', 'g2', '小红')
    expect(items).toHaveLength(1)
    expect(items[0]?.requesters).toEqual([
      { guestId: 'g1', guestName: '小明' },
      { guestId: 'g2', guestName: '小红' },
    ])

    // First guest cancels -> only second guest remains
    items = toggleGuestOrder(items, 'cake', 'g1', '小明')
    expect(items[0]?.requesters).toEqual([{ guestId: 'g2', guestName: '小红' }])

    // Second guest cancels -> item removed
    items = toggleGuestOrder(items, 'cake', 'g2', '小红')
    expect(items).toHaveLength(0)
  })

  it('supports chef removing over-limit dish with reason, restoring, and chef adding dish', () => {
    let items = toggleGuestOrder([], 'cake', 'g1', '小明')
    items = applyChefDecision(items, {
      type: 'remove',
      recipeId: 'cake',
      reason: '甜点够啦，下次做',
    })
    expect(items[0]?.removedByChef).toBe(true)
    expect(items[0]?.chefRemovalReason).toBe('甜点够啦，下次做')

    items = applyChefDecision(items, { type: 'add', recipeId: 'pudding' })
    const summary = getMealOrderSummary(items, 1)
    expect(summary.activeCount).toBe(1)
    expect(summary.removedItems).toHaveLength(1)
    expect(summary.isOverLimit).toBe(false)

    items = applyChefDecision(items, { type: 'restore', recipeId: 'cake' })
    const summary2 = getMealOrderSummary(items, 1)
    expect(summary2.activeCount).toBe(2)
    expect(summary2.isOverLimit).toBe(true)
  })

  it('aggregates prep ingredients across active dishes by ingredient name', () => {
    const prep = aggregatePrepIngredients(['cake', 'pudding'], RECIPES)
    const eggEntry = prep.find((item) => item.name === '鸡蛋')
    expect(eggEntry).toEqual({
      name: '鸡蛋',
      group: 'main',
      details: [
        { recipeTitle: '海盐奥利奥可可裸蛋糕', amount: '3个' },
        { recipeTitle: '约克郡布丁', amount: '2个' },
      ],
    })
  })
})
