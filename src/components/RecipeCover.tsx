import { Image, View } from '@tarojs/components'

interface RecipeCoverProps {
  coverFileId: string
}

export function RecipeCover({ coverFileId }: RecipeCoverProps) {
  return (
    <View className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <Image
        src={coverFileId}
        mode="aspectFill"
        className="h-full w-full"
        style={{
          filter: 'blur(28px)',
          transform: 'scale(1.22)',
          opacity: 0.42,
        }}
      />
      <View className="absolute inset-0 bg-kitchen-bg/65" />
    </View>
  )
}
