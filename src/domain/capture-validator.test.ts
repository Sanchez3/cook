import { describe, expect, it } from 'vitest'
import { validateCaptureInput } from './capture-validator'

describe('validateCaptureInput', () => {
  it('rejects when both rawText and imageFileIds are empty', () => {
    const result = validateCaptureInput({ rawText: '   ', imageFileIds: [] })
    expect(result.ok).toBe(false)
  })

  it('accepts text-only capture and trims note', () => {
    const result = validateCaptureInput({
      rawText: '  抖音收藏：烤箱蜜汁鸡翅 200度25分钟  ',
      note: '  周末试做  ',
    })
    expect(result).toEqual({
      ok: true,
      value: {
        rawText: '抖音收藏：烤箱蜜汁鸡翅 200度25分钟',
        imageFileIds: [],
        note: '周末试做',
      },
    })
  })

  it('accepts screenshot-only capture with empty text', () => {
    const result = validateCaptureInput({
      rawText: '',
      imageFileIds: ['cloud://demo/shot1.jpg', '   '],
    })
    expect(result).toEqual({
      ok: true,
      value: {
        rawText: '',
        imageFileIds: ['cloud://demo/shot1.jpg'],
      },
    })
  })
})
