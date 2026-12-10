import { Image, Text, View } from '@tarojs/components'
import { CATEGORY_LABELS, type Category } from '@/domain'

const CATEGORY_COVER_BG: Record<Category, string> = {
  stir_fry: 'bg-gradient-to-br from-amber-100 via-orange-100 to-orange-200',
  stew_soup: 'bg-gradient-to-br from-orange-100 via-amber-100 to-rose-100',
  baking_roast: 'bg-gradient-to-br from-orange-200 via-amber-100 to-yellow-100',
  cold_dish: 'bg-gradient-to-br from-emerald-100 via-teal-50 to-lime-100',
  staple: 'bg-gradient-to-br from-yellow-100 via-amber-50 to-orange-100',
  breakfast: 'bg-gradient-to-br from-amber-50 via-yellow-100 to-orange-100',
  dessert_drink: 'bg-gradient-to-br from-rose-100 via-pink-50 to-amber-100',
}

const CATEGORY_ICON: Record<Category, string> = {
  stir_fry: '🍳',
  stew_soup: '🍲',
  baking_roast: '🔥',
  cold_dish: '🥗',
  staple: '🍜',
  breakfast: '🥐',
  dessert_drink: '🍮',
}

interface RecipeCoverProps {
  title: string
  coverFileId?: string
  category?: Category
  size?: 'card' | 'hero'
}

export function RecipeCover({ title, coverFileId, category, size = 'card' }: RecipeCoverProps) {
  const heightClass = size === 'hero' ? 'h-56' : 'h-32'

  if (coverFileId) {
    return (
      <Image src={coverFileId} mode="aspectFill" lazyLoad className={`w-full ${heightClass}`} />
    )
  }

  const bgClass = category
    ? CATEGORY_COVER_BG[category]
    : 'bg-gradient-to-br from-orange-100 via-amber-50 to-stone-200'
  const icon = category ? CATEGORY_ICON[category] : '🍽️'
  const label = category ? CATEGORY_LABELS[category] : '自家菜谱'

  return (
    <View
      className={`relative flex w-full flex-col justify-between overflow-hidden px-5 py-4 ${heightClass} ${bgClass}`}
    >
      <View className="flex items-center justify-between">
        <View className="rounded-full bg-white/75 px-3 py-1">
          <Text className="text-xs font-medium text-kitchen-ink">{label}</Text>
        </View>
        <Text className={size === 'hero' ? 'text-4xl' : 'text-3xl'}>{icon}</Text>
      </View>

      <View className="mt-auto">
        <Text
          className={`block font-bold tracking-tight text-kitchen-ink ${
            size === 'hero' ? 'text-2xl' : 'text-lg'
          }`}
        >
          {title}
        </Text>
      </View>
    </View>
  )
}
