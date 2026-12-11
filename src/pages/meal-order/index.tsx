import { useMemo, useState } from 'react'
import Taro, { useDidShow, useLoad, useShareAppMessage } from '@tarojs/taro'
import { Button, Image, Input, ScrollView, Text, View } from '@tarojs/components'
import {
  aggregatePrepIngredients,
  APPLIANCE_LABELS,
  applyChefDecision,
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  getMealOrderSummary,
  INGREDIENT_GROUP_LABELS,
  type Category,
  type MealSession,
  type MenuRecipeSnapshot,
} from '@/domain'
import { isCloudModeEnabled } from '@/services/cloud'
import {
  chefUpdateMealSession,
  getMealSessionDetail,
  guestSaveMealNote,
  guestToggleMealOrder,
} from '@/services/meal-service'

const SIMULATED_GUESTS = [
  { id: 'sim-guest-1', name: '小明' },
  { id: 'sim-guest-2', name: '小红' },
]

const CATEGORY_EMOJI: Record<Category, string> = {
  stir_fry: '🍳',
  stew_soup: '🍲',
  baking_roast: '🔥',
  cold_dish: '🥗',
  staple: '🍜',
  breakfast: '🥐',
  dessert_drink: '🍮',
}

export default function MealOrderPage() {
  const [sessionId, setSessionId] = useState('')
  const [session, setSession] = useState<MealSession | null>(null)
  const [isChef, setIsChef] = useState(false)
  const [viewerId, setViewerId] = useState('guest-local')
  const [viewMode, setViewMode] = useState<'guest' | 'chef'>('guest')
  const [simGuestIndex, setSimGuestIndex] = useState(0)
  const [guestName, setGuestName] = useState('小明')
  const [guestNoteInput, setGuestNoteInput] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all')
  const [bagOpen, setBagOpen] = useState(false)
  const [removingRecipeId, setRemovingRecipeId] = useState<string | null>(null)
  const [removeReason, setRemoveReason] = useState('硬菜够啦，这道下次做')
  const [loading, setLoading] = useState(true)

  const cloudMode = isCloudModeEnabled()

  const activeGuestId = cloudMode
    ? viewerId
    : (SIMULATED_GUESTS[simGuestIndex]?.id ?? 'sim-guest-1')

  const loadDetail = async (id: string) => {
    if (!id) {
      return
    }
    setLoading(true)
    try {
      const detail = await getMealSessionDetail(id)
      if (detail) {
        setSession(detail.session)
        setIsChef(detail.isChef)
        setViewerId(detail.viewerId)
        if (!detail.isChef) {
          setViewMode('guest')
        }
      }
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '加载饭局失败',
        icon: 'none',
      })
    } finally {
      setLoading(false)
    }
  }

  useLoad((params) => {
    const id = typeof params.id === 'string' ? params.id : ''
    setSessionId(id)
  })

  useDidShow(() => {
    if (sessionId) {
      void loadDetail(sessionId)
    }
  })

  useShareAppMessage(() => ({
    title: session ? `请你吃饭！快来点菜：${session.title}` : '快来点菜啦',
    path: `/pages/meal-order/index?id=${sessionId}`,
  }))

  const recipeMap = useMemo(() => {
    const map = new Map<string, MenuRecipeSnapshot>()
    for (const item of session?.menuRecipes ?? []) {
      map.set(item.id, item)
    }
    return map
  }, [session])

  const summary = useMemo(
    () => getMealOrderSummary(session?.orderItems ?? [], session?.recommendedLimit),
    [session],
  )

  const prepIngredients = useMemo(
    () =>
      aggregatePrepIngredients(
        summary.activeItems.map((item) => item.recipeId),
        session?.menuRecipes ?? [],
      ),
    [summary.activeItems, session],
  )

  const availableCategories = useMemo(() => {
    const menu = session?.menuRecipes ?? []
    return CATEGORY_OPTIONS.filter((opt) => menu.some((item) => item.category === opt.value))
  }, [session])

  const filteredMenu = useMemo(() => {
    const all = session?.menuRecipes ?? []
    if (selectedCategory === 'all') {
      return all
    }
    return all.filter((item) => item.category === selectedCategory)
  }, [session, selectedCategory])

  const unorderedRecipes = useMemo(() => {
    const activeIds = new Set(summary.activeItems.map((item) => item.recipeId))
    return (session?.menuRecipes ?? []).filter((item) => !activeIds.has(item.id))
  }, [session, summary.activeItems])

  const handleGuestToggle = async (recipeId: string) => {
    if (!session) {
      return
    }
    try {
      const next = await guestToggleMealOrder(session.id, recipeId, activeGuestId, guestName)
      setSession(next)
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '点菜失败',
        icon: 'none',
      })
    }
  }

  const handleSaveGuestNote = async () => {
    if (!session) {
      return
    }
    try {
      const next = await guestSaveMealNote(session.id, activeGuestId, guestName, guestNoteInput)
      setSession(next)
      Taro.showToast({ title: '已记录忌口备注', icon: 'success' })
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '保存备注失败',
        icon: 'none',
      })
    }
  }

  const handleConfirmChefRemove = async () => {
    if (!session || !removingRecipeId) {
      return
    }
    const nextItems = applyChefDecision(session.orderItems, {
      type: 'remove',
      recipeId: removingRecipeId,
      reason: removeReason,
    })
    try {
      const next = await chefUpdateMealSession(session.id, { orderItems: nextItems })
      setSession(next)
      setRemovingRecipeId(null)
      Taro.showToast({ title: '已移出本场菜单', icon: 'none' })
    } catch (err) {
      Taro.showToast({ title: err instanceof Error ? err.message : '操作失败', icon: 'none' })
    }
  }

  const handleChefRestore = async (recipeId: string) => {
    if (!session) {
      return
    }
    const nextItems = applyChefDecision(session.orderItems, { type: 'restore', recipeId })
    const next = await chefUpdateMealSession(session.id, { orderItems: nextItems })
    setSession(next)
  }

  const handleChefAddDish = async (recipeId: string) => {
    if (!session) {
      return
    }
    const nextItems = applyChefDecision(session.orderItems, { type: 'add', recipeId })
    const next = await chefUpdateMealSession(session.id, { orderItems: nextItems })
    setSession(next)
    Taro.showToast({ title: '已加入本场菜单', icon: 'none' })
  }

  const handleToggleLock = async () => {
    if (!session) {
      return
    }
    const nextStatus = session.status === 'open' ? 'locked' : 'open'
    const next = await chefUpdateMealSession(session.id, { status: nextStatus })
    setSession(next)
    Taro.showToast({
      title: nextStatus === 'locked' ? '已拍板截单！朋友将看到最终菜单' : '已重新开放点菜',
      icon: 'none',
    })
  }

  const switchSimulatedGuest = (index: number) => {
    setSimGuestIndex(index)
    const target = SIMULATED_GUESTS[index]
    if (target) {
      setGuestName(target.name)
      const existingNote = session?.guestNotes.find((item) => item.guestId === target.id)
      setGuestNoteInput(existingNote?.note ?? '')
    }
  }

  const goRecipeDetail = (recipeId: string) => {
    void Taro.navigateTo({ url: `/pages/recipe-detail/index?id=${recipeId}` })
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-kitchen-bg p-4">
        <View className="h-28 rounded-3xl bg-kitchen-surface opacity-60" />
        <View className="mt-4 h-64 rounded-3xl bg-kitchen-surface opacity-60" />
      </View>
    )
  }

  if (!session) {
    return (
      <View className="flex min-h-screen flex-col items-center justify-center bg-kitchen-bg px-6">
        <Text className="text-base font-bold text-kitchen-ink">未找到该场饭局</Text>
        <View
          className="mt-4 flex h-11 items-center rounded-full bg-kitchen-accent px-6"
          onClick={() => void Taro.navigateBack()}
        >
          <Text className="text-sm text-white">返回</Text>
        </View>
      </View>
    )
  }

  const isLocked = session.status !== 'open'

  return (
    <View className="flex h-screen flex-col overflow-hidden bg-kitchen-surface text-kitchen-ink">
      {/* 顶部私房菜招牌栏 */}
      <View className="shrink-0 border-b border-kitchen-border/70 bg-kitchen-bg px-4 pt-3 pb-3">
        <View className="flex items-center justify-between gap-2">
          <View className="min-w-0 flex-1">
            <View className="flex items-center gap-2">
              <Text className="truncate text-lg font-bold text-kitchen-ink">{session.title}</Text>
              <View
                className={`shrink-0 rounded-full px-2 py-0.5 ${
                  isLocked
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-kitchen-accent-soft text-kitchen-accent'
                }`}
              >
                <Text className="text-xs font-semibold">{isLocked ? '已拍板' : '点菜中'}</Text>
              </View>
            </View>
            <Text className="mt-0.5 block truncate text-xs text-kitchen-muted">
              {session.chefNote
                ? `主厨公告：${session.chefNote}`
                : session.recommendedLimit
                  ? `硫酸私房菜 · 建议共点 ${session.recommendedLimit} 道`
                  : '硫酸私房菜 · 欢迎随便点'}
            </Text>
          </View>

          <Button
            openType="share"
            className="m-0 flex h-8 shrink-0 items-center justify-center rounded-full bg-kitchen-accent px-3.5 text-xs font-semibold text-white"
          >
            发给朋友
          </Button>
        </View>

        {/* 超量温和提醒条 */}
        {summary.isOverLimit ? (
          <View className="mt-2 flex items-center justify-between rounded-xl bg-amber-50 px-3 py-1.5">
            <Text className="text-xs font-medium text-amber-800">
              ⚠️ 已点 {summary.activeCount} 道，超过建议的 {session.recommendedLimit} 道啦
            </Text>
          </View>
        ) : null}

        {/* 主厨/点餐双视角切换条 + 本地模拟好友切换 */}
        {isChef ? (
          <View className="mt-2.5 flex items-center justify-between gap-2">
            <View className="flex flex-1 rounded-xl bg-kitchen-surface p-0.5 shadow-xs">
              <View
                className={`flex h-8 flex-1 items-center justify-center rounded-lg ${
                  viewMode === 'guest'
                    ? 'bg-kitchen-ink font-semibold text-white'
                    : 'text-kitchen-muted'
                }`}
                onClick={() => setViewMode('guest')}
              >
                <Text className="text-xs">点餐菜单</Text>
              </View>
              <View
                className={`flex h-8 flex-1 items-center justify-center rounded-lg ${
                  viewMode === 'chef'
                    ? 'bg-kitchen-ink font-semibold text-white'
                    : 'text-kitchen-muted'
                }`}
                onClick={() => setViewMode('chef')}
              >
                <Text className="text-xs">主厨审单 ({summary.activeCount})</Text>
              </View>
            </View>

            {!cloudMode && viewMode === 'guest' ? (
              <View className="flex shrink-0 items-center gap-1">
                {SIMULATED_GUESTS.map((guest, idx) => (
                  <View
                    key={guest.id}
                    className={`flex h-8 items-center rounded-lg px-2.5 ${
                      simGuestIndex === idx
                        ? 'bg-kitchen-accent-soft font-semibold text-kitchen-accent'
                        : 'bg-kitchen-surface text-kitchen-muted'
                    }`}
                    onClick={() => switchSimulatedGuest(idx)}
                  >
                    <Text className="text-xs">{guest.name}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* ============ 视图 A：经典左分类 + 右菜品 扫码点餐双栏 ============ */}
      {viewMode === 'guest' ? (
        <View className="flex min-h-0 flex-1">
          {/* 左侧竖向分类栏 */}
          <ScrollView scrollY className="h-full w-22 shrink-0 bg-kitchen-bg pb-28">
            <View className="flex flex-col">
              <View
                className={`relative flex min-h-12 flex-col items-center justify-center px-2 py-3 text-center ${
                  selectedCategory === 'all'
                    ? 'bg-kitchen-surface font-bold text-kitchen-ink'
                    : 'text-kitchen-muted'
                }`}
                onClick={() => setSelectedCategory('all')}
              >
                {selectedCategory === 'all' ? (
                  <View className="absolute top-3 bottom-3 left-0 w-1 rounded-r-full bg-kitchen-accent" />
                ) : null}
                <Text className="text-xs">全部</Text>
                <Text className="mt-0.5 text-xs opacity-70">{session.menuRecipes.length}</Text>
              </View>

              {availableCategories.map((opt) => {
                const active = selectedCategory === opt.value
                const catCount = session.menuRecipes.filter(
                  (item) => item.category === opt.value,
                ).length
                const orderedInCat = summary.activeItems.filter(
                  (order) => recipeMap.get(order.recipeId)?.category === opt.value,
                ).length

                return (
                  <View
                    key={opt.value}
                    className={`relative flex min-h-14 flex-col items-center justify-center px-2 py-3 text-center ${
                      active
                        ? 'bg-kitchen-surface font-bold text-kitchen-ink'
                        : 'text-kitchen-muted'
                    }`}
                    onClick={() => setSelectedCategory(opt.value)}
                  >
                    {active ? (
                      <View className="absolute top-3 bottom-3 left-0 w-1 rounded-r-full bg-kitchen-accent" />
                    ) : null}
                    <Text className="text-xs">{opt.label}</Text>
                    <Text className="mt-0.5 text-xs opacity-60">{catCount}</Text>
                    {orderedInCat > 0 ? (
                      <View className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-kitchen-accent px-1">
                        <Text className="text-xs leading-none text-white">{orderedInCat}</Text>
                      </View>
                    ) : null}
                  </View>
                )
              })}
            </View>
          </ScrollView>

          {/* 右侧餐厅菜单流 */}
          <ScrollView scrollY className="h-full flex-1 bg-kitchen-surface">
            <View className="flex flex-col px-3.5 pt-3 pb-32">
              <Text className="mb-2.5 block text-xs font-bold text-kitchen-muted">
                {selectedCategory === 'all'
                  ? `全部招牌（${filteredMenu.length}）`
                  : `${CATEGORY_LABELS[selectedCategory]}（${filteredMenu.length}）`}
              </Text>

              <View className="flex flex-col gap-4">
                {filteredMenu.map((recipe) => {
                  const orderItem = session.orderItems.find((item) => item.recipeId === recipe.id)
                  const iPicked = Boolean(
                    orderItem?.requesters.some((req) => req.guestId === activeGuestId),
                  )
                  const isRemoved = Boolean(orderItem?.removedByChef)
                  const requesterNames = (orderItem?.requesters ?? []).map((req) => req.guestName)
                  const emoji = recipe.category ? CATEGORY_EMOJI[recipe.category] : '🍽️'

                  return (
                    <View key={recipe.id} className="flex items-start gap-3">
                      {/* 菜品方图或暖色调餐盘缩略图 */}
                      {recipe.coverFileId ? (
                        <Image
                          src={recipe.coverFileId}
                          mode="aspectFill"
                          lazyLoad
                          className="h-22 w-22 shrink-0 rounded-2xl"
                        />
                      ) : (
                        <View className="flex h-22 w-22 shrink-0 flex-col items-center justify-center rounded-2xl bg-kitchen-bg">
                          <Text className="text-2xl">{emoji}</Text>
                          <Text className="mt-1 text-xs text-kitchen-muted">
                            {recipe.appliance ? APPLIANCE_LABELS[recipe.appliance] : '私房菜'}
                          </Text>
                        </View>
                      )}

                      {/* 右侧菜品详情与标志性圆形 + 点单钮 */}
                      <View className="flex min-h-22 min-w-0 flex-1 flex-col justify-between">
                        <View>
                          <Text
                            className={`block truncate text-base font-bold ${
                              isRemoved ? 'text-kitchen-muted line-through' : 'text-kitchen-ink'
                            }`}
                          >
                            {recipe.title}
                          </Text>

                          <Text className="mt-0.5 block truncate text-xs text-kitchen-muted">
                            {recipe.ingredients
                              .slice(0, 4)
                              .map((ing) => ing.name)
                              .join(' · ') || '主厨私房拿手菜'}
                          </Text>

                          {recipe.cookingParams?.temperature || recipe.cookingParams?.duration ? (
                            <View className="mt-1 inline-flex rounded-md bg-kitchen-bg px-1.5 py-0.5">
                              <Text className="text-xs text-kitchen-muted">
                                {[recipe.cookingParams?.temperature, recipe.cookingParams?.duration]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Text>
                            </View>
                          ) : null}
                        </View>

                        <View className="mt-2 flex items-center justify-between gap-2">
                          <View className="min-w-0 flex-1">
                            {isRemoved ? (
                              <Text className="block truncate text-xs text-amber-700">
                                下次安排：{orderItem?.chefRemovalReason || '主厨微调'}
                              </Text>
                            ) : requesterNames.length > 0 ? (
                              <Text className="block truncate text-xs font-medium text-kitchen-accent">
                                {requesterNames.join('、')} 想吃
                              </Text>
                            ) : orderItem?.addedByChef ? (
                              <Text className="block truncate text-xs font-medium text-emerald-700">
                                主厨已加菜
                              </Text>
                            ) : (
                              <Text className="block text-xs text-stone-400">可点</Text>
                            )}
                          </View>

                          {!isLocked ? (
                            iPicked ? (
                              <View
                                className="flex h-7 items-center gap-1 rounded-full bg-kitchen-accent px-3 active:opacity-80"
                                onClick={() => void handleGuestToggle(recipe.id)}
                              >
                                <Text className="text-xs font-bold text-white">已点 ✓</Text>
                              </View>
                            ) : requesterNames.length > 0 ? (
                              <View
                                className="flex h-7 items-center rounded-full bg-kitchen-accent-soft px-2.5 active:opacity-80"
                                onClick={() => void handleGuestToggle(recipe.id)}
                              >
                                <Text className="text-xs font-bold text-kitchen-accent">+1</Text>
                              </View>
                            ) : (
                              <View
                                className="flex h-7 w-7 items-center justify-center rounded-full bg-kitchen-accent shadow-xs active:opacity-80"
                                onClick={() => void handleGuestToggle(recipe.id)}
                              >
                                <Text className="text-base leading-none font-bold text-white">
                                  +
                                </Text>
                              </View>
                            )
                          ) : orderItem && !isRemoved ? (
                            <View className="rounded-full bg-emerald-50 px-2.5 py-0.5">
                              <Text className="text-xs font-semibold text-emerald-700">已确认</Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </View>
                  )
                })}
              </View>
            </View>
          </ScrollView>
        </View>
      ) : (
        /* ============ 视图 B：主厨审单与备菜视图 ============ */
        <ScrollView scrollY className="min-h-0 flex-1 bg-kitchen-bg">
          <View className="flex flex-col gap-4 px-4 pt-4 pb-28">
            <View className="rounded-3xl bg-kitchen-surface p-5 shadow-xs">
              <View className="flex items-center justify-between">
                <Text className="text-base font-bold text-kitchen-ink">
                  本场待做菜单（{summary.activeCount} 道）
                </Text>
                <Text className="text-xs text-kitchen-muted">点菜名直达详情</Text>
              </View>

              {removingRecipeId ? (
                <View className="mt-3 rounded-2xl bg-kitchen-accent-soft p-3.5">
                  <Text className="block text-xs font-bold text-kitchen-accent">
                    移出「{recipeMap.get(removingRecipeId)?.title}」并给朋友留一句说明：
                  </Text>
                  <View className="mt-2 flex items-center gap-2">
                    <View className="flex h-10 flex-1 items-center rounded-xl bg-white px-3">
                      <Input
                        className="w-full text-xs text-kitchen-ink"
                        value={removeReason}
                        onInput={(e) => setRemoveReason(e.detail.value)}
                      />
                    </View>
                    <View
                      className="flex h-10 items-center rounded-xl bg-kitchen-accent px-3.5"
                      onClick={() => void handleConfirmChefRemove()}
                    >
                      <Text className="text-xs font-semibold text-white">确认</Text>
                    </View>
                    <View
                      className="flex h-10 items-center rounded-xl bg-white px-3"
                      onClick={() => setRemovingRecipeId(null)}
                    >
                      <Text className="text-xs text-kitchen-muted">取消</Text>
                    </View>
                  </View>
                </View>
              ) : null}

              {summary.activeItems.length === 0 ? (
                <Text className="mt-3 block text-sm text-kitchen-muted">
                  朋友们还没点菜，点右上角「发给朋友」转发微信群，或切回「点餐菜单」模拟体验！
                </Text>
              ) : (
                <View className="mt-3 flex flex-col">
                  {summary.activeItems.map((item) => {
                    const recipe = recipeMap.get(item.recipeId)
                    if (!recipe) {
                      return null
                    }
                    const requesterText =
                      item.requesters.length > 0
                        ? `${item.requesters.map((r) => r.guestName).join('、')} 点了（${item.requesters.length}人想吃）`
                        : '主厨自加'
                    return (
                      <View
                        key={item.recipeId}
                        className="flex min-h-12 items-center justify-between gap-2 border-b border-kitchen-border/70 py-3"
                      >
                        <View
                          className="min-w-0 flex-1 active:opacity-75"
                          onClick={() => goRecipeDetail(recipe.id)}
                        >
                          <Text className="block truncate text-base font-bold text-kitchen-ink">
                            {recipe.title}
                          </Text>
                          <Text className="mt-0.5 block text-xs text-kitchen-accent">
                            {requesterText}
                            {recipe.appliance ? ` · ${APPLIANCE_LABELS[recipe.appliance]}` : ''}
                          </Text>
                        </View>
                        <View
                          className="flex h-8 shrink-0 items-center rounded-full bg-kitchen-bg px-3 active:opacity-75"
                          onClick={() => setRemovingRecipeId(item.recipeId)}
                        >
                          <Text className="text-xs text-rose-700">移出</Text>
                        </View>
                      </View>
                    )
                  })}
                </View>
              )}

              {unorderedRecipes.length > 0 ? (
                <View className="mt-4">
                  <Text className="block text-xs font-bold text-kitchen-muted">主厨快捷补菜</Text>
                  <View className="mt-2 flex flex-wrap gap-2">
                    {unorderedRecipes.map((recipe) => (
                      <View
                        key={recipe.id}
                        className="flex h-8 items-center rounded-full bg-kitchen-bg px-3 active:opacity-75"
                        onClick={() => void handleChefAddDish(recipe.id)}
                      >
                        <Text className="text-xs text-kitchen-ink">+ {recipe.title}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {summary.removedItems.length > 0 ? (
                <View className="mt-4 rounded-2xl bg-kitchen-bg p-3.5">
                  <Text className="block text-xs font-bold text-kitchen-muted">
                    主厨已移出（{summary.removedItems.length}）
                  </Text>
                  <View className="mt-2 flex flex-col gap-2">
                    {summary.removedItems.map((item) => {
                      const recipe = recipeMap.get(item.recipeId)
                      if (!recipe) {
                        return null
                      }
                      return (
                        <View
                          key={item.recipeId}
                          className="flex items-center justify-between gap-2"
                        >
                          <View className="min-w-0 flex-1">
                            <Text className="block truncate text-xs text-kitchen-muted line-through">
                              {recipe.title}
                            </Text>
                            {item.chefRemovalReason ? (
                              <Text className="block text-xs text-kitchen-muted">
                                说明：{item.chefRemovalReason}
                              </Text>
                            ) : null}
                          </View>
                          <Text
                            className="px-2 py-1 text-xs font-medium text-kitchen-accent"
                            onClick={() => void handleChefRestore(item.recipeId)}
                          >
                            恢复
                          </Text>
                        </View>
                      )
                    })}
                  </View>
                </View>
              ) : null}
            </View>

            {session.guestNotes.length > 0 ? (
              <View className="rounded-3xl bg-kitchen-surface p-5 shadow-xs">
                <Text className="block text-base font-bold text-kitchen-ink">朋友忌口与备注</Text>
                <View className="mt-2.5 flex flex-col gap-2">
                  {session.guestNotes.map((item) => (
                    <View key={item.guestId} className="rounded-2xl bg-kitchen-bg px-3.5 py-2.5">
                      <Text className="text-xs font-bold text-kitchen-ink">{item.guestName}：</Text>
                      <Text className="text-xs text-kitchen-muted">{item.note}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {prepIngredients.length > 0 ? (
              <View className="rounded-3xl bg-kitchen-surface p-5 shadow-xs">
                <View className="flex items-center justify-between">
                  <Text className="text-base font-bold text-kitchen-ink">
                    本场备菜食材汇总（{prepIngredients.length} 项）
                  </Text>
                  <Text className="text-xs text-kitchen-muted">方便买菜备料</Text>
                </View>
                <View className="mt-3 flex flex-col">
                  {prepIngredients.map((item) => (
                    <View
                      key={`${item.group}-${item.name}`}
                      className="flex items-start justify-between gap-3 border-b border-kitchen-border/70 py-2.5"
                    >
                      <View className="flex items-center gap-2">
                        <Text className="rounded bg-kitchen-bg px-1.5 py-0.5 text-xs text-kitchen-muted">
                          {INGREDIENT_GROUP_LABELS[item.group]}
                        </Text>
                        <Text className="text-sm font-semibold text-kitchen-ink">{item.name}</Text>
                      </View>
                      <Text className="flex-1 text-right text-xs text-kitchen-muted">
                        {item.details
                          .map((d) =>
                            item.details.length > 1 ? `${d.amount}(${d.recipeTitle})` : d.amount,
                          )
                          .join(' + ')}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        </ScrollView>
      )}

      {/* ============ 底部弹出「已点餐盘」抽屉（点餐视角） ============ */}
      {viewMode === 'guest' && bagOpen ? (
        <View
          className="fixed inset-0 z-30 flex flex-col justify-end bg-black/45"
          onClick={() => setBagOpen(false)}
        >
          <View
            className="max-h-[75vh] rounded-t-3xl bg-kitchen-surface px-5 pt-4 pb-24"
            onClick={(e) => e.stopPropagation()}
          >
            <View className="flex items-center justify-between pb-3">
              <Text className="text-base font-bold text-kitchen-ink">
                本场已点菜单（{summary.activeCount} 道）
              </Text>
              <Text className="text-xs text-kitchen-muted" onClick={() => setBagOpen(false)}>
                收起 ✕
              </Text>
            </View>

            {/* 称呼与忌口备注（收进抽屉，菜单区彻底清爽） */}
            <View className="mb-3 rounded-2xl bg-kitchen-bg p-3">
              <Text className="block text-xs font-bold text-kitchen-muted">我的称呼与忌口备注</Text>
              <View className="mt-2 flex items-center gap-2">
                <View className="flex h-9 w-20 shrink-0 items-center rounded-xl bg-white px-2.5">
                  <Input
                    className="w-full text-xs font-semibold text-kitchen-ink"
                    placeholder="称呼"
                    value={guestName}
                    onInput={(e) => setGuestName(e.detail.value)}
                  />
                </View>
                <View className="flex h-9 flex-1 items-center rounded-xl bg-white px-2.5">
                  <Input
                    className="w-full text-xs text-kitchen-ink"
                    placeholder="如：微辣、不要香菜"
                    value={guestNoteInput}
                    disabled={isLocked}
                    onInput={(e) => setGuestNoteInput(e.detail.value)}
                  />
                </View>
                {!isLocked ? (
                  <View
                    className="flex h-9 shrink-0 items-center rounded-xl bg-kitchen-ink px-3 active:opacity-80"
                    onClick={() => void handleSaveGuestNote()}
                  >
                    <Text className="text-xs font-semibold text-white">保存</Text>
                  </View>
                ) : null}
              </View>
            </View>

            <ScrollView scrollY className="max-h-64">
              {summary.activeItems.length === 0 ? (
                <Text className="py-6 text-center text-sm text-kitchen-muted">
                  餐盘还是空的，快去菜单里点几道想吃的菜吧！
                </Text>
              ) : (
                <View className="flex flex-col">
                  {summary.activeItems.map((item) => {
                    const recipe = recipeMap.get(item.recipeId)
                    if (!recipe) {
                      return null
                    }
                    const iPicked = item.requesters.some((req) => req.guestId === activeGuestId)
                    return (
                      <View
                        key={item.recipeId}
                        className="flex min-h-12 items-center justify-between border-b border-kitchen-border/70 py-2.5"
                      >
                        <View className="min-w-0 flex-1">
                          <Text className="block truncate text-sm font-bold text-kitchen-ink">
                            {recipe.title}
                          </Text>
                          <Text className="mt-0.5 block text-xs text-kitchen-muted">
                            {item.requesters.length > 0
                              ? `${item.requesters.map((r) => r.guestName).join('、')} 想吃`
                              : '主厨加菜'}
                          </Text>
                        </View>
                        {!isLocked && iPicked ? (
                          <View
                            className="flex h-7 items-center rounded-full bg-kitchen-bg px-3 active:opacity-75"
                            onClick={() => void handleGuestToggle(recipe.id)}
                          >
                            <Text className="text-xs text-rose-700">取消</Text>
                          </View>
                        ) : null}
                      </View>
                    )
                  })}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      ) : null}

      {/* ============ 底部悬浮深色餐盘购物袋条（点餐视角） ============ */}
      {viewMode === 'guest' ? (
        <View className="fixed right-4 bottom-5 left-4 z-40 pb-[env(safe-area-inset-bottom)]">
          <View className="flex h-14 items-center justify-between overflow-hidden rounded-full bg-kitchen-ink pl-4 pr-1.5 shadow-xl">
            <View
              className="flex flex-1 items-center gap-3 active:opacity-85"
              onClick={() => setBagOpen((prev) => !prev)}
            >
              <View className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                <Text className="text-xl">🍽️</Text>
                {summary.activeCount > 0 ? (
                  <View className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-kitchen-accent px-1">
                    <Text className="text-xs font-bold text-white">{summary.activeCount}</Text>
                  </View>
                ) : null}
              </View>
              <View>
                <Text className="block text-sm font-bold text-white">
                  {summary.activeCount > 0 ? `已点 ${summary.activeCount} 道菜` : '快点几道想吃的'}
                </Text>
                <Text className="block text-xs text-stone-300">
                  {bagOpen ? '点击收起已点清单' : '点这里看清单 & 填忌口'}
                </Text>
              </View>
            </View>

            <View
              className="flex h-11 items-center justify-center rounded-full bg-kitchen-accent px-5 active:opacity-85"
              onClick={() => {
                if (isChef) {
                  setBagOpen(false)
                  setViewMode('chef')
                } else {
                  setBagOpen(true)
                }
              }}
            >
              <Text className="text-sm font-semibold text-white">
                {isChef ? '去审单' : isLocked ? '看最终菜单' : '选好了'}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        /* ============ 底部主厨拍板栏（审单视角） ============ */
        <View className="fixed right-0 bottom-0 left-0 z-20 border-t border-kitchen-border/80 bg-kitchen-surface/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
          <View
            className={`flex h-12 items-center justify-center rounded-2xl shadow-sm active:opacity-85 ${
              isLocked ? 'bg-kitchen-ink' : 'bg-kitchen-accent'
            }`}
            onClick={() => void handleToggleLock()}
          >
            <Text className="text-base font-semibold text-white">
              {isLocked ? '重新开放点菜' : `拍板截单（锁定 ${summary.activeCount} 道正式菜单）`}
            </Text>
          </View>
        </View>
      )}
    </View>
  )
}
