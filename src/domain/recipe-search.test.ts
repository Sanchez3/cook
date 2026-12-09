import { describe, expect, it } from 'vitest'
import { filterRecipes } from './recipe-search'
import type { Recipe } from './types'

const SAMPLE_RECIPES: Recipe[] = [
  {
    id: 'r1',
    householdId: 'h1',
    title: '王刚版红烧肉',
    category: 'stew_soup',
    tags: ['下饭', '周末大菜'],
    status: 'signature',
    ingredients: [
      { name: '五花肉', amount: '500g', group: 'main' },
      { name: '冰糖', amount: '30g', group: 'seasoning' },
    ],
    steps: [],
    familyNote: '少放一点冰糖更不腻',
    createdBy: 'm1',
    createdAt: 1000,
    updatedAt: 2000,
  },
  {
    id: 'r2',
    householdId: 'h1',
    title: '土豆炖牛腩',
    category: 'stew_soup',
    tags: ['下饭', '孩子爱吃'],
    status: 'regular',
    ingredients: [
      { name: '牛腩', amount: '600g', group: 'main' },
      { name: '土豆', amount: '2个', group: 'side' },
    ],
    steps: [],
    createdBy: 'm1',
    createdAt: 1500,
    updatedAt: 3000,
  },
  {
    id: 'r3',
    householdId: 'h1',
    title: '空气炸锅蒜香鸡翅',
    category: 'stir_fry',
    tags: ['空气炸锅', '15分钟'],
    status: 'to_try',
    ingredients: [{ name: '鸡中翅', amount: '10个', group: 'main' }],
    steps: [],
    createdBy: 'm2',
    createdAt: 2500,
    updatedAt: 2500,
  },
]

describe('filterRecipes', () => {
  it('sorts recipes by updatedAt descending when no filters are applied', () => {
    const result = filterRecipes(SAMPLE_RECIPES, {})
    expect(result.map((r) => r.id)).toEqual(['r2', 'r3', 'r1'])
  })

  it('matches keyword across title, ingredients, tags, and familyNote', () => {
    expect(filterRecipes(SAMPLE_RECIPES, { keyword: '土豆' }).map((r) => r.id)).toEqual(['r2'])
    expect(filterRecipes(SAMPLE_RECIPES, { keyword: '冰糖' }).map((r) => r.id)).toEqual(['r1'])
    expect(filterRecipes(SAMPLE_RECIPES, { keyword: '空气炸锅' }).map((r) => r.id)).toEqual(['r3'])
    expect(filterRecipes(SAMPLE_RECIPES, { keyword: '不腻' }).map((r) => r.id)).toEqual(['r1'])
  })

  it('supports multi-token ingredient search separated by spaces', () => {
    expect(filterRecipes(SAMPLE_RECIPES, { keyword: '牛腩 土豆' }).map((r) => r.id)).toEqual(['r2'])
    expect(filterRecipes(SAMPLE_RECIPES, { keyword: '牛腩 冰糖' })).toEqual([])
  })

  it('combines category, status, and tag filters', () => {
    expect(
      filterRecipes(SAMPLE_RECIPES, {
        category: 'stew_soup',
        status: 'signature',
        tag: '下饭',
      }).map((r) => r.id),
    ).toEqual(['r1'])
  })
})
