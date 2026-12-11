import type { IngredientGroup, MenuRecipeSnapshot, OrderItem, Recipe } from './types'

export type ChefDecision =
  | { type: 'remove'; recipeId: string; reason?: string }
  | { type: 'restore'; recipeId: string }
  | { type: 'add'; recipeId: string }

export interface MealOrderSummary {
  activeItems: OrderItem[]
  removedItems: OrderItem[]
  activeCount: number
  isOverLimit: boolean
}

export interface PrepIngredientSummary {
  name: string
  group: IngredientGroup
  details: Array<{ recipeTitle: string; amount: string }>
}

export function selectDefaultMenuRecipeIds(recipes: readonly Recipe[]): string[] {
  return recipes
    .filter((recipe) => recipe.status === 'regular' || recipe.status === 'signature')
    .map((recipe) => recipe.id)
}

export function toMenuRecipeSnapshot(recipe: Recipe): MenuRecipeSnapshot {
  return {
    id: recipe.id,
    title: recipe.title,
    ...(recipe.coverFileId ? { coverFileId: recipe.coverFileId } : {}),
    ...(recipe.category ? { category: recipe.category } : {}),
    ...(recipe.appliance ? { appliance: recipe.appliance } : {}),
    ...(recipe.cookingParams ? { cookingParams: recipe.cookingParams } : {}),
    tags: [...recipe.tags],
    status: recipe.status,
    ingredients: recipe.ingredients.map((item) => ({ ...item })),
  }
}

export function toggleGuestOrder(
  orderItems: readonly OrderItem[],
  recipeId: string,
  guestId: string,
  guestName: string,
): OrderItem[] {
  const cleanName = guestName.trim() || '好友'
  const existing = orderItems.find((item) => item.recipeId === recipeId)

  if (!existing) {
    return [
      ...orderItems,
      {
        recipeId,
        requesters: [{ guestId, guestName: cleanName }],
      },
    ]
  }

  const alreadyRequested = existing.requesters.some((req) => req.guestId === guestId)
  const nextRequesters = alreadyRequested
    ? existing.requesters.filter((req) => req.guestId !== guestId)
    : [...existing.requesters, { guestId, guestName: cleanName }]

  if (nextRequesters.length === 0 && !existing.addedByChef) {
    return orderItems.filter((item) => item.recipeId !== recipeId)
  }

  return orderItems.map((item) =>
    item.recipeId === recipeId
      ? {
          ...item,
          requesters: nextRequesters,
          ...(alreadyRequested ? {} : { removedByChef: false, chefRemovalReason: undefined }),
        }
      : item,
  )
}

export function applyChefDecision(
  orderItems: readonly OrderItem[],
  decision: ChefDecision,
): OrderItem[] {
  const existing = orderItems.find((item) => item.recipeId === decision.recipeId)

  if (decision.type === 'remove') {
    if (!existing) {
      return [...orderItems]
    }
    const cleanReason = decision.reason?.trim() || undefined
    return orderItems.map((item) =>
      item.recipeId === decision.recipeId
        ? {
            ...item,
            removedByChef: true,
            ...(cleanReason
              ? { chefRemovalReason: cleanReason }
              : { chefRemovalReason: undefined }),
          }
        : item,
    )
  }

  if (decision.type === 'restore') {
    if (!existing) {
      return [...orderItems]
    }
    return orderItems.map((item) =>
      item.recipeId === decision.recipeId
        ? {
            ...item,
            removedByChef: false,
            chefRemovalReason: undefined,
          }
        : item,
    )
  }

  if (!existing) {
    return [
      ...orderItems,
      {
        recipeId: decision.recipeId,
        requesters: [],
        addedByChef: true,
      },
    ]
  }

  return orderItems.map((item) =>
    item.recipeId === decision.recipeId
      ? {
          ...item,
          addedByChef: true,
          removedByChef: false,
          chefRemovalReason: undefined,
        }
      : item,
  )
}

export function getMealOrderSummary(
  orderItems: readonly OrderItem[],
  recommendedLimit?: number,
): MealOrderSummary {
  const activeItems = orderItems.filter((item) => !item.removedByChef)
  const removedItems = orderItems.filter((item) => Boolean(item.removedByChef))
  const activeCount = activeItems.length
  const isOverLimit =
    typeof recommendedLimit === 'number' && recommendedLimit > 0 && activeCount > recommendedLimit

  return {
    activeItems,
    removedItems,
    activeCount,
    isOverLimit,
  }
}

export function aggregatePrepIngredients(
  activeRecipeIds: readonly string[],
  recipes: ReadonlyArray<Pick<Recipe, 'id' | 'title' | 'ingredients'>>,
): PrepIngredientSummary[] {
  const recipeMap = new Map(recipes.map((recipe) => [recipe.id, recipe]))
  const grouped = new Map<string, PrepIngredientSummary>()

  for (const recipeId of activeRecipeIds) {
    const recipe = recipeMap.get(recipeId)
    if (!recipe) {
      continue
    }
    for (const ing of recipe.ingredients) {
      const name = ing.name.trim()
      if (!name) {
        continue
      }
      const existing = grouped.get(name)
      const detail = {
        recipeTitle: recipe.title,
        amount: ing.amount.trim() || '适量',
      }
      if (existing) {
        existing.details.push(detail)
      } else {
        grouped.set(name, {
          name,
          group: ing.group,
          details: [detail],
        })
      }
    }
  }

  const groupOrder: Record<IngredientGroup, number> = {
    main: 0,
    side: 1,
    seasoning: 2,
  }

  return Array.from(grouped.values()).sort((a, b) => groupOrder[a.group] - groupOrder[b.group])
}
