import Taro from '@tarojs/taro'
import { Image, Text, View } from '@tarojs/components'

interface RecipeCoverProps {
  coverFileId: string
}

export function RecipeCover({ coverFileId }: RecipeCoverProps) {
  const handlePreview = () => {
    void Taro.previewImage({
      current: coverFileId,
      urls: [coverFileId],
    })
  }

  return (
    <View className="relative overflow-hidden px-5 pt-4 pb-6">
      {/* iPhone 氛围毛玻璃背景层：提取照片主色调并柔和融进页面底色 */}
      <Image
        src={coverFileId}
        mode="aspectFill"
        className="absolute inset-0 h-full w-full scale-125 opacity-60 blur-2xl"
      />
      <View className="absolute inset-0 bg-gradient-to-b from-white/25 via-kitchen-bg/55 to-kitchen-bg" />

      {/* 居中悬浮清晰实拍卡片（点击全屏看大图） */}
      <View
        className="relative overflow-hidden rounded-3xl bg-kitchen-surface shadow-lg active:opacity-95"
        onClick={handlePreview}
      >
        <Image src={coverFileId} mode="aspectFill" className="block h-60 w-full" />
        <View className="absolute right-3 bottom-3 rounded-full bg-black/45 px-3 py-1">
          <Text className="text-xs font-medium text-white">点击查看大图</Text>
        </View>
      </View>
    </View>
  )
}
