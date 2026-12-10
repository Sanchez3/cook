import fs from 'fs'
import path from 'path'
import { describe, expect, it } from 'vitest'
import { validateRecipeInput, type RecipeDraftInput } from './recipe-validator'

const RECIPES_DIR = path.resolve(__dirname, '../../data/recipes')

describe('data/recipes JSON repository', () => {
  it('contains valid, unique recipe files matching domain schema', () => {
    const files = fs
      .readdirSync(RECIPES_DIR)
      .filter((file) => file.endsWith('.json'))
      .sort()

    expect(files.length).toBeGreaterThan(0)

    const seenIds = new Set<string>()
    for (const file of files) {
      const raw = fs.readFileSync(path.join(RECIPES_DIR, file), 'utf8')
      const parsed = JSON.parse(raw) as RecipeDraftInput & { id?: string }

      expect(typeof parsed.id).toBe('string')
      expect(parsed.id?.trim().length).toBeGreaterThan(0)
      expect(seenIds.has(parsed.id ?? '')).toBe(false)
      seenIds.add(parsed.id ?? '')

      const validated = validateRecipeInput(parsed)
      expect(validated.ok, `Invalid recipe file ${file}`).toBe(true)
    }
  })
})
