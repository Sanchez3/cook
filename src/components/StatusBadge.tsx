import { Text, View } from '@tarojs/components'
import { RECIPE_STATUS_LABELS, type RecipeStatus } from '@/domain'

const STATUS_BADGE_CLASS: Record<RecipeStatus, string> = {
  to_try: 'bg-amber-100 text-amber-800',
  regular: 'bg-emerald-100 text-emerald-800',
  signature: 'bg-orange-100 text-orange-800',
}

interface StatusBadgeProps {
  status: RecipeStatus
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <View
      className={`inline-flex items-center rounded-full px-2.5 py-1 ${STATUS_BADGE_CLASS[status]}`}
    >
      <Text className="text-xs font-medium">{RECIPE_STATUS_LABELS[status]}</Text>
    </View>
  )
}
