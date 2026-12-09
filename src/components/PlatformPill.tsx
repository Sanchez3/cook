import { Text, View } from '@tarojs/components'
import { SOURCE_PLATFORM_LABELS, type SourcePlatform } from '@/domain'

const PLATFORM_CLASS: Record<SourcePlatform, string> = {
  douyin: 'bg-stone-900 text-white',
  bilibili: 'bg-pink-50 text-pink-700',
  xiaohongshu: 'bg-rose-50 text-rose-700',
  xiachufang: 'bg-orange-50 text-orange-700',
  wechat_channels: 'bg-emerald-50 text-emerald-700',
  other: 'bg-stone-100 text-kitchen-muted',
}

interface PlatformPillProps {
  platform: SourcePlatform
}

export function PlatformPill({ platform }: PlatformPillProps) {
  return (
    <View
      className={`inline-flex items-center rounded-full px-2.5 py-1 ${PLATFORM_CLASS[platform]}`}
    >
      <Text className="text-xs font-medium">{SOURCE_PLATFORM_LABELS[platform]}</Text>
    </View>
  )
}
