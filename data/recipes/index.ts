import type { RecipeDraftInput } from '@/domain'
import beginnerNakedCakeCover from '@/assets/recipes/beginner-naked-cake.jpg'
import wanggangBraisedPork from './wanggang-braised-pork.json'
import ovenHoneyChickenWings from './oven-honey-chicken-wings.json'
import tomatoPotatoBeefStew from './tomato-potato-beef-stew.json'
import airFryerGarlicWings from './air-fryer-garlic-wings.json'
import beginnerNakedCake from './beginner-naked-cake.json'

export interface RecipeSeedFile extends RecipeDraftInput {
  id: string
  fromCaptureId?: string
}

export const REPOSITORY_RECIPES: ReadonlyArray<RecipeSeedFile> = [
  {
    ...(beginnerNakedCake as RecipeSeedFile),
    coverFileId: beginnerNakedCakeCover,
  },
  ovenHoneyChickenWings as RecipeSeedFile,
  wanggangBraisedPork as RecipeSeedFile,
  tomatoPotatoBeefStew as RecipeSeedFile,
  airFryerGarlicWings as RecipeSeedFile,
]
