const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const INVITE_CODE_LENGTH = 6
const INVITE_CODE_PATTERN = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/

export function normalizeInviteCode(input: string): string {
  return input.replace(/[\s-]+/g, '').toUpperCase()
}

export function isValidInviteCode(input: string): boolean {
  return INVITE_CODE_PATTERN.test(normalizeInviteCode(input))
}

export function generateInviteCode(random: () => number = Math.random): string {
  let result = ''
  for (let i = 0; i < INVITE_CODE_LENGTH; i += 1) {
    const index = Math.floor(random() * INVITE_ALPHABET.length)
    result += INVITE_ALPHABET[index] ?? 'A'
  }
  return result
}
