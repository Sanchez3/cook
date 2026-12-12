import type { RecipeDraftInput } from '@/domain'
import beginnerNakedCakeCover from '@/assets/recipes/beginner-naked-cake.jpg'
import beginnerNakedCake from './beginner-naked-cake.json'
import yorkshirePudding from './yorkshire-pudding.json'
import scallionOilNoodles from './scallion-oil-noodles.json'
import steamedPorkRiceFlour from './steamed-pork-rice-flour.json'
import velvetBeefStirFry from './velvet-beef-stir-fry.json'
import homemadeHotPotBase from './homemade-hot-pot-base.json'
import meatySteamedFlowerRolls from './meaty-steamed-flower-rolls.json'

export interface RecipeSeedFile extends RecipeDraftInput {
  id: string
  fromCaptureId?: string
}

export const REPOSITORY_RECIPES: ReadonlyArray<RecipeSeedFile> = [
  meatySteamedFlowerRolls as RecipeSeedFile,
  {
    ...(beginnerNakedCake as RecipeSeedFile),
    coverFileId: beginnerNakedCakeCover,
  },
  yorkshirePudding as RecipeSeedFile,
  scallionOilNoodles as RecipeSeedFile,
  steamedPorkRiceFlour as RecipeSeedFile,
  velvetBeefStirFry as RecipeSeedFile,
  homemadeHotPotBase as RecipeSeedFile,
]
