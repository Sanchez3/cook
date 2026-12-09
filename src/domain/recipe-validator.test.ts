import { describe, expect, it } from 'vitest'
import { validateRecipeInput } from './recipe-validator'

describe('validateRecipeInput', () => {
  it('rejects when recipe title is blank', () => {
    const result = validateRecipeInput({ title: '   ' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('菜名')
    }
  })

  it('accepts title-only quick capture and defaults status to to_try', () => {
    const result = validateRecipeInput({ title: '  外婆红烧肉  ' })
    expect(result).toEqual({
      ok: true,
      value: {
        title: '外婆红烧肉',
        status: 'to_try',
        tags: [],
        ingredients: [],
        steps: [],
      },
    })
  })

  it('normalizes tags, drops empty ingredients/steps, and re-indexes step order', () => {
    const result = validateRecipeInput({
      title: '番茄炒蛋',
      category: 'stir_fry',
      status: 'signature',
      tags: [' 下饭 ', '快手', '下饭', '  '],
      ingredients: [
        { name: ' 番茄 ', amount: ' 2个 ', group: 'main' },
        { name: '   ', amount: '1勺', group: 'seasoning' },
      ],
      steps: [
        { order: 5, description: '  番茄切块  ' },
        { order: 9, description: '   ' },
        { order: 12, description: '热油炒蛋后合炒' },
      ],
      sourceRawText: '7.12 复制打开抖音 https://v.douyin.com/abc/',
      familyNote: '  少放糖，多留汤汁  ',
    })

    expect(result).toEqual({
      ok: true,
      value: {
        title: '番茄炒蛋',
        category: 'stir_fry',
        status: 'signature',
        tags: ['下饭', '快手'],
        ingredients: [{ name: '番茄', amount: '2个', group: 'main' }],
        steps: [
          { order: 1, description: '番茄切块' },
          { order: 2, description: '热油炒蛋后合炒' },
        ],
        source: {
          platform: 'douyin',
          url: 'https://v.douyin.com/abc/',
          rawText: '7.12 复制打开抖音 https://v.douyin.com/abc/',
        },
        familyNote: '少放糖，多留汤汁',
      },
    })
  })
})
