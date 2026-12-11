import { useState } from 'react'
import Taro, { useDidHide, useDidShow, useLoad, useUnload } from '@tarojs/taro'
import { Input, Text, View } from '@tarojs/components'
import {
  APPLIANCE_LABELS,
  CATEGORY_LABELS,
  computeScaleRatio,
  formatScaledNumber,
  INGREDIENT_GROUP_LABELS,
  INGREDIENT_GROUP_OPTIONS,
  parseIngredientAmount,
  scaleIngredientAmount,
  SOURCE_PLATFORM_LABELS,
  type Ingredient,
  type Recipe,
} from '@/domain'
import { PlatformPill } from '@/components/PlatformPill'
import { RecipeCover } from '@/components/RecipeCover'
import { StatusBadge } from '@/components/StatusBadge'
import { getRecipeById, removeRecipe } from '@/services/recipe-service'

export default function RecipeDetailPage() {
  const [recipeId, setRecipeId] = useState('')
  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [loading, setLoading] = useState(true)
  const [keepScreenOn, setKeepScreenOn] = useState(false)
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({})
  const [activeStepOrder, setActiveStepOrder] = useState<number | null>(null)
  const [scaleRatio, setScaleRatio] = useState(1)
  const [scaleAnchorLabel, setScaleAnchorLabel] = useState<string | null>(null)
  const [scalingTarget, setScalingTarget] = useState<Ingredient | null>(null)
  const [scalingInput, setScalingInput] = useState('')

  const disableKeepScreenOn = () => {
    setKeepScreenOn(false)
    void Taro.setKeepScreenOn({ keepScreenOn: false }).catch(() => undefined)
  }

  useLoad((params) => {
    const id = typeof params.id === 'string' ? params.id : ''
    setRecipeId(id)
  })

  useDidShow(() => {
    if (!recipeId) {
      return
    }
    setLoading(true)
    void getRecipeById(recipeId)
      .then((item) => {
        setRecipe(item)
      })
      .catch((err) => {
        Taro.showToast({
          title: err instanceof Error ? err.message : '加载菜谱失败',
          icon: 'none',
        })
      })
      .finally(() => {
        setLoading(false)
      })
  })

  useDidHide(() => {
    disableKeepScreenOn()
  })

  useUnload(() => {
    disableKeepScreenOn()
  })

  const toggleKeepScreenOn = async () => {
    const next = !keepScreenOn
    try {
      await Taro.setKeepScreenOn({ keepScreenOn: next })
      setKeepScreenOn(next)
      Taro.showToast({
        title: next ? '已开启厨房常亮' : '已关闭屏幕常亮',
        icon: 'none',
      })
    } catch {
      Taro.showToast({ title: '当前环境不支持常亮切换', icon: 'none' })
    }
  }

  const toggleIngredient = (key: string) => {
    setCheckedIngredients((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const applyQuickScale = (ratio: number) => {
    setScaleRatio(ratio)
    setScaleAnchorLabel(null)
    setScalingTarget(null)
  }

  const openIngredientScaler = (item: Ingredient) => {
    const parsed = parseIngredientAmount(item.amount)
    if (!parsed.scalable || parsed.value === null) {
      Taro.showToast({ title: '该项无具体数值，可点有克重的食材换算', icon: 'none' })
      return
    }
    setScalingTarget(item)
    setScalingInput(formatScaledNumber(parsed.value * scaleRatio))
  }

  const confirmIngredientScale = () => {
    if (!scalingTarget) {
      return
    }
    const actual = Number(scalingInput)
    const nextRatio = computeScaleRatio(scalingTarget.amount, actual)
    if (nextRatio === null) {
      Taro.showToast({ title: '请输入大于 0 的数字', icon: 'none' })
      return
    }
    const parsed = parseIngredientAmount(scalingTarget.amount)
    setScaleRatio(nextRatio)
    setScaleAnchorLabel(`${scalingTarget.name} ${formatScaledNumber(actual)}${parsed.unit}`)
    setScalingTarget(null)
  }

  const copySource = async () => {
    if (!recipe?.source) {
      return
    }
    const content = recipe.source.url || recipe.source.rawText
    await Taro.setClipboardData({ data: content })
    Taro.showToast({ title: '已复制原视频来源', icon: 'success' })
  }

  const handleEdit = () => {
    if (!recipe) {
      return
    }
    void Taro.navigateTo({ url: `/pages/recipe-form/index?id=${recipe.id}` })
  }

  const handleDelete = async () => {
    if (!recipe) {
      return
    }
    const modal = await Taro.showModal({
      title: '删除菜谱',
      content: `确定从家里菜谱库删除《${recipe.title}》吗？`,
      confirmColor: '#d3542a',
    })
    if (!modal.confirm) {
      return
    }
    try {
      await removeRecipe(recipe.id)
      Taro.showToast({ title: '已删除', icon: 'success' })
      void Taro.navigateBack()
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '删除失败',
        icon: 'none',
      })
    }
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-kitchen-bg p-4">
        <View className="h-56 rounded-3xl bg-kitchen-surface opacity-60" />
        <View className="mt-4 h-40 rounded-3xl bg-kitchen-surface opacity-60" />
      </View>
    )
  }

  if (!recipe) {
    return (
      <View className="flex min-h-screen flex-col items-center justify-center bg-kitchen-bg px-6">
        <Text className="text-4xl">🍽️</Text>
        <Text className="mt-3 text-base font-semibold text-kitchen-ink">未找到这道菜谱</Text>
        <View
          className="mt-5 flex h-11 items-center rounded-full bg-kitchen-accent px-6 active:opacity-80"
          onClick={() => void Taro.navigateBack()}
        >
          <Text className="text-sm font-medium text-white">返回菜谱库</Text>
        </View>
      </View>
    )
  }

  const checkedCount = Object.values(checkedIngredients).filter(Boolean).length

  const hasBackdrop = Boolean(recipe.coverFileId)
  const cardSurfaceClass = hasBackdrop
    ? 'rounded-3xl bg-white/85 p-5 shadow-sm backdrop-blur-md'
    : 'rounded-3xl bg-kitchen-surface p-5 shadow-sm'

  return (
    <View className="relative min-h-screen bg-kitchen-bg pb-28 text-kitchen-ink">
      {/* iPhone 桌面风格：有实拍图时直接作为全屏虚化氛围壁纸 */}
      {recipe.coverFileId ? <RecipeCover coverFileId={recipe.coverFileId} /> : null}

      {/* 主体内容区（半透明毛玻璃卡片浮于虚化壁纸之上） */}
      <View className="relative z-10 flex flex-col gap-4 px-4 pt-4">
        {/* 标题与快捷厨房工具条 */}
        <View className={cardSurfaceClass}>
          <View className="flex items-start justify-between gap-2">
            <Text className="flex-1 text-2xl font-bold tracking-tight text-kitchen-ink">
              {recipe.title}
            </Text>
            <StatusBadge status={recipe.status} />
          </View>

          <View className="mt-2.5 flex flex-wrap items-center gap-2">
            {recipe.category ? (
              <View className="rounded-full bg-kitchen-bg px-2.5 py-1">
                <Text className="text-xs text-kitchen-muted">
                  {CATEGORY_LABELS[recipe.category]}
                </Text>
              </View>
            ) : null}
            {recipe.source ? <PlatformPill platform={recipe.source.platform} /> : null}
            {recipe.tags.map((tag) => (
              <View key={tag} className="rounded-full bg-kitchen-bg px-2.5 py-1">
                <Text className="text-xs text-kitchen-muted">#{tag}</Text>
              </View>
            ))}
          </View>

          <View className="mt-4 flex gap-3">
            <View
              className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl px-4 active:opacity-80 ${
                keepScreenOn
                  ? 'bg-kitchen-accent text-white shadow-sm'
                  : 'bg-kitchen-bg text-kitchen-ink'
              }`}
              onClick={() => void toggleKeepScreenOn()}
            >
              <Text className="text-sm">{keepScreenOn ? '☀️' : '💡'}</Text>
              <Text className="text-sm font-semibold">
                {keepScreenOn ? '常亮已开启' : '厨房常亮'}
              </Text>
            </View>

            {recipe.source ? (
              <View
                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-kitchen-bg px-4 active:opacity-80"
                onClick={() => void copySource()}
              >
                <Text className="text-sm">🔗</Text>
                <Text className="text-sm font-semibold text-kitchen-ink">
                  复制{SOURCE_PLATFORM_LABELS[recipe.source.platform]}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* 烤箱 / 厨具核心参数卡（一臂距离一眼看清温度与时间） */}
        {recipe.appliance || recipe.cookingParams ? (
          <View className="rounded-3xl bg-kitchen-ink/90 p-5 text-white shadow-sm backdrop-blur-md">
            <View className="flex items-center justify-between">
              <Text className="text-xs font-semibold text-orange-300">
                🔥{' '}
                {recipe.appliance
                  ? `${APPLIANCE_LABELS[recipe.appliance]}核心参数`
                  : '火候与设备参数'}
              </Text>
              {recipe.cookingParams?.preheat !== undefined ? (
                <View className="rounded-full bg-white/15 px-2.5 py-0.5">
                  <Text className="text-xs font-medium text-white">
                    {recipe.cookingParams.preheat ? '需提前预热' : '无需预热'}
                  </Text>
                </View>
              ) : null}
            </View>
            <View className="mt-3 flex flex-wrap gap-4">
              {recipe.cookingParams?.temperature ? (
                <View>
                  <Text className="block text-xs text-stone-300">温度</Text>
                  <Text className="mt-0.5 block text-xl font-bold text-white">
                    {recipe.cookingParams.temperature}
                  </Text>
                </View>
              ) : null}
              {recipe.cookingParams?.duration ? (
                <View>
                  <Text className="block text-xs text-stone-300">时长</Text>
                  <Text className="mt-0.5 block text-xl font-bold text-white">
                    {recipe.cookingParams.duration}
                  </Text>
                </View>
              ) : null}
            </View>
            {recipe.cookingParams?.rackOrMode ? (
              <Text className="mt-2.5 block text-sm text-stone-200">
                层位 / 模式：{recipe.cookingParams.rackOrMode}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* 自家备注（暖色手账便签风格） */}
        {recipe.familyNote ? (
          <View className="rounded-3xl border-l-4 border-kitchen-accent bg-kitchen-accent-soft/90 p-4 shadow-xs backdrop-blur-md">
            <Text className="block text-xs font-bold text-kitchen-accent">自家口味备注</Text>
            <Text className="mt-1.5 block text-base leading-relaxed text-kitchen-ink">
              {recipe.familyNote}
            </Text>
          </View>
        ) : null}

        {/* 食材备料清单（支持等比例换算 + 本地勾选） */}
        <View className={cardSurfaceClass}>
          <View className="flex items-center justify-between">
            <Text className="text-lg font-bold text-kitchen-ink">食材清单</Text>
            {recipe.ingredients.length > 0 ? (
              <Text className="text-xs font-medium text-kitchen-accent">
                已备 {checkedCount} / {recipe.ingredients.length}
              </Text>
            ) : null}
          </View>

          {recipe.ingredients.length > 0 ? (
            <View className="mt-3">
              <View className="flex flex-wrap items-center gap-2">
                <Text className="text-xs text-kitchen-muted">分量换算</Text>
                {[0.5, 1, 1.5, 2].map((ratio) => {
                  const active = Math.abs(scaleRatio - ratio) < 1e-4 && !scaleAnchorLabel
                  return (
                    <View
                      key={ratio}
                      className={`flex h-7 items-center rounded-full px-3 active:opacity-80 ${
                        active ? 'bg-kitchen-ink text-white' : 'bg-kitchen-bg text-kitchen-muted'
                      }`}
                      onClick={() => applyQuickScale(ratio)}
                    >
                      <Text className="text-xs font-semibold">{ratio}×</Text>
                    </View>
                  )
                })}
                {Math.abs(scaleRatio - 1) > 1e-4 ? (
                  <View
                    className="flex h-7 items-center rounded-full bg-kitchen-accent-soft px-3 active:opacity-80"
                    onClick={() => applyQuickScale(1)}
                  >
                    <Text className="text-xs font-semibold text-kitchen-accent">恢复原配方</Text>
                  </View>
                ) : null}
              </View>

              <Text className="mt-2 block text-xs text-kitchen-muted">
                {Math.abs(scaleRatio - 1) > 1e-4
                  ? `当前按 ${formatScaledNumber(scaleRatio)}× 换算${scaleAnchorLabel ? `（基准：${scaleAnchorLabel}）` : ''} · 点击右侧用量可随时改实际克重`
                  : '点击任意食材右侧用量（如 500g），按手头实际克重自动等比例换算'}
              </Text>

              {scalingTarget ? (
                <View className="mt-3 rounded-2xl bg-kitchen-accent-soft p-3.5">
                  <Text className="block text-xs font-bold text-kitchen-accent">
                    按「{scalingTarget.name}」手头实际用量换算（原配方 {scalingTarget.amount}）
                  </Text>
                  <View className="mt-2.5 flex items-center gap-2">
                    <View className="flex h-10 flex-1 items-center rounded-xl bg-white px-3">
                      <Input
                        type="digit"
                        className="w-full text-sm font-semibold text-kitchen-ink"
                        placeholder="输入实际数量"
                        value={scalingInput}
                        onInput={(e) => setScalingInput(e.detail.value)}
                        onConfirm={confirmIngredientScale}
                      />
                    </View>
                    <View
                      className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-kitchen-accent px-4 active:opacity-85"
                      onClick={confirmIngredientScale}
                    >
                      <Text className="text-xs font-semibold text-white">换算全部</Text>
                    </View>
                    <View
                      className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-white px-3 active:opacity-75"
                      onClick={() => setScalingTarget(null)}
                    >
                      <Text className="text-xs text-kitchen-muted">取消</Text>
                    </View>
                  </View>
                </View>
              ) : null}
            </View>
          ) : null}

          {recipe.ingredients.length === 0 ? (
            <Text className="mt-3 block text-sm text-kitchen-muted">
              暂未记录食材，做完后可点击底部编辑补全。
            </Text>
          ) : (
            <View className="mt-3 flex flex-col gap-4">
              {INGREDIENT_GROUP_OPTIONS.map((groupOpt) => {
                const items = recipe.ingredients.filter((item) => item.group === groupOpt.value)
                if (items.length === 0) {
                  return null
                }
                return (
                  <View key={groupOpt.value} className="flex flex-col">
                    <View className="mb-1 inline-flex">
                      <View className="rounded-lg bg-kitchen-bg px-2.5 py-0.5">
                        <Text className="text-xs font-semibold text-kitchen-muted">
                          {INGREDIENT_GROUP_LABELS[groupOpt.value]}
                        </Text>
                      </View>
                    </View>
                    {items.map((item, idx) => {
                      const key = `${groupOpt.value}-${idx}-${item.name}`
                      const checked = Boolean(checkedIngredients[key])
                      const scalable = parseIngredientAmount(item.amount).scalable
                      const displayAmount = scaleIngredientAmount(item.amount, scaleRatio)
                      const isScaled = Math.abs(scaleRatio - 1) > 1e-4 && scalable
                      return (
                        <View
                          key={key}
                          className="flex min-h-11 items-center justify-between border-b border-kitchen-border/70 py-2.5"
                        >
                          <View
                            className="flex flex-1 items-center gap-3 active:opacity-70"
                            onClick={() => toggleIngredient(key)}
                          >
                            <View
                              className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                                checked
                                  ? 'border-kitchen-accent bg-kitchen-accent'
                                  : 'border-stone-300 bg-white'
                              }`}
                            >
                              {checked ? <Text className="text-xs text-white">✓</Text> : null}
                            </View>
                            <Text
                              className={`text-base ${
                                checked
                                  ? 'text-kitchen-muted line-through'
                                  : 'font-medium text-kitchen-ink'
                              }`}
                            >
                              {item.name}
                            </Text>
                          </View>

                          <View
                            className={`ml-2 flex items-center gap-1.5 rounded-xl px-2.5 py-1 active:opacity-75 ${
                              scalable ? 'bg-kitchen-bg' : ''
                            }`}
                            onClick={(e) => {
                              e.stopPropagation()
                              openIngredientScaler(item)
                            }}
                          >
                            <Text
                              className={`text-sm ${
                                checked
                                  ? 'text-kitchen-muted line-through'
                                  : isScaled
                                    ? 'font-bold text-kitchen-accent'
                                    : 'font-medium text-kitchen-ink'
                              }`}
                            >
                              {displayAmount}
                            </Text>
                            {isScaled ? (
                              <Text className="text-xs text-kitchen-muted">原{item.amount}</Text>
                            ) : null}
                          </View>
                        </View>
                      )
                    })}
                  </View>
                )
              })}
            </View>
          )}
        </View>

        {/* 做法步骤（大字号一臂可读） */}
        <View className={cardSurfaceClass}>
          <View className="flex items-center justify-between">
            <Text className="text-lg font-bold text-kitchen-ink">做法步骤</Text>
            <Text className="text-xs text-kitchen-muted">
              {activeStepOrder
                ? `当前第 ${activeStepOrder} / ${recipe.steps.length} 步`
                : '点击某一步高亮专注'}
            </Text>
          </View>

          {recipe.steps.length === 0 ? (
            <Text className="mt-3 block text-sm text-kitchen-muted">
              暂未填写文字步骤，可先复制原视频链接查看。
            </Text>
          ) : (
            <View className="mt-3.5 flex flex-col gap-3">
              {recipe.steps.map((step) => {
                const isActive = activeStepOrder === step.order
                return (
                  <View
                    key={step.order}
                    className={`rounded-2xl p-4 active:opacity-85 ${
                      isActive
                        ? 'border-2 border-kitchen-accent bg-kitchen-accent-soft'
                        : 'bg-kitchen-bg'
                    }`}
                    onClick={() => setActiveStepOrder(isActive ? null : step.order)}
                  >
                    <View className="flex items-start gap-3">
                      <View
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                          isActive
                            ? 'bg-kitchen-accent text-white'
                            : 'bg-kitchen-surface text-kitchen-ink shadow-xs'
                        }`}
                      >
                        <Text className="text-sm font-bold">{step.order}</Text>
                      </View>
                      <Text className="flex-1 text-lg leading-relaxed text-kitchen-ink">
                        {step.description}
                      </Text>
                    </View>
                  </View>
                )
              })}
            </View>
          )}
        </View>

        {/* 原视频口令溯源 */}
        {recipe.source ? (
          <View className={cardSurfaceClass}>
            <View className="flex items-center justify-between">
              <Text className="text-xs font-bold text-kitchen-muted">原视频溯源</Text>
              <PlatformPill platform={recipe.source.platform} />
            </View>
            <Text
              userSelect
              className="mt-2.5 block break-all text-sm leading-relaxed text-kitchen-muted"
            >
              {recipe.source.rawText}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 底部操作栏（标准 48pt = h-12） */}
      <View className="fixed right-0 bottom-0 left-0 z-20 border-t border-kitchen-border/80 bg-kitchen-surface/90 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur-md">
        <View className="flex gap-3">
          <View
            className="flex h-12 items-center justify-center rounded-2xl bg-kitchen-bg px-5 active:opacity-75"
            onClick={() => void handleDelete()}
          >
            <Text className="text-sm font-medium text-rose-700">删除</Text>
          </View>
          <View
            className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-kitchen-accent px-5 shadow-sm active:opacity-85"
            onClick={handleEdit}
          >
            <Text className="text-base font-semibold text-white">编辑菜谱</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
