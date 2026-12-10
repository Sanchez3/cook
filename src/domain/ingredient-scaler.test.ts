import { describe, expect, it } from 'vitest'
import {
  computeScaleRatio,
  parseIngredientAmount,
  scaleIngredientAmount,
} from './ingredient-scaler'

describe('ingredient-scaler', () => {
  it('parses standard numeric amount with unit', () => {
    expect(parseIngredientAmount('500g')).toEqual({
      value: 500,
      unit: 'g',
      scalable: true,
    })
    expect(parseIngredientAmount('1.5勺')).toEqual({
      value: 1.5,
      unit: '勺',
      scalable: true,
    })
  })

  it('parses Chinese half expression like 半勺', () => {
    expect(parseIngredientAmount('半勺')).toEqual({
      value: 0.5,
      unit: '勺',
      scalable: true,
    })
  })

  it('marks qualitative amounts as non-scalable', () => {
    expect(parseIngredientAmount('适量')).toEqual({
      value: null,
      unit: '',
      scalable: false,
    })
    expect(parseIngredientAmount('少许')).toEqual({
      value: null,
      unit: '',
      scalable: false,
    })
  })

  it('computes ratio from target actual amount vs base amount', () => {
    expect(computeScaleRatio('500g', 300)).toBeCloseTo(0.6, 5)
    expect(computeScaleRatio('半勺', 1)).toBeCloseTo(2, 5)
    expect(computeScaleRatio('适量', 300)).toBeNull()
    expect(computeScaleRatio('500g', 0)).toBeNull()
  })

  it('scales numeric amounts, ranges, and Chinese halves cleanly while preserving qualitative text', () => {
    expect(scaleIngredientAmount('500g', 0.6)).toBe('300g')
    expect(scaleIngredientAmount('25g', 0.6)).toBe('15g')
    expect(scaleIngredientAmount('2勺', 0.6)).toBe('1.2勺')
    expect(scaleIngredientAmount('半勺', 0.6)).toBe('0.3勺')
    expect(scaleIngredientAmount('2~3个', 0.5)).toBe('1~1.5个')
    expect(scaleIngredientAmount('适量', 0.6)).toBe('适量')
    expect(scaleIngredientAmount('500g', 1)).toBe('500g')
  })
})
