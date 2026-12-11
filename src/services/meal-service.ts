import {
  toggleGuestOrder,
  toMenuRecipeSnapshot,
  type MealSession,
  type MealSessionStatus,
  type OrderItem,
  type Recipe,
} from '@/domain'
import { callCloudFunction, isCloudModeEnabled } from './cloud'
import { readMockState, writeMockState } from './mock-store'

export interface MealSessionDetail {
  session: MealSession
  isChef: boolean
  viewerId: string
}

export interface CreateMealInput {
  title: string
  recommendedLimit?: number
  recipes: Recipe[]
  chefNote?: string
}

export async function listMealSessions(): Promise<MealSession[]> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<MealSession[]>('meal', { action: 'list' })
  }

  const state = readMockState()
  return [...state.meals].sort((a, b) => b.createdAt - a.createdAt)
}

export async function createMealSession(input: CreateMealInput): Promise<MealSession> {
  const menuRecipes = input.recipes.map(toMenuRecipeSnapshot)
  if (menuRecipes.length === 0) {
    throw new Error('请至少选择一道开放给朋友点的菜')
  }

  if (isCloudModeEnabled()) {
    return callCloudFunction<MealSession>('meal', {
      action: 'create',
      payload: {
        title: input.title.trim() || '家庭聚餐点菜单',
        recommendedLimit: input.recommendedLimit,
        menuRecipes,
        chefNote: input.chefNote,
      },
    })
  }

  const state = readMockState()
  if (!state.household || !state.member) {
    throw new Error('请先创建或加入家庭空间')
  }

  const now = Date.now()
  const session: MealSession = {
    id: `meal-${now}`,
    householdId: state.household.id,
    title: input.title.trim() || '家庭聚餐点菜单',
    status: 'open',
    recommendedLimit: input.recommendedLimit,
    menuRecipes,
    orderItems: [],
    guestNotes: [],
    chefNote: input.chefNote?.trim() || undefined,
    createdBy: state.member.openId,
    createdAt: now,
    updatedAt: now,
  }

  writeMockState({
    ...state,
    meals: [session, ...state.meals],
  })
  return session
}

export async function getMealSessionDetail(id: string): Promise<MealSessionDetail | null> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<MealSessionDetail>('meal', { action: 'get', id })
  }

  const state = readMockState()
  const session = state.meals.find((item) => item.id === id)
  if (!session) {
    return null
  }
  return {
    session,
    isChef: true,
    viewerId: state.member?.openId ?? 'mock-open-1',
  }
}

export async function guestToggleMealOrder(
  id: string,
  recipeId: string,
  guestId: string,
  guestName: string,
): Promise<MealSession> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<MealSession>('meal', {
      action: 'guestToggleOrder',
      id,
      recipeId,
      guestName,
    })
  }

  const state = readMockState()
  const session = state.meals.find((item) => item.id === id)
  if (!session) {
    throw new Error('未找到该场饭局')
  }
  if (session.status !== 'open') {
    throw new Error('主厨已拍板截单，不能再修改啦')
  }

  const nextItems = toggleGuestOrder(session.orderItems, recipeId, guestId, guestName)
  const updated: MealSession = {
    ...session,
    orderItems: nextItems,
    updatedAt: Date.now(),
  }
  writeMockState({
    ...state,
    meals: state.meals.map((item) => (item.id === id ? updated : item)),
  })
  return updated
}

export async function guestSaveMealNote(
  id: string,
  guestId: string,
  guestName: string,
  note: string,
): Promise<MealSession> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<MealSession>('meal', {
      action: 'guestSaveNote',
      id,
      guestName,
      note,
    })
  }

  const state = readMockState()
  const session = state.meals.find((item) => item.id === id)
  if (!session) {
    throw new Error('未找到该场饭局')
  }
  if (session.status !== 'open') {
    throw new Error('主厨已拍板截单')
  }

  const cleanNote = note.trim()
  const cleanName = guestName.trim() || '好友'
  const now = Date.now()
  const others = session.guestNotes.filter((item) => item.guestId !== guestId)
  const nextNotes = cleanNote
    ? [...others, { guestId, guestName: cleanName, note: cleanNote, updatedAt: now }]
    : others

  const updated: MealSession = {
    ...session,
    guestNotes: nextNotes,
    updatedAt: now,
  }
  writeMockState({
    ...state,
    meals: state.meals.map((item) => (item.id === id ? updated : item)),
  })
  return updated
}

export async function chefUpdateMealSession(
  id: string,
  patch: {
    orderItems?: OrderItem[]
    status?: MealSessionStatus
    chefNote?: string
  },
): Promise<MealSession> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<MealSession>('meal', {
      action: 'chefUpdate',
      id,
      ...patch,
    })
  }

  const state = readMockState()
  const session = state.meals.find((item) => item.id === id)
  if (!session) {
    throw new Error('未找到该场饭局')
  }

  const updated: MealSession = {
    ...session,
    ...(patch.orderItems !== undefined ? { orderItems: patch.orderItems } : {}),
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.chefNote !== undefined ? { chefNote: patch.chefNote.trim() || undefined } : {}),
    updatedAt: Date.now(),
  }
  writeMockState({
    ...state,
    meals: state.meals.map((item) => (item.id === id ? updated : item)),
  })
  return updated
}
