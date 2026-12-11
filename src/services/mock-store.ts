import Taro from '@tarojs/taro'
import {
  validateRecipeInput,
  type Capture,
  type Household,
  type MealSession,
  type Member,
  type Recipe,
} from '@/domain'
import { REPOSITORY_RECIPES } from '../../data/recipes'

const STORAGE_KEY = 'family_cook_mock_state_v3'

export interface MockState {
  household: Household | null
  member: Member | null
  members: Member[]
  recipes: Recipe[]
  captures: Capture[]
  meals: MealSession[]
}

function buildSeedRecipes(householdId: string, createdBy: string, now: number): Recipe[] {
  const result: Recipe[] = []
  REPOSITORY_RECIPES.forEach((seed, index) => {
    const validated = validateRecipeInput(seed)
    if (!validated.ok) {
      return
    }
    const ts = now - (index + 1) * 3_600_000 * 4
    result.push({
      id: seed.id,
      householdId,
      ...validated.value,
      createdBy,
      createdAt: ts,
      updatedAt: ts,
    })
  })
  return result
}

function createInitialMockState(): MockState {
  const now = Date.now()
  const household: Household = {
    id: 'mock-household-1',
    name: '硫酸菜谱',
    inviteCode: 'HOME88',
    createdBy: 'mock-open-1',
    createdAt: now - 86_400_000 * 7,
  }
  const member: Member = {
    id: 'mock-member-1',
    openId: 'mock-open-1',
    householdId: household.id,
    nickname: '主厨',
    joinedAt: now - 86_400_000 * 7,
  }
  const partner: Member = {
    id: 'mock-member-2',
    openId: 'mock-open-2',
    householdId: household.id,
    nickname: '帮厨',
    joinedAt: now - 86_400_000 * 5,
  }

  return {
    household,
    member,
    members: [member, partner],
    recipes: buildSeedRecipes(household.id, member.openId, now),
    captures: [],
    meals: [],
  }
}

let memoryFallback: MockState | null = null

export function readMockState(): MockState {
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY) as MockState | ''
    if (
      raw &&
      typeof raw === 'object' &&
      Array.isArray(raw.recipes) &&
      Array.isArray(raw.captures)
    ) {
      const householdId = raw.household?.id ?? 'mock-household-1'
      const createdBy = raw.member?.openId ?? 'mock-open-1'
      const latestSeeds = buildSeedRecipes(householdId, createdBy, Date.now())
      const seedMap = new Map(latestSeeds.map((item) => [item.id, item]))
      const mergedRecipes: Recipe[] = []
      const seenIds = new Set<string>()

      for (const seed of latestSeeds) {
        mergedRecipes.push(seed)
        seenIds.add(seed.id)
      }
      for (const existing of raw.recipes) {
        if (!seenIds.has(existing.id) && !seedMap.has(existing.id)) {
          mergedRecipes.push(existing)
        }
      }

      const syncedState: MockState = {
        ...raw,
        recipes: mergedRecipes,
        meals: Array.isArray(raw.meals) ? raw.meals : [],
      }
      memoryFallback = syncedState
      return syncedState
    }
  } catch {
    // Fall back to in-memory store when storage is unavailable
  }

  if (!memoryFallback) {
    memoryFallback = createInitialMockState()
    writeMockState(memoryFallback)
  }
  return memoryFallback
}

export function writeMockState(state: MockState): void {
  memoryFallback = state
  try {
    Taro.setStorageSync(STORAGE_KEY, state)
  } catch {
    // Ignore storage write errors in non-weapp environments
  }
}
