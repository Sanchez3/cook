import Taro from '@tarojs/taro'
import type { NormalizedRecipeDraft, Recipe } from '@/domain'
import { callCloudFunction, isCloudModeEnabled } from './cloud'
import { readMockState, writeMockState } from './mock-store'

export async function listRecipes(): Promise<Recipe[]> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<Recipe[]>('recipe', { action: 'list' })
  }

  const state = readMockState()
  return [...state.recipes].sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function getRecipeById(id: string): Promise<Recipe | null> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<Recipe>('recipe', { action: 'get', id })
  }

  const state = readMockState()
  return state.recipes.find((item) => item.id === id) ?? null
}

export async function createRecipe(draft: NormalizedRecipeDraft): Promise<Recipe> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<Recipe>('recipe', { action: 'create', payload: draft })
  }

  const state = readMockState()
  if (!state.household || !state.member) {
    throw new Error('请先创建或加入家庭空间')
  }

  const now = Date.now()
  const recipe: Recipe = {
    id: `mock-recipe-${now}`,
    householdId: state.household.id,
    ...draft,
    createdBy: state.member.openId,
    createdAt: now,
    updatedAt: now,
  }
  writeMockState({
    ...state,
    recipes: [recipe, ...state.recipes],
  })
  return recipe
}

export async function updateRecipe(id: string, draft: NormalizedRecipeDraft): Promise<Recipe> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<Recipe>('recipe', { action: 'update', id, payload: draft })
  }

  const state = readMockState()
  const existing = state.recipes.find((item) => item.id === id)
  if (!existing) {
    throw new Error('未找到该菜谱')
  }

  const updated: Recipe = {
    ...existing,
    ...draft,
    updatedAt: Date.now(),
  }
  writeMockState({
    ...state,
    recipes: state.recipes.map((item) => (item.id === id ? updated : item)),
  })
  return updated
}

export async function removeRecipe(id: string): Promise<void> {
  if (isCloudModeEnabled()) {
    await callCloudFunction<{ id: string }>('recipe', { action: 'remove', id })
    return
  }

  const state = readMockState()
  writeMockState({
    ...state,
    recipes: state.recipes.filter((item) => item.id !== id),
  })
}

export async function uploadRecipeImage(
  localFilePath: string,
  householdId: string,
  recipeId: string,
): Promise<string> {
  if (!isCloudModeEnabled()) {
    return localFilePath
  }

  let uploadSource = localFilePath
  try {
    const compressed = await Taro.compressImage({
      src: localFilePath,
      quality: 75,
    })
    uploadSource = compressed.tempFilePath
  } catch {
    uploadSource = localFilePath
  }

  const cloudPath = `households/${householdId}/recipes/${recipeId}/${Date.now()}.jpg`
  const res = await Taro.cloud.uploadFile({
    cloudPath,
    filePath: uploadSource,
  })
  return res.fileID
}
