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

export default function MealOrderPage() {
  const [sessionId, setSessionId] = useState('')
  const [session, setSession] = useState<MealSession | null>(null)
  const [isChef, setIsChef] = useState(false)
  const [viewerId, setViewerId] = useState('guest-local')
  const [viewMode, setViewMode] = useState<'chef' | 'guest'>('chef')
  const [simGuestIndex, setSimGuestIndex] = useState(0)
  const [guestName, setGuestName] = useState('小明')
  const [guestNoteInput, setGuestNoteInput] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<Category | undefined>(undefined)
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

  const filteredMenu = useMemo(() => {
    const all = session?.menuRecipes ?? []
    if (!selectedCategory) {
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
      Taro.showToast({ title: '已提交忌口备注', icon: 'success' })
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
        <View className="h-32 rounded-3xl bg-kitchen-surface opacity-60" />
        <View className="mt-4 h-48 rounded-3xl bg-kitchen-surface opacity-60" />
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
    <View className="min-h-screen bg-kitchen-bg px-4 pt-4 pb-28 text-kitchen-ink">
      {/* 顶部饭局信息卡 */}
      <View className="rounded-3xl bg-kitchen-surface p-5 shadow-xs">
        <View className="flex items-start justify-between gap-2">
          <View className="flex-1">
            <Text className="block text-xl font-bold text-kitchen-ink">{session.title}</Text>
            <Text className="mt-1 block text-xs text-kitchen-muted">
              {isLocked ? '主厨已拍板最终菜单' : '点菜进行中'} · 已选 {summary.activeCount} 道
              {session.recommendedLimit ? `（建议 ${session.recommendedLimit} 道）` : ''}
            </Text>
          </View>
          <Button
            openType="share"
            className="m-0 flex h-9 items-center justify-center rounded-full bg-kitchen-accent px-4 text-xs font-semibold text-white"
          >
            发给朋友点菜
          </Button>
        </View>

        {session.chefNote ? (
          <View className="mt-3 rounded-2xl bg-kitchen-bg px-3.5 py-2.5">
            <Text className="text-xs text-kitchen-ink">主厨提示：{session.chefNote}</Text>
          </View>
        ) : null}

        {summary.isOverLimit ? (
          <View className="mt-3 rounded-2xl bg-amber-50 px-3.5 py-2.5">
            <Text className="text-xs font-semibold text-amber-800">
              ⚠️ 当前已点 {summary.activeCount} 道，超过主厨建议的 {session.recommendedLimit} 道啦
              {isChef ? '，可在主厨视图适当删减。' : '，主厨稍后会酌情微调哦~'}
            </Text>
          </View>
        ) : null}

        {/* 主厨视角 / 好友点菜视角切换 */}
        {isChef ? (
          <View className="mt-4 flex rounded-2xl bg-kitchen-bg p-1">
            <View
              className={`flex h-9 flex-1 items-center justify-center rounded-xl ${
                viewMode === 'chef'
                  ? 'bg-kitchen-surface font-semibold text-kitchen-ink shadow-xs'
                  : 'text-kitchen-muted'
              }`}
              onClick={() => setViewMode('chef')}
            >
              <Text className="text-xs">主厨审单与备菜</Text>
            </View>
            <View
              className={`flex h-9 flex-1 items-center justify-center rounded-xl ${
                viewMode === 'guest'
                  ? 'bg-kitchen-surface font-semibold text-kitchen-ink shadow-xs'
                  : 'text-kitchen-muted'
              }`}
              onClick={() => setViewMode('guest')}
            >
              <Text className="text-xs">{cloudMode ? '预览好友视角' : '模拟好友点菜'}</Text>
            </View>
          </View>
        ) : null}
      </View>

      {/* ============ 好友点菜视角 ============ */}
      {viewMode === 'guest' ? (
        <View className="mt-4 flex flex-col gap-4">
          {/* 访客称呼与忌口 */}
          <View className="rounded-3xl bg-kitchen-surface p-4 shadow-xs">
            {!cloudMode ? (
              <View className="mb-3 flex items-center gap-2">
                <Text className="text-xs text-kitchen-muted">本地模拟身份：</Text>
                {SIMULATED_GUESTS.map((guest, idx) => (
                  <View
                    key={guest.id}
                    className={`flex h-7 items-center rounded-full px-3 ${
                      simGuestIndex === idx
                        ? 'bg-kitchen-ink text-white'
                        : 'bg-kitchen-bg text-kitchen-muted'
                    }`}
                    onClick={() => switchSimulatedGuest(idx)}
                  >
                    <Text className="text-xs">{guest.name}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View className="flex gap-2">
              <View className="flex h-10 w-24 shrink-0 items-center rounded-xl bg-kitchen-bg px-3">
                <Input
                  className="w-full text-xs font-semibold text-kitchen-ink"
                  placeholder="你的称呼"
                  value={guestName}
                  onInput={(e) => setGuestName(e.detail.value)}
                />
              </View>
              <View className="flex h-10 flex-1 items-center rounded-xl bg-kitchen-bg px-3">
                <Input
                  className="w-full text-xs text-kitchen-ink"
                  placeholder="忌口或口味备注（如：微辣不要香菜）"
                  value={guestNoteInput}
                  disabled={isLocked}
                  onInput={(e) => setGuestNoteInput(e.detail.value)}
                />
              </View>
              {!isLocked ? (
                <View
                  className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-kitchen-ink px-3.5 active:opacity-80"
                  onClick={() => void handleSaveGuestNote()}
                >
                  <Text className="text-xs font-semibold text-white">留言</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* 分类筛选 */}
          <ScrollView scrollX className="whitespace-nowrap">
            <View className="inline-flex items-center gap-2">
              <View
                className={`flex h-8 items-center rounded-full px-3.5 ${
                  !selectedCategory
                    ? 'bg-kitchen-ink text-white'
                    : 'bg-kitchen-surface text-kitchen-muted'
                }`}
                onClick={() => setSelectedCategory(undefined)}
              >
                <Text className="text-xs font-medium">全部 ({session.menuRecipes.length})</Text>
              </View>
              {CATEGORY_OPTIONS.filter((opt) =>
                session.menuRecipes.some((item) => item.category === opt.value),
              ).map((opt) => {
                const active = selectedCategory === opt.value
                return (
                  <View
                    key={opt.value}
                    className={`flex h-8 items-center rounded-full px-3.5 ${
                      active ? 'bg-kitchen-ink text-white' : 'bg-kitchen-surface text-kitchen-muted'
                    }`}
                    onClick={() => setSelectedCategory(active ? undefined : opt.value)}
                  >
                    <Text className="text-xs font-medium">{opt.label}</Text>
                  </View>
                )
              })}
            </View>
          </ScrollView>

          {/* 菜单点选列表 */}
          <View className="overflow-hidden rounded-3xl bg-kitchen-surface shadow-xs">
            {filteredMenu.map((recipe, idx) => {
              const orderItem = session.orderItems.find((item) => item.recipeId === recipe.id)
              const iPicked = Boolean(
                orderItem?.requesters.some((req) => req.guestId === activeGuestId),
              )
              const isRemoved = Boolean(orderItem?.removedByChef)
              const requesterNames = (orderItem?.requesters ?? []).map((req) => req.guestName)
              const isLast = idx === filteredMenu.length - 1

              return (
                <View
                  key={recipe.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
                    isLast ? '' : 'border-b border-kitchen-border/70'
                  }`}
                >
                  {recipe.coverFileId ? (
                    <Image
                      src={recipe.coverFileId}
                      mode="aspectFill"
                      lazyLoad
                      className="h-16 w-16 shrink-0 rounded-2xl"
                    />
                  ) : null}

                  <View className="min-w-0 flex-1">
                    <Text
                      className={`block truncate text-base font-bold ${
                        isRemoved ? 'text-kitchen-muted line-through' : 'text-kitchen-ink'
                      }`}
                    >
                      {recipe.title}
                    </Text>
                    <Text className="mt-0.5 block truncate text-xs text-kitchen-muted">
                      {recipe.category ? CATEGORY_LABELS[recipe.category] : ''}
                      {recipe.appliance ? ` · ${APPLIANCE_LABELS[recipe.appliance]}` : ''}
                      {recipe.ingredients.length > 0
                        ? ` · ${recipe.ingredients
                            .slice(0, 3)
                            .map((ing) => ing.name)
                            .join('、')}`
                        : ''}
                    </Text>

                    {isRemoved ? (
                      <Text className="mt-1 block text-xs text-amber-700">
                        主厨微调：{orderItem?.chefRemovalReason || '下次安排'}
                      </Text>
                    ) : requesterNames.length > 0 || orderItem?.addedByChef ? (
                      <Text className="mt-1 block text-xs font-medium text-kitchen-accent">
                        {requesterNames.length > 0
                          ? `${requesterNames.join('、')} 想吃`
                          : '主厨已安排'}
                      </Text>
                    ) : null}
                  </View>

                  {!isLocked ? (
                    <View
                      className={`flex h-9 shrink-0 items-center justify-center rounded-full px-3.5 active:opacity-80 ${
                        iPicked
                          ? 'bg-kitchen-accent text-white'
                          : requesterNames.length > 0
                            ? 'bg-kitchen-accent-soft text-kitchen-accent'
                            : 'bg-kitchen-bg text-kitchen-ink'
                      }`}
                      onClick={() => void handleGuestToggle(recipe.id)}
                    >
                      <Text className="text-xs font-semibold">
                        {iPicked ? '已点 ✓' : requesterNames.length > 0 ? '+1 也想吃' : '+ 点这道'}
                      </Text>
                    </View>
                  ) : orderItem && !isRemoved ? (
                    <View className="rounded-full bg-emerald-50 px-3 py-1">
                      <Text className="text-xs font-semibold text-emerald-700">今晚必做</Text>
                    </View>
                  ) : null}
                </View>
              )
            })}
          </View>
        </View>
      ) : (
        /* ============ 主厨审单与备菜视图 ============ */
        <View className="mt-4 flex flex-col gap-4">
          {/* 本场已点菜单（主厨审单） */}
          <View className="rounded-3xl bg-kitchen-surface p-5 shadow-xs">
            <View className="flex items-center justify-between">
              <Text className="text-base font-bold text-kitchen-ink">
                本场待做菜单（{summary.activeCount} 道）
              </Text>
              <Text className="text-xs text-kitchen-muted">点菜名直达详情做菜</Text>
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
                    <Text className="text-xs font-semibold text-white">确认移出</Text>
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
                朋友们还没开始点菜，点右上角「发给朋友点菜」转发到微信群，或切到「模拟好友点菜」试试！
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

            {/* 主厨补菜 */}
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

            {/* 已移出的菜（可一键恢复） */}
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
                      <View key={item.recipeId} className="flex items-center justify-between gap-2">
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

          {/* 朋友忌口备注汇总 */}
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

          {/* 本场备菜食材汇总 */}
          {prepIngredients.length > 0 ? (
            <View className="rounded-3xl bg-kitchen-surface p-5 shadow-xs">
              <View className="flex items-center justify-between">
                <Text className="text-base font-bold text-kitchen-ink">
                  本场备菜食材汇总（{prepIngredients.length} 项）
                </Text>
                <Text className="text-xs text-kitchen-muted">按已确认菜单汇总</Text>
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
      )}

      {/* 底部操作栏 */}
      {isChef && viewMode === 'chef' ? (
        <View className="fixed right-0 bottom-0 left-0 border-t border-kitchen-border/80 bg-kitchen-surface/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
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
      ) : null}
    </View>
  )
}
