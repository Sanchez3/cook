import { parseSourceText } from './source-parser'
import type {
  Appliance,
  Category,
  CookingParams,
  Ingredient,
  RecipeStatus,
  Source,
  Step,
} from './types'

export interface RecipeDraftInput {
  title: string
  coverFileId?: string
  category?: Category
  appliance?: Appliance
  cookingParams?: CookingParams
  tags?: string[]
  status?: RecipeStatus
  ingredients?: Ingredient[]
  steps?: Step[]
  sourceRawText?: string
  familyNote?: string
}

export interface NormalizedRecipeDraft {
  title: string
  coverFileId?: string
  category?: Category
  appliance?: Appliance
  cookingParams?: CookingParams
  tags: string[]
  status: RecipeStatus
  ingredients: Ingredient[]
  steps: Step[]
  source?: Source
  familyNote?: string
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string }

function normalizeCookingParams(params?: CookingParams): CookingParams | undefined {
  if (!params) {
    return undefined
  }
  const temperature = params.temperature?.trim() || undefined
  const duration = params.duration?.trim() || undefined
  const rackOrMode = params.rackOrMode?.trim() || undefined
  const preheat = typeof params.preheat === 'boolean' ? params.preheat : undefined

  if (!temperature && !duration && !rackOrMode && preheat === undefined) {
    return undefined
  }

  return {
    ...(temperature ? { temperature } : {}),
    ...(duration ? { duration } : {}),
    ...(rackOrMode ? { rackOrMode } : {}),
    ...(preheat !== undefined ? { preheat } : {}),
  }
}

export function validateRecipeInput(
  input: RecipeDraftInput,
): ValidationResult<NormalizedRecipeDraft> {
  const title = input.title.trim()
  if (!title) {
    return { ok: false, error: '请填写菜名' }
  }

  const seenTags = new Set<string>()
  const tags: string[] = []
  for (const rawTag of input.tags ?? []) {
    const tag = rawTag.trim()
    if (tag && !seenTags.has(tag)) {
      seenTags.add(tag)
      tags.push(tag)
    }
  }

  const ingredients: Ingredient[] = (input.ingredients ?? [])
    .map((item) => ({
      name: item.name.trim(),
      amount: item.amount.trim(),
      group: item.group,
    }))
    .filter((item) => item.name.length > 0)

  const steps: Step[] = (input.steps ?? [])
    .map((step) => ({
      description: step.description.trim(),
      imageFileId: step.imageFileId?.trim() || undefined,
    }))
    .filter((step) => step.description.length > 0 || Boolean(step.imageFileId))
    .map((step, index) => ({
      order: index + 1,
      description: step.description,
      ...(step.imageFileId ? { imageFileId: step.imageFileId } : {}),
    }))

  const parsedSource = input.sourceRawText ? parseSourceText(input.sourceRawText) : null
  const familyNote = input.familyNote?.trim() || undefined
  const coverFileId = input.coverFileId?.trim() || undefined
  const cookingParams = normalizeCookingParams(input.cookingParams)

  const value: NormalizedRecipeDraft = {
    title,
    status: input.status ?? 'to_try',
    tags,
    ingredients,
    steps,
    ...(coverFileId ? { coverFileId } : {}),
    ...(input.category ? { category: input.category } : {}),
    ...(input.appliance ? { appliance: input.appliance } : {}),
    ...(cookingParams ? { cookingParams } : {}),
    ...(parsedSource ? { source: parsedSource } : {}),
    ...(familyNote ? { familyNote } : {}),
  }

  return { ok: true, value }
}
