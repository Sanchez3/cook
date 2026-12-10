export interface ParsedAmount {
  value: number | null
  unit: string
  scalable: boolean
}

const SINGLE_NUMBER_PATTERN = /^(\d+(?:\.\d+)?)\s*(.*)$/
const RANGE_NUMBER_PATTERN = /^(\d+(?:\.\d+)?)\s*([-~～至])\s*(\d+(?:\.\d+)?)\s*(.*)$/
const CHINESE_HALF_PATTERN = /^半(.*)$/

export function formatScaledNumber(num: number): string {
  const rounded = num >= 100 ? Math.round(num) : Math.round(num * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : String(rounded)
}

export function parseIngredientAmount(amount: string): ParsedAmount {
  const trimmed = amount.trim()
  if (!trimmed) {
    return { value: null, unit: '', scalable: false }
  }

  const rangeMatch = trimmed.match(RANGE_NUMBER_PATTERN)
  if (rangeMatch) {
    const start = Number(rangeMatch[1])
    const unit = (rangeMatch[4] ?? '').trim()
    if (Number.isFinite(start) && start > 0) {
      return { value: start, unit, scalable: true }
    }
  }

  const numMatch = trimmed.match(SINGLE_NUMBER_PATTERN)
  if (numMatch) {
    const value = Number(numMatch[1])
    const unit = (numMatch[2] ?? '').trim()
    if (Number.isFinite(value) && value > 0) {
      return { value, unit, scalable: true }
    }
  }

  const halfMatch = trimmed.match(CHINESE_HALF_PATTERN)
  if (halfMatch) {
    const unit = (halfMatch[1] ?? '').trim()
    return { value: 0.5, unit, scalable: true }
  }

  return { value: null, unit: '', scalable: false }
}

export function computeScaleRatio(baseAmount: string, actualValue: number): number | null {
  if (!Number.isFinite(actualValue) || actualValue <= 0) {
    return null
  }
  const parsed = parseIngredientAmount(baseAmount)
  if (!parsed.scalable || parsed.value === null || parsed.value <= 0) {
    return null
  }
  return actualValue / parsed.value
}

export function scaleIngredientAmount(amount: string, ratio: number): string {
  const trimmed = amount.trim()
  if (!trimmed || !Number.isFinite(ratio) || ratio <= 0 || Math.abs(ratio - 1) < 1e-6) {
    return amount
  }

  const rangeMatch = trimmed.match(RANGE_NUMBER_PATTERN)
  if (rangeMatch) {
    const start = Number(rangeMatch[1])
    const sep = rangeMatch[2] ?? '~'
    const end = Number(rangeMatch[3])
    const unit = rangeMatch[4] ?? ''
    if (Number.isFinite(start) && Number.isFinite(end)) {
      return `${formatScaledNumber(start * ratio)}${sep}${formatScaledNumber(end * ratio)}${unit}`
    }
  }

  const numMatch = trimmed.match(SINGLE_NUMBER_PATTERN)
  if (numMatch) {
    const value = Number(numMatch[1])
    const unit = numMatch[2] ?? ''
    if (Number.isFinite(value)) {
      return `${formatScaledNumber(value * ratio)}${unit}`
    }
  }

  const halfMatch = trimmed.match(CHINESE_HALF_PATTERN)
  if (halfMatch) {
    const unit = halfMatch[1] ?? ''
    return `${formatScaledNumber(0.5 * ratio)}${unit}`
  }

  return amount
}
