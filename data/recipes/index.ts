import type { RecipeDraftInput } from '@/domain'
import beginnerNakedCakeCover from '@/assets/recipes/beginner-naked-cake.jpg'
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
]
