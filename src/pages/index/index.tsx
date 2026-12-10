import { useMemo, useState } from 'react'
import Taro, { useDidShow } from '@tarojs/taro'
import { Input, ScrollView, Text, View } from '@tarojs/components'
import {
  APPLIANCE_LABELS,
  CATEGORY_OPTIONS,
  filterRecipes,
  RECIPE_STATUS_OPTIONS,
  type Category,
  type Household,
  type Recipe,
  type RecipeStatus,
} from '@/domain'
import { PlatformPill } from '@/components/PlatformPill'
import { RecipeCover } from '@/components/RecipeCover'
import { StatusBadge } from '@/components/StatusBadge'
import { isCloudModeEnabled } from '@/services/cloud'
import { getCurrentHousehold } from '@/services/household-service'
import { listCaptures } from '@/services/inbox-service'
import { listRecipes } from '@/services/recipe-service'

export default function IndexPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [memberCount, setMemberCount] = useState(0)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [pendingCaptureCount, setPendingCaptureCount] = useState(0)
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

  const statusCounts = useMemo(() => {
    const counts: Record<RecipeStatus, number> = {
      to_try: 0,
      regular: 0,
      signature: 0,
    }
    for (const item of recipes) {
      counts[item.status] += 1
    }
    return counts
  }, [recipes])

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
    void Taro.navigateTo({ url: '/pages/inbox/index' })
  }

  const goToDetail = (id: string) => {
    void Taro.navigateTo({ url: `/pages/recipe-detail/index?id=${id}` })
  }

  return (
    <View className="flex min-h-screen flex-col bg-kitchen-bg text-kitchen-ink">
      {/* 顶部清爽标题栏 + 搜索 */}
      <View className="bg-kitchen-bg px-4 pt-3 pb-2">
        <View className="flex items-center justify-between">
          <View className="flex flex-col">
            <View className="flex items-center gap-2">
              <Text className="text-2xl font-bold tracking-tight text-kitchen-ink">
                {household ? household.name : '硫酸菜谱'}
              </Text>
              {!cloudMode ? (
                <View className="rounded-full bg-stone-200/80 px-2 py-0.5">
                  <Text className="text-xs text-kitchen-muted">本地体验</Text>
                </View>
              ) : null}
            </View>
            <Text className="mt-1 text-xs text-kitchen-muted">
              {household
                ? `${memberCount} 位家人共享 · 已收录 ${recipes.length} 道家常菜`
                : '创建或加入家庭空间，同步全家的菜谱手账'}
            </Text>
          </View>

          <View
            className="flex h-9 items-center gap-1 rounded-full bg-kitchen-surface px-3.5 shadow-sm active:opacity-75"
            onClick={goToHousehold}
          >
            <Text className="text-xs">🏠</Text>
            <Text className="text-xs font-medium text-kitchen-ink">
              {household ? '家庭' : '去设置'}
            </Text>
          </View>
        </View>

        {/* 胶囊搜索框（标准 44pt = h-11 高度） */}
        <View className="mt-3.5 flex h-11 items-center rounded-full bg-kitchen-surface px-4 shadow-sm">
          <Text className="mr-2 text-sm text-kitchen-muted">🔍</Text>
          <Input
            className="flex-1 text-sm text-kitchen-ink"
            placeholder="搜菜名、冰箱食材、烤箱/空气炸锅或标签"
            placeholderClass="text-kitchen-muted"
            value={keyword}
            onInput={(e) => setKeyword(e.detail.value)}
          />
          {keyword ? (
            <View
              className="ml-2 flex h-7 w-7 items-center justify-center rounded-full bg-stone-100 active:opacity-70"
              onClick={() => setKeyword('')}
            >
              <Text className="text-xs text-kitchen-muted">✕</Text>
            </View>
          ) : null}
        </View>

        {pendingCaptureCount > 0 ? (
          <View
            className="mt-3 flex h-10 items-center justify-between rounded-2xl bg-kitchen-accent-soft px-4 active:opacity-80"
            onClick={goToCreate}
          >
            <Text className="text-xs font-semibold text-kitchen-accent">
              📥 收件箱有 {pendingCaptureCount} 条待整理素材，等 CLI AI 解析
            </Text>
            <Text className="text-xs text-kitchen-accent">查看 →</Text>
          </View>
        ) : null}

        {/* 分类横滑标签栏 */}
        <ScrollView scrollX className="mt-3.5 whitespace-nowrap">
          <View className="inline-flex items-center gap-4 pb-1">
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
                className={`mt-1 h-1 w-5 rounded-full ${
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
                    className={`mt-1 h-1 w-5 rounded-full ${
                      active ? 'bg-kitchen-accent' : 'bg-transparent'
                    }`}
                  />
                </View>
              )
            })}
          </View>
        </ScrollView>

        {/* 紧凑状态分段胶囊 */}
        <View className="mt-1.5 flex items-center gap-2">
          <View
            className={`flex h-8 items-center rounded-full px-3 active:opacity-80 ${
              !selectedStatus
                ? 'bg-kitchen-ink text-white'
                : 'bg-kitchen-surface text-kitchen-muted shadow-xs'
            }`}
            onClick={() => setSelectedStatus(undefined)}
          >
            <Text className="text-xs font-medium">全部 {recipes.length}</Text>
          </View>
          {RECIPE_STATUS_OPTIONS.map((item) => {
            const active = selectedStatus === item.value
            return (
              <View
                key={item.value}
                className={`flex h-8 items-center rounded-full px-3 active:opacity-80 ${
                  active
                    ? 'bg-kitchen-accent text-white'
                    : 'bg-kitchen-surface text-kitchen-muted shadow-xs'
                }`}
                onClick={() => setSelectedStatus(active ? undefined : item.value)}
              >
                <Text className="text-xs font-medium">
                  {item.label} {statusCounts[item.value]}
                </Text>
              </View>
            )
          })}
        </View>
      </View>

      {/* 菜谱视觉卡片流 */}
      <View className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-28">
        {loading ? (
          <View className="flex flex-col gap-4">
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                className="h-52 rounded-3xl bg-kitchen-surface opacity-60 shadow-sm"
              />
            ))}
          </View>
        ) : !household ? (
          <View className="mt-8 flex flex-col items-center rounded-3xl bg-kitchen-surface px-6 py-12 text-center shadow-sm">
            <Text className="text-4xl">🍲</Text>
            <Text className="mt-3 text-lg font-bold text-kitchen-ink">开启你家的菜谱手账</Text>
            <Text className="mt-2 text-sm leading-relaxed text-kitchen-muted">
              创建一个家庭空间，或输入家人的 6 位邀请码，即可和家人一起收藏与查阅菜谱。
            </Text>
            <View
              className="mt-6 flex h-12 items-center justify-center rounded-full bg-kitchen-accent px-8 shadow-md active:opacity-85"
              onClick={goToHousehold}
            >
              <Text className="text-sm font-semibold text-white">创建或加入家庭</Text>
            </View>
          </View>
        ) : visibleRecipes.length === 0 ? (
          <View className="mt-8 flex flex-col items-center rounded-3xl bg-kitchen-surface px-6 py-12 text-center shadow-sm">
            <Text className="text-4xl">🔎</Text>
            <Text className="mt-3 text-base font-bold text-kitchen-ink">
              {hasActiveFilter ? '没有找到符合条件的菜谱' : '家里还没有记下第一道菜'}
            </Text>
            <Text className="mt-2 text-sm text-kitchen-muted">
              {hasActiveFilter
                ? '换个食材关键词，或清除当前筛选条件试试。'
                : '刷到想做的菜谱视频，花 10 秒记个菜名和链接就能存进来。'}
            </Text>
            <View
              className="mt-6 flex h-11 items-center justify-center rounded-full bg-kitchen-accent px-7 shadow-sm active:opacity-85"
              onClick={hasActiveFilter ? resetFilters : goToCreate}
            >
              <Text className="text-sm font-semibold text-white">
                {hasActiveFilter ? '清除全部筛选' : '记下第一道菜'}
              </Text>
            </View>
          </View>
        ) : (
          visibleRecipes.map((recipe) => (
            <View
              key={recipe.id}
              className="overflow-hidden rounded-3xl bg-kitchen-surface shadow-sm active:opacity-92"
              onClick={() => goToDetail(recipe.id)}
            >
              {/* 顶部视觉封面 */}
              <RecipeCover
                title={recipe.title}
                coverFileId={recipe.coverFileId}
                category={recipe.category}
                size="card"
              />

              {/* 卡片信息区 */}
              <View className="px-4 py-3.5">
                {/* 若有真实照片，此处展示菜名；无照片时封面已展示菜名，避免重复 */}
                {recipe.coverFileId ? (
                  <View className="mb-2 flex items-start justify-between gap-2">
                    <Text className="flex-1 text-lg font-bold text-kitchen-ink">
                      {recipe.title}
                    </Text>
                    <StatusBadge status={recipe.status} />
                  </View>
                ) : (
                  <View className="mb-2.5 flex items-center justify-between gap-2">
                    <StatusBadge status={recipe.status} />
                    {recipe.source ? <PlatformPill platform={recipe.source.platform} /> : null}
                  </View>
                )}

                {recipe.coverFileId && recipe.source ? (
                  <View className="mb-2.5 flex items-center gap-2">
                    <PlatformPill platform={recipe.source.platform} />
                    {recipe.appliance || recipe.cookingParams?.temperature ? (
                      <View className="mb-2 flex flex-wrap items-center gap-1.5">
                        {recipe.appliance ? (
                          <View className="rounded-full bg-kitchen-accent-soft px-2.5 py-0.5">
                            <Text className="text-xs font-semibold text-kitchen-accent">
                              🔥 {APPLIANCE_LABELS[recipe.appliance]}
                            </Text>
                          </View>
                        ) : null}
                        {recipe.cookingParams?.temperature ? (
                          <Text className="text-xs font-medium text-kitchen-ink">
                            {recipe.cookingParams.temperature}
                          </Text>
                        ) : null}
                        {recipe.cookingParams?.duration ? (
                          <Text className="text-xs text-kitchen-muted">
                            · {recipe.cookingParams.duration}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}

                    {recipe.ingredients.length > 0 ? (
                      <Text className="text-xs text-kitchen-muted">
                        {recipe.ingredients.length} 项食材 · {recipe.steps.length} 步
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {recipe.appliance || recipe.cookingParams?.temperature ? (
                  <View className="mb-2 flex flex-wrap items-center gap-1.5">
                    {recipe.appliance ? (
                      <View className="rounded-full bg-kitchen-accent-soft px-2.5 py-0.5">
                        <Text className="text-xs font-semibold text-kitchen-accent">
                          🔥 {APPLIANCE_LABELS[recipe.appliance]}
                        </Text>
                      </View>
                    ) : null}
                    {recipe.cookingParams?.temperature ? (
                      <Text className="text-xs font-medium text-kitchen-ink">
                        {recipe.cookingParams.temperature}
                      </Text>
                    ) : null}
                    {recipe.cookingParams?.duration ? (
                      <Text className="text-xs text-kitchen-muted">
                        · {recipe.cookingParams.duration}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {recipe.ingredients.length > 0 ? (
                  <Text className="block text-sm text-kitchen-muted">
                    {recipe.ingredients
                      .slice(0, 5)
                      .map((item) => item.name)
                      .join(' · ')}
                    {recipe.ingredients.length > 5 ? ' 等' : ''}
                  </Text>
                ) : null}

                {recipe.familyNote ? (
                  <View className="mt-3 rounded-2xl border-l-4 border-kitchen-accent bg-kitchen-bg px-3 py-2">
                    <Text className="block text-xs leading-relaxed text-kitchen-ink">
                      “{recipe.familyNote}”
                    </Text>
                  </View>
                ) : null}

                {recipe.tags.length > 0 ? (
                  <View className="mt-3 flex flex-wrap gap-1.5">
                    {recipe.tags.map((tag) => (
                      <View key={tag} className="rounded-full bg-kitchen-bg px-2.5 py-1">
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

      {/* 底部安全区悬浮主按钮（标准 48pt = h-12） */}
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
