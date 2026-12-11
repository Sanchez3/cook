export type RecipeStatus = 'to_try' | 'regular' | 'signature'

export type IngredientGroup = 'main' | 'side' | 'seasoning'

export type SourcePlatform =
  'douyin' | 'bilibili' | 'xiaohongshu' | 'xiachufang' | 'wechat_channels' | 'other'

export type Category =
  'stir_fry' | 'stew_soup' | 'baking_roast' | 'cold_dish' | 'staple' | 'breakfast' | 'dessert_drink'

export type Appliance =
  'wok' | 'pot' | 'oven' | 'air_fryer' | 'rice_cooker' | 'pressure_cooker' | 'steamer'

export interface CookingParams {
  temperature?: string
  duration?: string
  rackOrMode?: string
  preheat?: boolean
}

export interface Household {
  id: string
  name: string
  inviteCode: string
  createdBy: string
  createdAt: number
}

export interface Member {
  id: string
  openId: string
  householdId: string
  nickname: string
  avatarFileId?: string
  joinedAt: number
}

export interface Ingredient {
  name: string
  amount: string
  group: IngredientGroup
}

export interface Step {
  order: number
  description: string
  imageFileId?: string
}

export interface Source {
  platform: SourcePlatform
  url?: string
  rawText: string
}

export interface Recipe {
  id: string
  householdId: string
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
  createdBy: string
  createdAt: number
  updatedAt: number
}

export type CaptureStatus = 'pending' | 'processed'

export interface Capture {
  id: string
  householdId: string
  rawText: string
  imageFileIds: string[]
  note?: string
  status: CaptureStatus
  linkedRecipeId?: string
  createdBy: string
  createdAt: number
  processedAt?: number
}

export type MealSessionStatus = 'open' | 'locked' | 'archived'

export interface MenuRecipeSnapshot {
  id: string
  title: string
  coverFileId?: string
  category?: Category
  appliance?: Appliance
  cookingParams?: CookingParams
  tags: string[]
  status: RecipeStatus
  ingredients: Ingredient[]
}

export interface OrderRequester {
  guestId: string
  guestName: string
}

export interface OrderItem {
  recipeId: string
  requesters: OrderRequester[]
  addedByChef?: boolean
  removedByChef?: boolean
  chefRemovalReason?: string
}

export interface GuestNote {
  guestId: string
  guestName: string
  note: string
  updatedAt: number
}

export interface MealSession {
  id: string
  householdId: string
  title: string
  status: MealSessionStatus
  recommendedLimit?: number
  menuRecipes: MenuRecipeSnapshot[]
  orderItems: OrderItem[]
  guestNotes: GuestNote[]
  chefNote?: string
  createdBy: string
  createdAt: number
  updatedAt: number
}
