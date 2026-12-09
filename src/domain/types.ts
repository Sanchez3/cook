export type RecipeStatus = 'to_try' | 'regular' | 'signature'

export type IngredientGroup = 'main' | 'side' | 'seasoning'

export type SourcePlatform =
  'douyin' | 'bilibili' | 'xiaohongshu' | 'xiachufang' | 'wechat_channels' | 'other'

export type Category =
  'stir_fry' | 'stew_soup' | 'cold_dish' | 'staple' | 'breakfast' | 'dessert_drink'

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
