import { useMemo, useState } from 'react'
import Taro, { useDidShow } from '@tarojs/taro'
import { Image, Input, ScrollView, Text, View } from '@tarojs/components'
import {
  APPLIANCE_LABELS,
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  filterRecipes,
  RECIPE_STATUS_LABELS,
  type Category,
  type Household,
  type Recipe,
  type RecipeStatus,
} from '@/domain'
import { isCloudModeEnabled } from '@/services/cloud'
import { getCurrentHousehold } from '@/services/household-service'
import { listCaptures } from '@/services/inbox-service'
import { listRecipes } from '@/services/recipe-service'

const STATUS_DOT_CLASS: Record<RecipeStatus, string> = {
  to_try: 'bg-amber-500',
  regular: 'bg-emerald-500',
  signature: 'bg-kitchen-accent',
}

function buildMetaLine(recipe: Recipe): string {
  const parts: string[] = []
  if (recipe.appliance) {
    parts.push(APPLIANCE_LABELS[recipe.appliance])
  } else if (recipe.category) {
    parts.push(CATEGORY_LABELS[recipe.category])
  }
  if (recipe.cookingParams?.temperature) {
    parts.push(recipe.cookingParams.temperature)
  }
  if (recipe.cookingParams?.duration) {
    parts.push(recipe.cookingParams.duration)
  }
  if (parts.length === 0 && recipe.ingredients.length > 0) {
    parts.push(`${recipe.ingredients.length} 项食材`)
  }
  return parts.join(' · ')
}

export default function IndexPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [pendingCaptureCount, setPendingCaptureCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<Category | undefined>(undefined)

  const cloudMode = isCloudModeEnabled()

  const loadData = async () => {
    setLoading(true)
    try {
      const ctx = await getCurrentHousehold()
      setHousehold(ctx.household)
      if (ctx.household) {
        const [items, captures] = await Promise.all([listRecipes(), listCaptures()])
        setRecipes(items)
        setPendingCaptureCount(captures.filter((c) => c.status === 'pending').length)
      } else {
        setRecipes([])
        setPendingCaptureCount(0)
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
      }),
    [recipes, keyword, selectedCategory],
  )

  const hasActiveFilter = Boolean(keyword.trim() || selectedCategory)

  const resetFilters = () => {
    setKeyword('')
    setSelectedCategory(undefined)
  }

  const goToHousehold = () => {
    void Taro.navigateTo({ url: '/pages/household/index' })
  }

  const goToMeals = () => {
    if (!household) {
      goToHousehold()
      return
    }
    void Taro.navigateTo({ url: '/pages/meal-list/index' })
  }

  const goToCreate = () => {
    if (!household) {
      goToHousehold()
      return
    }
    void Taro.navigateTo({ url: '/pages/inbox/index' })
  }

  const goToDetail = (id: string) => {
    void Taro.navigateTo({ url: `/pages/recipe-detail/index?id=${id}` })
  }

  return (
    <View className="flex min-h-screen flex-col bg-kitchen-bg text-kitchen-ink">
      {/* 紧凑顶部：标题 + 搜索 + 单行分类 */}
      <View className="bg-kitchen-bg px-4 pt-3 pb-2">
        <View className="flex items-center justify-between">
          <View className="flex items-baseline gap-2">
            <Text className="text-xl font-bold tracking-tight text-kitchen-ink">
              {household ? household.name : '硫酸菜谱'}
            </Text>
            {household ? (
              <Text className="text-xs text-kitchen-muted">
                {recipes.length} 道{cloudMode ? '' : ' · 本地'}
              </Text>
            ) : null}
          </View>

          <View className="flex items-center gap-2">
            {household ? (
              <View
                className="flex h-8 items-center rounded-full bg-kitchen-accent-soft px-3 active:opacity-75"
                onClick={goToMeals}
              >
                <Text className="text-xs font-semibold text-kitchen-accent">请客点菜</Text>
              </View>
            ) : null}
            <View
              className="flex h-8 items-center gap-1 rounded-full bg-kitchen-surface px-3 shadow-xs active:opacity-75"
              onClick={goToHousehold}
            >
              <Text className="text-xs font-medium text-kitchen-ink">
                {household ? '家庭' : '去设置'}
              </Text>
            </View>
          </View>
        </View>

        <View className="mt-3 flex h-10 items-center rounded-full bg-kitchen-surface px-4 shadow-xs">
          <Text className="mr-2 text-xs text-kitchen-muted">🔍</Text>
          <Input
            className="flex-1 text-sm text-kitchen-ink"
            placeholder="搜菜名、食材或厨具（如：烤箱）"
            placeholderClass="text-kitchen-muted"
            value={keyword}
            onInput={(e) => setKeyword(e.detail.value)}
          />
          {keyword ? (
            <View
              className="ml-2 flex h-6 w-6 items-center justify-center rounded-full bg-stone-100 active:opacity-70"
              onClick={() => setKeyword('')}
            >
              <Text className="text-xs text-kitchen-muted">✕</Text>
            </View>
          ) : null}
        </View>

        {pendingCaptureCount > 0 ? (
          <View
            className="mt-2.5 flex h-9 items-center justify-between rounded-2xl bg-kitchen-accent-soft px-3.5 active:opacity-80"
            onClick={goToCreate}
          >
            <Text className="text-xs font-semibold text-kitchen-accent">
              📥 {pendingCaptureCount} 条待整理素材，等 CLI 解析
            </Text>
            <Text className="text-xs text-kitchen-accent">查看 ›</Text>
          </View>
        ) : null}

        <ScrollView scrollX className="mt-2.5 whitespace-nowrap">
          <View className="inline-flex items-center gap-4">
            <View
              className="flex flex-col items-center py-1 active:opacity-75"
              onClick={() => setSelectedCategory(undefined)}
            >
              <Text
                className={`text-sm ${
                  !selectedCategory
                    ? 'font-bold text-kitchen-ink'
                    : 'font-normal text-kitchen-muted'
                }`}
              >
                全部
              </Text>
              <View
                className={`mt-1 h-0.5 w-4 rounded-full ${
                  !selectedCategory ? 'bg-kitchen-accent' : 'bg-transparent'
                }`}
              />
            </View>
            {CATEGORY_OPTIONS.map((item) => {
              const active = selectedCategory === item.value
              return (
                <View
                  key={item.value}
                  className="flex flex-col items-center py-1 active:opacity-75"
                  onClick={() => setSelectedCategory(active ? undefined : item.value)}
                >
                  <Text
                    className={`text-sm ${
                      active ? 'font-bold text-kitchen-ink' : 'font-normal text-kitchen-muted'
                    }`}
                  >
                    {item.label}
                  </Text>
                  <View
                    className={`mt-1 h-0.5 w-4 rounded-full ${
                      active ? 'bg-kitchen-accent' : 'bg-transparent'
                    }`}
                  />
                </View>
              )
            })}
          </View>
        </ScrollView>
      </View>

      {/* 清爽菜谱目录列表 */}
      <View className="flex-1 px-4 pt-1 pb-28">
        {loading ? (
          <View className="overflow-hidden rounded-3xl bg-kitchen-surface shadow-xs">
            {[1, 2, 3, 4].map((item) => (
              <View
                key={item}
                className="h-20 border-b border-kitchen-border/60 px-4 py-3.5 opacity-50"
              />
            ))}
          </View>
        ) : !household ? (
          <View className="mt-8 flex flex-col items-center rounded-3xl bg-kitchen-surface px-6 py-12 text-center shadow-xs">
            <Text className="text-lg font-bold text-kitchen-ink">开启你家的菜谱手账</Text>
            <Text className="mt-2 text-sm text-kitchen-muted">
              创建家庭空间或输入 6 位邀请码即可同步全家的菜谱。
            </Text>
            <View
              className="mt-6 flex h-11 items-center justify-center rounded-full bg-kitchen-accent px-7 active:opacity-85"
              onClick={goToHousehold}
            >
              <Text className="text-sm font-semibold text-white">创建或加入家庭</Text>
            </View>
          </View>
        ) : visibleRecipes.length === 0 ? (
          <View className="mt-8 flex flex-col items-center rounded-3xl bg-kitchen-surface px-6 py-12 text-center shadow-xs">
            <Text className="text-base font-bold text-kitchen-ink">
              {hasActiveFilter ? '没有找到符合条件的菜谱' : '家里还没有记下第一道菜'}
            </Text>
            <Text className="mt-2 text-sm text-kitchen-muted">
              {hasActiveFilter
                ? '换个食材关键词，或清除筛选条件试试。'
                : '点右下角随手丢一段口令或文字即可记下来。'}
            </Text>
            <View
              className="mt-6 flex h-11 items-center justify-center rounded-full bg-kitchen-accent px-7 active:opacity-85"
              onClick={hasActiveFilter ? resetFilters : goToCreate}
            >
              <Text className="text-sm font-semibold text-white">
                {hasActiveFilter ? '清除筛选' : '记下第一道菜'}
              </Text>
            </View>
          </View>
        ) : (
          <View className="overflow-hidden rounded-3xl bg-kitchen-surface shadow-xs">
            {visibleRecipes.map((recipe, idx) => {
              const metaLine = buildMetaLine(recipe)
              const ingredientPreview = recipe.ingredients
                .slice(0, 4)
                .map((item) => item.name)
                .join(' · ')
              const isLast = idx === visibleRecipes.length - 1

              return (
                <View
                  key={recipe.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 active:bg-kitchen-bg/70 ${
                    isLast ? '' : 'border-b border-kitchen-border/70'
                  }`}
                  onClick={() => goToDetail(recipe.id)}
                >
                  <View className="min-w-0 flex-1">
                    <View className="flex items-center gap-2">
                      <Text className="truncate text-base font-bold text-kitchen-ink">
                        {recipe.title}
                      </Text>
                      <View className="flex shrink-0 items-center gap-1">
                        <View
                          className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASS[recipe.status]}`}
                        />
                        <Text className="text-xs text-kitchen-muted">
                          {RECIPE_STATUS_LABELS[recipe.status]}
                        </Text>
                      </View>
                    </View>

                    {metaLine ? (
                      <Text className="mt-1 block truncate text-xs font-medium text-kitchen-accent">
                        {metaLine}
                      </Text>
                    ) : null}

                    {ingredientPreview ? (
                      <Text className="mt-1 block truncate text-xs text-kitchen-muted">
                        {ingredientPreview}
                        {recipe.ingredients.length > 4 ? ' 等' : ''}
                      </Text>
                    ) : null}
                  </View>

                  {recipe.coverFileId ? (
                    <Image
                      src={recipe.coverFileId}
                      mode="aspectFill"
                      lazyLoad
                      className="h-16 w-16 shrink-0 rounded-2xl"
                    />
                  ) : (
                    <Text className="shrink-0 pl-1 text-lg text-stone-300">›</Text>
                  )}
                </View>
              )
            })}
          </View>
        )}
      </View>

      {/* 底部安全区悬浮按钮 */}
      {household ? (
        <View className="fixed right-5 bottom-7 pb-[env(safe-area-inset-bottom)]">
          <View
            className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-kitchen-accent px-6 shadow-lg active:opacity-85"
            onClick={goToCreate}
          >
            <Text className="text-lg font-bold text-white">+</Text>
            <Text className="text-sm font-semibold text-white">记一道菜</Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}
