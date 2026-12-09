import { Text, View } from '@tarojs/components'
import { RECIPE_STATUS_LABELS, type RecipeStatus } from '@/domain'

const STATUS_BADGE_CLASS: Record<RecipeStatus, string> = {
  to_try: 'bg-amber-50 text-amber-800',
  regular: 'bg-emerald-50 text-emerald-800',
  signature: 'bg-kitchen-accent-soft text-kitchen-accent',
}

const STATUS_DOT_CLASS: Record<RecipeStatus, string> = {
  to_try: 'bg-amber-500',
  regular: 'bg-emerald-500',
  signature: 'bg-kitchen-accent',
}

interface StatusBadgeProps {
  status: RecipeStatus
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <View
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${STATUS_BADGE_CLASS[status]}`}
    >
      <View className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASS[status]}`} />
      <Text className="text-xs font-semibold">{RECIPE_STATUS_LABELS[status]}</Text>
    </View>
  )
}
