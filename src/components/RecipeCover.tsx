import { Image, View } from '@tarojs/components'

interface RecipeCoverProps {
  coverFileId: string
}

export function RecipeCover({ coverFileId }: RecipeCoverProps) {
  return (
    <View className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <Image src={coverFileId} mode="aspectFill" className="h-full w-full scale-110 blur-xl" />
      <View className="absolute inset-0 bg-kitchen-bg/72" />
    </View>
  )
}
