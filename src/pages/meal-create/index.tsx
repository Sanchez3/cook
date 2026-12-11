import { useState } from 'react'
import Taro, { useDidShow } from '@tarojs/taro'
import { Input, Text, View } from '@tarojs/components'
import {
  APPLIANCE_LABELS,
  RECIPE_STATUS_LABELS,
  selectDefaultMenuRecipeIds,
  type Recipe,
} from '@/domain'
import { createMealSession } from '@/services/meal-service'
import { listRecipes } from '@/services/recipe-service'

export default function MealCreatePage() {
  const [title, setTitle] = useState('周末聚餐点菜单')
  const [recommendedLimit, setRecommendedLimit] = useState('5')
  const [chefNote, setChefNote] = useState('')
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  useDidShow(() => {
    void listRecipes().then((items) => {
      setRecipes(items)
      setSelectedIds((prev) => {
        if (prev.length > 0) {
          return prev
        }
        const defaults = selectDefaultMenuRecipeIds(items)
        return defaults.length > 0 ? defaults : items.map((item) => item.id)
      })
    })
  })

  const toggleRecipe = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const selectAll = () => {
    setSelectedIds(recipes.map((item) => item.id))
  }

  const selectDefaults = () => {
    setSelectedIds(selectDefaultMenuRecipeIds(recipes))
  }

  const handleCreate = async () => {
    if (submitting) {
      return
    }
    const chosen = recipes.filter((item) => selectedIds.includes(item.id))
    if (chosen.length === 0) {
      Taro.showToast({ title: '请至少勾选一道开放给朋友点的菜', icon: 'none' })
      return
    }

    const parsedLimit = Number(recommendedLimit)
    setSubmitting(true)
    try {
      const session = await createMealSession({
        title,
        recommendedLimit: Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : undefined,
        recipes: chosen,
        chefNote,
      })
      Taro.showToast({ title: '饭局已创建，可转发给朋友', icon: 'success' })
      void Taro.redirectTo({ url: `/pages/meal-order/index?id=${session.id}` })
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '创建失败',
        icon: 'none',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <View className="min-h-screen bg-kitchen-bg px-4 pt-4 pb-28 text-kitchen-ink">
      <View className="flex flex-col gap-4">
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-xs">
          <Text className="block text-xs font-bold text-kitchen-muted">饭局名称</Text>
          <View className="mt-2 flex h-11 items-center rounded-2xl bg-kitchen-bg px-3.5">
            <Input
              className="w-full text-sm font-semibold text-kitchen-ink"
              placeholder="例如：周六晚聚餐、生日大餐"
              value={title}
              onInput={(e) => setTitle(e.detail.value)}
            />
          </View>

          <View className="mt-4 flex gap-3">
            <View className="w-32 shrink-0">
              <Text className="block text-xs font-bold text-kitchen-muted">建议点菜上限</Text>
              <View className="mt-2 flex h-11 items-center rounded-2xl bg-kitchen-bg px-3.5">
                <Input
                  type="number"
                  className="w-full text-sm font-semibold text-kitchen-ink"
                  placeholder="不限"
                  value={recommendedLimit}
                  onInput={(e) => setRecommendedLimit(e.detail.value)}
                />
              </View>
            </View>
            <View className="flex-1">
              <Text className="block text-xs font-bold text-kitchen-muted">给朋友的话（可选）</Text>
              <View className="mt-2 flex h-11 items-center rounded-2xl bg-kitchen-bg px-3.5">
                <Input
                  className="w-full text-sm text-kitchen-ink"
                  placeholder="如：只有一个烤箱哦"
                  value={chefNote}
                  onInput={(e) => setChefNote(e.detail.value)}
                />
              </View>
            </View>
          </View>
        </View>

        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-xs">
          <View className="flex items-center justify-between">
            <Text className="text-sm font-bold text-kitchen-ink">
              选择本场开放菜品（已选 {selectedIds.length} / {recipes.length}）
            </Text>
            <View className="flex gap-2">
              <Text className="text-xs font-medium text-kitchen-accent" onClick={selectDefaults}>
                仅常做/拿手
              </Text>
              <Text className="text-xs text-kitchen-muted" onClick={selectAll}>
                全选
              </Text>
            </View>
          </View>

          <View className="mt-3 flex flex-col">
            {recipes.map((recipe) => {
              const checked = selectedIds.includes(recipe.id)
              return (
                <View
                  key={recipe.id}
                  className="flex min-h-12 items-center justify-between border-b border-kitchen-border/70 py-2.5 active:opacity-75"
                  onClick={() => toggleRecipe(recipe.id)}
                >
                  <View className="flex min-w-0 flex-1 items-center gap-3">
                    <View
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        checked
                          ? 'border-kitchen-accent bg-kitchen-accent'
                          : 'border-stone-300 bg-white'
                      }`}
                    >
                      {checked ? <Text className="text-xs text-white">✓</Text> : null}
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text className="block truncate text-sm font-semibold text-kitchen-ink">
                        {recipe.title}
                      </Text>
                      <Text className="mt-0.5 block text-xs text-kitchen-muted">
                        {RECIPE_STATUS_LABELS[recipe.status]}
                        {recipe.appliance ? ` · ${APPLIANCE_LABELS[recipe.appliance]}` : ''}
                      </Text>
                    </View>
                  </View>
                </View>
              )
            })}
          </View>
        </View>
      </View>

      <View className="fixed right-0 bottom-0 left-0 border-t border-kitchen-border/80 bg-kitchen-surface/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
        <View
          className="flex h-12 items-center justify-center rounded-2xl bg-kitchen-accent shadow-sm active:opacity-85"
          onClick={() => void handleCreate()}
        >
          <Text className="text-base font-semibold text-white">
            {submitting ? '生成中...' : `生成点菜单（${selectedIds.length} 道菜）`}
          </Text>
        </View>
      </View>
    </View>
  )
}
