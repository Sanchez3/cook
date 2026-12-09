import { Text, View } from '@tarojs/components'

export default function IndexPage() {
  return (
    <View className="min-h-screen bg-kitchen-bg px-6 py-8 text-kitchen-ink">
      <View className="rounded-2xl border border-kitchen-border bg-kitchen-surface p-6">
        <Text className="block text-2xl font-bold text-kitchen-ink">我家菜谱</Text>
        <Text className="mt-2 block text-base text-kitchen-muted">
          把散落各平台的菜谱视频，沉淀成一家人的厨房手账。
        </Text>
        <View className="mt-6 inline-flex rounded-xl bg-kitchen-accent px-4 py-3 active:opacity-80">
          <Text className="text-sm font-medium text-white">工程底座已就绪</Text>
        </View>
      </View>
    </View>
  )
}
