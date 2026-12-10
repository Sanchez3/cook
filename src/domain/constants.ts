import type { Appliance, Category, IngredientGroup, RecipeStatus, SourcePlatform } from './types'

export const CATEGORY_OPTIONS: ReadonlyArray<{ value: Category; label: string }> = [
  { value: 'stir_fry', label: '家常炒菜' },
  { value: 'stew_soup', label: '炖煮煲汤' },
  { value: 'baking_roast', label: '烘焙烤制' },
  { value: 'cold_dish', label: '凉拌小菜' },
  { value: 'staple', label: '主食面点' },
  { value: 'breakfast', label: '早餐快手' },
  { value: 'dessert_drink', label: '甜品饮品' },
]

export const CATEGORY_LABELS: Record<Category, string> = {
  stir_fry: '家常炒菜',
  stew_soup: '炖煮煲汤',
  baking_roast: '烘焙烤制',
  cold_dish: '凉拌小菜',
  staple: '主食面点',
  breakfast: '早餐快手',
  dessert_drink: '甜品饮品',
}

export const APPLIANCE_OPTIONS: ReadonlyArray<{ value: Appliance; label: string }> = [
  { value: 'oven', label: '烤箱' },
  { value: 'air_fryer', label: '空气炸锅' },
  { value: 'wok', label: '炒锅' },
  { value: 'pot', label: '汤锅/砂锅' },
  { value: 'pressure_cooker', label: '高压锅' },
  { value: 'rice_cooker', label: '电饭煲' },
  { value: 'steamer', label: '蒸锅' },
]

export const APPLIANCE_LABELS: Record<Appliance, string> = {
  oven: '烤箱',
  air_fryer: '空气炸锅',
  wok: '炒锅',
  pot: '汤锅/砂锅',
  pressure_cooker: '高压锅',
  rice_cooker: '电饭煲',
  steamer: '蒸锅',
}

export const RECIPE_STATUS_OPTIONS: ReadonlyArray<{ value: RecipeStatus; label: string }> = [
  { value: 'to_try', label: '待试做' },
  { value: 'regular', label: '常做' },
  { value: 'signature', label: '拿手菜' },
]

export const RECIPE_STATUS_LABELS: Record<RecipeStatus, string> = {
  to_try: '待试做',
  regular: '常做',
  signature: '拿手菜',
}

export const INGREDIENT_GROUP_OPTIONS: ReadonlyArray<{ value: IngredientGroup; label: string }> = [
  { value: 'main', label: '主料' },
  { value: 'side', label: '配料' },
  { value: 'seasoning', label: '调料' },
]

export const INGREDIENT_GROUP_LABELS: Record<IngredientGroup, string> = {
  main: '主料',
  side: '配料',
  seasoning: '调料',
}

export const SOURCE_PLATFORM_LABELS: Record<SourcePlatform, string> = {
  douyin: '抖音',
  bilibili: 'B站',
  xiaohongshu: '小红书',
  xiachufang: '下厨房',
  wechat_channels: '微信视频号',
  other: '其他来源',
}
