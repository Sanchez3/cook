import type { Category, Recipe, RecipeStatus } from './types'

export interface RecipeFilter {
  keyword?: string
  category?: Category
  status?: RecipeStatus
  tag?: string
}

function buildSearchCorpus(recipe: Recipe): string {
  const parts: string[] = [
    recipe.title,
    ...recipe.tags,
    ...recipe.ingredients.map((item) => item.name),
  ]
  if (recipe.familyNote) {
    parts.push(recipe.familyNote)
  }
  return parts.join(' ').toLowerCase()
}

export function filterRecipes(recipes: readonly Recipe[], filter: RecipeFilter): Recipe[] {
  const tokens = (filter.keyword ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0)

  const filtered = recipes.filter((recipe) => {
    if (filter.category && recipe.category !== filter.category) {
      return false
    }
    if (filter.status && recipe.status !== filter.status) {
      return false
    }
    if (filter.tag && !recipe.tags.includes(filter.tag)) {
      return false
    }
    if (tokens.length > 0) {
      const corpus = buildSearchCorpus(recipe)
      if (!tokens.every((token) => corpus.includes(token))) {
        return false
      }
    }
    return true
  })

  return filtered.sort((a, b) => b.updatedAt - a.updatedAt)
}
