import { useState } from 'react'
import Taro, { useDidHide, useDidShow, useLoad, useUnload } from '@tarojs/taro'
import { Image, Text, View } from '@tarojs/components'
import {
  CATEGORY_LABELS,
  INGREDIENT_GROUP_LABELS,
  INGREDIENT_GROUP_OPTIONS,
  SOURCE_PLATFORM_LABELS,
  type Recipe,
} from '@/domain'
import { StatusBadge } from '@/components/StatusBadge'
import { getRecipeById, removeRecipe } from '@/services/recipe-service'

export default function RecipeDetailPage() {
  const [recipeId, setRecipeId] = useState('')
  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [loading, setLoading] = useState(true)
  const [keepScreenOn, setKeepScreenOn] = useState(false)
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({})
  const [activeStepOrder, setActiveStepOrder] = useState<number | null>(null)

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
      confirmColor: '#c85a2b',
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
        <View className="h-44 rounded-2xl bg-kitchen-surface opacity-60" />
        <View className="mt-4 h-36 rounded-2xl bg-kitchen-surface opacity-60" />
      </View>
    )
  }

  if (!recipe) {
    return (
      <View className="flex min-h-screen flex-col items-center justify-center bg-kitchen-bg px-6">
        <Text className="text-base font-medium text-kitchen-ink">未找到这道菜谱</Text>
        <View
          className="mt-4 flex min-h-[44px] items-center rounded-xl bg-kitchen-accent px-5 active:opacity-80"
          onClick={() => void Taro.navigateBack()}
        >
          <Text className="text-sm text-white">返回菜谱库</Text>
        </View>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-kitchen-bg pb-28 text-kitchen-ink">
      {recipe.coverFileId ? (
        <Image src={recipe.coverFileId} mode="aspectFill" lazyLoad className="h-56 w-full" />
      ) : null}

      <View className="flex flex-col gap-4 p-4">
        {/* 标题与厨房常亮开关 */}
        <View className="rounded-2xl border border-kitchen-border bg-kitchen-surface p-4">
          <View className="flex items-start justify-between gap-2">
            <Text className="flex-1 text-2xl font-bold text-kitchen-ink">{recipe.title}</Text>
            <StatusBadge status={recipe.status} />
          </View>

          <View className="mt-2 flex flex-wrap items-center gap-2">
            {recipe.category ? (
              <Text className="text-xs text-kitchen-muted">{CATEGORY_LABELS[recipe.category]}</Text>
            ) : null}
            {recipe.tags.map((tag) => (
              <View key={tag} className="rounded-lg bg-stone-100 px-2 py-0.5">
                <Text className="text-xs text-kitchen-muted">#{tag}</Text>
              </View>
            ))}
          </View>

          <View className="mt-4 flex flex-wrap gap-2">
            <View
              className={`flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-4 active:opacity-80 ${
                keepScreenOn
                  ? 'bg-kitchen-accent text-white'
                  : 'border border-kitchen-border bg-kitchen-bg text-kitchen-ink'
              }`}
              onClick={() => void toggleKeepScreenOn()}
            >
              <Text className="text-sm font-medium">
                {keepScreenOn ? '厨房常亮已开启' : '开启厨房常亮'}
              </Text>
            </View>

            {recipe.source ? (
              <View
                className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-kitchen-border bg-kitchen-bg px-4 active:opacity-80"
                onClick={() => void copySource()}
              >
                <Text className="text-sm font-medium text-kitchen-ink">
                  复制{SOURCE_PLATFORM_LABELS[recipe.source.platform]}链接
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* 自家备注 */}
        {recipe.familyNote ? (
          <View className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <Text className="block text-xs font-semibold text-amber-900">自家备注</Text>
            <Text className="mt-1.5 block text-base leading-relaxed text-kitchen-ink">
              {recipe.familyNote}
            </Text>
          </View>
        ) : null}

        {/* 食材备料清单（本地勾选） */}
        <View className="rounded-2xl border border-kitchen-border bg-kitchen-surface p-4">
          <View className="flex items-center justify-between">
            <Text className="text-lg font-bold text-kitchen-ink">食材清单</Text>
            <Text className="text-xs text-kitchen-muted">点击可勾选备料</Text>
          </View>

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
                  <View key={groupOpt.value} className="flex flex-col gap-1">
                    <Text className="text-xs font-semibold text-kitchen-muted">
                      {INGREDIENT_GROUP_LABELS[groupOpt.value]}
                    </Text>
                    {items.map((item, idx) => {
                      const key = `${groupOpt.value}-${idx}-${item.name}`
                      const checked = Boolean(checkedIngredients[key])
                      return (
                        <View
                          key={key}
                          className="flex min-h-[44px] items-center justify-between border-b border-kitchen-border py-2 active:opacity-75"
                          onClick={() => toggleIngredient(key)}
                        >
                          <View className="flex items-center gap-2.5">
                            <View
                              className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                                checked
                                  ? 'border-kitchen-accent bg-kitchen-accent'
                                  : 'border-stone-300 bg-white'
                              }`}
                            >
                              {checked ? <Text className="text-xs text-white">✓</Text> : null}
                            </View>
                            <Text
                              className={`text-base ${
                                checked ? 'text-kitchen-muted line-through' : 'text-kitchen-ink'
                              }`}
                            >
                              {item.name}
                            </Text>
                          </View>
                          <Text
                            className={`text-sm ${
                              checked ? 'text-kitchen-muted line-through' : 'text-kitchen-muted'
                            }`}
                          >
                            {item.amount}
                          </Text>
                        </View>
                      )
                    })}
                  </View>
                )
              })}
            </View>
          )}
        </View>

        {/* 做法步骤（大字号一臂可读 + 点击高亮当前步） */}
        <View className="rounded-2xl border border-kitchen-border bg-kitchen-surface p-4">
          <View className="flex items-center justify-between">
            <Text className="text-lg font-bold text-kitchen-ink">做法步骤</Text>
            <Text className="text-xs text-kitchen-muted">点击高亮当前步</Text>
          </View>

          {recipe.steps.length === 0 ? (
            <Text className="mt-3 block text-sm text-kitchen-muted">
              暂未填写文字步骤，可先复制原视频链接查看。
            </Text>
          ) : (
            <View className="mt-3 flex flex-col gap-3">
              {recipe.steps.map((step) => {
                const isActive = activeStepOrder === step.order
                return (
                  <View
                    key={step.order}
                    className={`rounded-xl border p-3.5 active:opacity-85 ${
                      isActive
                        ? 'border-kitchen-accent bg-orange-50'
                        : 'border-kitchen-border bg-kitchen-bg'
                    }`}
                    onClick={() => setActiveStepOrder(isActive ? null : step.order)}
                  >
                    <View className="flex items-start gap-3">
                      <View
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                          isActive
                            ? 'bg-kitchen-accent text-white'
                            : 'bg-stone-200 text-kitchen-ink'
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

        {/* 原视频口令详情 */}
        {recipe.source ? (
          <View className="rounded-2xl border border-kitchen-border bg-kitchen-surface p-4">
            <Text className="block text-xs font-semibold text-kitchen-muted">
              原视频来源 · {SOURCE_PLATFORM_LABELS[recipe.source.platform]}
            </Text>
            <Text userSelect className="mt-1.5 block break-all text-sm text-kitchen-muted">
              {recipe.source.rawText}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 底部操作栏 */}
      <View className="fixed right-0 bottom-0 left-0 border-t border-kitchen-border bg-kitchen-surface px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
        <View className="flex gap-3">
          <View
            className="flex min-h-[44px] items-center justify-center rounded-xl border border-kitchen-border px-5 active:opacity-75"
            onClick={() => void handleDelete()}
          >
            <Text className="text-sm font-medium text-rose-700">删除</Text>
          </View>
          <View
            className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-kitchen-accent px-5 active:opacity-80"
            onClick={handleEdit}
          >
            <Text className="text-sm font-semibold text-white">编辑菜谱</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
