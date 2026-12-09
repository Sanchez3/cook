import { describe, expect, it } from 'vitest'
import { generateInviteCode, isValidInviteCode, normalizeInviteCode } from './household-code'

describe('household invite code', () => {
  it('normalizes whitespace, dashes, and lowercase characters', () => {
    expect(normalizeInviteCode(' ab-34 cd ')).toBe('AB34CD')
  })

  it('validates 6-char unambiguous uppercase codes', () => {
    expect(isValidInviteCode('AB34CD')).toBe(true)
    expect(isValidInviteCode('ab34cd')).toBe(true)
    expect(isValidInviteCode('123')).toBe(false)
    expect(isValidInviteCode('AB01OI')).toBe(false)
  })

  it('generates valid 6-char invite codes without ambiguous characters', () => {
    for (let i = 0; i < 20; i += 1) {
      const code = generateInviteCode()
      expect(code).toHaveLength(6)
      expect(isValidInviteCode(code)).toBe(true)
      expect(code).not.toMatch(/[01OI]/)
    }
  })
})
