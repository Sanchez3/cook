import { useMemo, useState } from 'react'
import Taro, { useDidShow } from '@tarojs/taro'
import { Image, Input, ScrollView, Text, View } from '@tarojs/components'
import {
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  filterRecipes,
  RECIPE_STATUS_OPTIONS,
  SOURCE_PLATFORM_LABELS,
  type Category,
  type Household,
  type Recipe,
  type RecipeStatus,
} from '@/domain'
import { StatusBadge } from '@/components/StatusBadge'
import { isCloudModeEnabled } from '@/services/cloud'
import { getCurrentHousehold } from '@/services/household-service'
import { listRecipes } from '@/services/recipe-service'

export default function IndexPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [memberCount, setMemberCount] = useState(0)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<Category | undefined>(undefined)
  const [selectedStatus, setSelectedStatus] = useState<RecipeStatus | undefined>(undefined)

  const cloudMode = isCloudModeEnabled()

  const loadData = async () => {
    setLoading(true)
    try {
      const ctx = await getCurrentHousehold()
      setHousehold(ctx.household)
      setMemberCount(ctx.members.length)
      if (ctx.household) {
        const items = await listRecipes()
        setRecipes(items)
      } else {
        setRecipes([])
      }
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '加载菜谱失败',
        icon: 'none',
      })
    } finally {
      setLoading(false)
    }
  }

  useDidShow(() => {
    void loadData()
  })

  const visibleRecipes = useMemo(
    () =>
      filterRecipes(recipes, {
        keyword,
        category: selectedCategory,
        status: selectedStatus,
      }),
    [recipes, keyword, selectedCategory, selectedStatus],
  )

  const hasActiveFilter = Boolean(keyword.trim() || selectedCategory || selectedStatus)

  const resetFilters = () => {
    setKeyword('')
    setSelectedCategory(undefined)
    setSelectedStatus(undefined)
  }

  const goToHousehold = () => {
    void Taro.navigateTo({ url: '/pages/household/index' })
  }

  const goToCreate = () => {
    if (!household) {
      goToHousehold()
      return
    }
    void Taro.navigateTo({ url: '/pages/recipe-form/index' })
  }

  const goToDetail = (id: string) => {
    void Taro.navigateTo({ url: `/pages/recipe-detail/index?id=${id}` })
  }

  return (
    <View className="flex min-h-screen flex-col bg-kitchen-bg text-kitchen-ink">
      {/* 顶部家庭空间栏 */}
      <View className="px-4 pt-3 pb-2">
        <View className="flex items-center justify-between">
          <View className="flex flex-col">
            <Text className="text-xl font-bold text-kitchen-ink">
              {household ? household.name : '我家菜谱'}
            </Text>
            <Text className="mt-0.5 text-xs text-kitchen-muted">
              {household
                ? `${memberCount} 位家人共享 · 共 ${recipes.length} 道菜谱${cloudMode ? '' : '（本地体验模式）'}`
                : '先创建或加入家庭，开始记录自家菜谱'}
            </Text>
          </View>
          <View
            className="flex min-h-[44px] items-center rounded-full border border-kitchen-border bg-kitchen-surface px-3.5 active:opacity-75"
            onClick={goToHousehold}
          >
            <Text className="text-xs font-medium text-kitchen-ink">
              {household ? '家庭空间' : '去设置'}
            </Text>
          </View>
        </View>

        {/* 搜索框 */}
        <View className="mt-3 flex min-h-[44px] items-center rounded-2xl border border-kitchen-border bg-kitchen-surface px-3.5">
          <Input
            className="flex-1 text-sm text-kitchen-ink"
            placeholder="搜菜名、食材（如：土豆 牛腩）或标签"
            placeholderClass="text-kitchen-muted"
            value={keyword}
            onInput={(e) => setKeyword(e.detail.value)}
          />
          {keyword ? (
            <View className="ml-2 px-2 py-1 active:opacity-70" onClick={() => setKeyword('')}>
              <Text className="text-xs text-kitchen-muted">清空</Text>
            </View>
          ) : null}
        </View>

        {/* 状态筛选 */}
        <View className="mt-3 flex flex-wrap gap-2">
          <View
            className={`flex min-h-[36px] items-center rounded-full px-3.5 active:opacity-80 ${
              !selectedStatus
                ? 'bg-kitchen-ink text-white'
                : 'border border-kitchen-border bg-kitchen-surface text-kitchen-muted'
            }`}
            onClick={() => setSelectedStatus(undefined)}
          >
            <Text className="text-xs font-medium">全部状态</Text>
          </View>
          {RECIPE_STATUS_OPTIONS.map((item) => {
            const active = selectedStatus === item.value
            return (
              <View
                key={item.value}
                className={`flex min-h-[36px] items-center rounded-full px-3.5 active:opacity-80 ${
                  active
                    ? 'bg-kitchen-accent text-white'
                    : 'border border-kitchen-border bg-kitchen-surface text-kitchen-muted'
                }`}
                onClick={() => setSelectedStatus(active ? undefined : item.value)}
              >
                <Text className="text-xs font-medium">{item.label}</Text>
              </View>
            )
          })}
        </View>

        {/* 分类横滑筛选 */}
        <ScrollView scrollX className="mt-2.5 whitespace-nowrap">
          <View className="inline-flex gap-2 pb-1">
            <View
              className={`flex min-h-[34px] items-center rounded-xl px-3 active:opacity-80 ${
                !selectedCategory
                  ? 'bg-stone-200 text-kitchen-ink'
                  : 'bg-transparent text-kitchen-muted'
              }`}
              onClick={() => setSelectedCategory(undefined)}
            >
              <Text className="text-xs font-medium">全部分类</Text>
            </View>
            {CATEGORY_OPTIONS.map((item) => {
              const active = selectedCategory === item.value
              return (
                <View
                  key={item.value}
                  className={`flex min-h-[34px] items-center rounded-xl px-3 active:opacity-80 ${
                    active ? 'bg-stone-200 text-kitchen-ink' : 'bg-transparent text-kitchen-muted'
                  }`}
                  onClick={() => setSelectedCategory(active ? undefined : item.value)}
                >
                  <Text className="text-xs font-medium">{item.label}</Text>
                </View>
              )
            })}
          </View>
        </ScrollView>
      </View>

      {/* 菜谱列表区 */}
      <View className="flex flex-1 flex-col gap-3 px-4 pt-1 pb-28">
        {loading ? (
          <View className="flex flex-col gap-3">
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                className="h-28 rounded-2xl border border-kitchen-border bg-kitchen-surface p-4 opacity-60"
              />
            ))}
          </View>
        ) : !household ? (
          <View className="mt-10 flex flex-col items-center rounded-2xl border border-kitchen-border bg-kitchen-surface px-6 py-10 text-center">
            <Text className="text-base font-semibold text-kitchen-ink">还没有加入家庭空间</Text>
            <Text className="mt-2 text-sm text-kitchen-muted">
              创建一个家庭，或输入家人的 6 位邀请码即可同步全部菜谱。
            </Text>
            <View
              className="mt-6 flex min-h-[44px] items-center justify-center rounded-xl bg-kitchen-accent px-6 active:opacity-80"
              onClick={goToHousehold}
            >
              <Text className="text-sm font-medium text-white">创建或加入家庭</Text>
            </View>
          </View>
        ) : visibleRecipes.length === 0 ? (
          <View className="mt-10 flex flex-col items-center rounded-2xl border border-kitchen-border bg-kitchen-surface px-6 py-10 text-center">
            <Text className="text-base font-semibold text-kitchen-ink">
              {hasActiveFilter ? '没有找到符合条件的菜谱' : '家里还没有记下第一道菜'}
            </Text>
            <Text className="mt-2 text-sm text-kitchen-muted">
              {hasActiveFilter
                ? '换个食材关键词，或清除当前筛选条件试试。'
                : '刷到想做的菜谱视频，花 10 秒记个菜名和链接就能存进来。'}
            </Text>
            <View
              className="mt-6 flex min-h-[44px] items-center justify-center rounded-xl bg-kitchen-accent px-6 active:opacity-80"
              onClick={hasActiveFilter ? resetFilters : goToCreate}
            >
              <Text className="text-sm font-medium text-white">
                {hasActiveFilter ? '清除筛选' : '记下第一道菜'}
              </Text>
            </View>
          </View>
        ) : (
          visibleRecipes.map((recipe) => (
            <View
              key={recipe.id}
              className="overflow-hidden rounded-2xl border border-kitchen-border bg-kitchen-surface active:opacity-90"
              onClick={() => goToDetail(recipe.id)}
            >
              {recipe.coverFileId ? (
                <Image
                  src={recipe.coverFileId}
                  mode="aspectFill"
                  lazyLoad
                  className="h-40 w-full"
                />
              ) : null}
              <View className="p-4">
                <View className="flex items-start justify-between gap-2">
                  <Text className="flex-1 text-lg font-bold text-kitchen-ink">{recipe.title}</Text>
                  <StatusBadge status={recipe.status} />
                </View>

                <View className="mt-2 flex flex-wrap items-center gap-2">
                  {recipe.category ? (
                    <Text className="text-xs text-kitchen-muted">
                      {CATEGORY_LABELS[recipe.category]}
                    </Text>
                  ) : null}
                  {recipe.source ? (
                    <Text className="text-xs text-kitchen-muted">
                      来源：{SOURCE_PLATFORM_LABELS[recipe.source.platform]}
                    </Text>
                  ) : null}
                  {recipe.ingredients.length > 0 ? (
                    <Text className="text-xs text-kitchen-muted">
                      {recipe.ingredients.length} 项食材
                    </Text>
                  ) : null}
                </View>

                {recipe.ingredients.length > 0 ? (
                  <Text className="mt-2 block text-xs text-kitchen-muted">
                    食材：
                    {recipe.ingredients
                      .slice(0, 5)
                      .map((item) => item.name)
                      .join('、')}
                    {recipe.ingredients.length > 5 ? ' 等' : ''}
                  </Text>
                ) : null}

                {recipe.familyNote ? (
                  <View className="mt-2.5 rounded-xl bg-kitchen-bg px-3 py-2">
                    <Text className="text-xs text-kitchen-muted">
                      自家备注：{recipe.familyNote}
                    </Text>
                  </View>
                ) : null}

                {recipe.tags.length > 0 ? (
                  <View className="mt-3 flex flex-wrap gap-1.5">
                    {recipe.tags.map((tag) => (
                      <View key={tag} className="rounded-lg bg-stone-100 px-2 py-0.5">
                        <Text className="text-xs text-kitchen-muted">#{tag}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            </View>
          ))
        )}
      </View>

      {/* 底部安全区悬浮主按钮 */}
      {household ? (
        <View className="fixed right-4 bottom-6 pb-[env(safe-area-inset-bottom)]">
          <View
            className="flex min-h-[48px] items-center justify-center rounded-full bg-kitchen-accent px-6 shadow-md active:opacity-85"
            onClick={goToCreate}
          >
            <Text className="text-sm font-semibold text-white">+ 记一道菜</Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}
