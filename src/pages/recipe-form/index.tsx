import { useMemo, useState } from 'react'
import Taro, { useLoad } from '@tarojs/taro'
import { Image, Input, Text, Textarea, View } from '@tarojs/components'
import {
  APPLIANCE_OPTIONS,
  CATEGORY_OPTIONS,
  INGREDIENT_GROUP_OPTIONS,
  parseSourceText,
  RECIPE_STATUS_OPTIONS,
  SOURCE_PLATFORM_LABELS,
  validateRecipeInput,
  type Appliance,
  type Category,
  type Ingredient,
  type IngredientGroup,
  type RecipeStatus,
  type Step,
} from '@/domain'
import { getCurrentHousehold } from '@/services/household-service'
import {
  createRecipe,
  getRecipeById,
  updateRecipe,
  uploadRecipeImage,
} from '@/services/recipe-service'

export default function RecipeFormPage() {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [coverFileId, setCoverFileId] = useState<string | undefined>(undefined)
  const [category, setCategory] = useState<Category | undefined>(undefined)
  const [appliance, setAppliance] = useState<Appliance | undefined>(undefined)
  const [temperature, setTemperature] = useState('')
  const [duration, setDuration] = useState('')
  const [rackOrMode, setRackOrMode] = useState('')
  const [preheat, setPreheat] = useState<boolean | undefined>(undefined)
  const [status, setStatus] = useState<RecipeStatus>('to_try')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [sourceRawText, setSourceRawText] = useState('')
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { name: '', amount: '', group: 'main' },
  ])
  const [steps, setSteps] = useState<Step[]>([{ order: 1, description: '' }])
  const [familyNote, setFamilyNote] = useState('')
  const [saving, setSaving] = useState(false)

  useLoad((params) => {
    const id = typeof params.id === 'string' ? params.id : ''
    if (!id) {
      return
    }
    setEditingId(id)
    void Taro.setNavigationBarTitle({ title: '编辑菜谱' })
    void getRecipeById(id).then((recipe) => {
      if (!recipe) {
        return
      }
      setTitle(recipe.title)
      setCoverFileId(recipe.coverFileId)
      setCategory(recipe.category)
      setAppliance(recipe.appliance)
      setTemperature(recipe.cookingParams?.temperature ?? '')
      setDuration(recipe.cookingParams?.duration ?? '')
      setRackOrMode(recipe.cookingParams?.rackOrMode ?? '')
      setPreheat(recipe.cookingParams?.preheat)
      setStatus(recipe.status)
      setTags(recipe.tags)
      setSourceRawText(recipe.source?.rawText ?? '')
      setIngredients(
        recipe.ingredients.length > 0
          ? recipe.ingredients
          : [{ name: '', amount: '', group: 'main' }],
      )
      setSteps(recipe.steps.length > 0 ? recipe.steps : [{ order: 1, description: '' }])
      setFamilyNote(recipe.familyNote ?? '')
    })
  })

  const parsedSource = useMemo(() => parseSourceText(sourceRawText), [sourceRawText])

  const handlePasteSource = async () => {
    try {
      const res = await Taro.getClipboardData()
      if (res.data) {
        setSourceRawText(res.data)
        Taro.showToast({ title: '已粘贴并识别来源', icon: 'none' })
      }
    } catch {
      Taro.showToast({ title: '读取剪贴板失败', icon: 'none' })
    }
  }

  const handleChooseCover = async () => {
    try {
      const res = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
      })
      const localPath = res.tempFilePaths[0]
      if (!localPath) {
        return
      }
      const ctx = await getCurrentHousehold()
      const householdId = ctx.household?.id ?? 'default'
      const fileId = await uploadRecipeImage(localPath, householdId, editingId ?? 'draft')
      setCoverFileId(fileId)
    } catch {
      // User cancelled image picker
    }
  }

  const addTag = () => {
    const clean = tagInput.trim()
    if (!clean) {
      return
    }
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean])
    }
    setTagInput('')
  }

  const removeTag = (target: string) => {
    setTags((prev) => prev.filter((item) => item !== target))
  }

  const updateIngredient = (index: number, patch: Partial<Ingredient>) => {
    setIngredients((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    )
  }

  const addIngredientRow = (group: IngredientGroup = 'main') => {
    setIngredients((prev) => [...prev, { name: '', amount: '', group }])
  }

  const removeIngredientRow = (index: number) => {
    setIngredients((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)))
  }

  const updateStep = (index: number, description: string) => {
    setSteps((prev) => prev.map((item, idx) => (idx === index ? { ...item, description } : item)))
  }

  const addStepRow = () => {
    setSteps((prev) => [...prev, { order: prev.length + 1, description: '' }])
  }

  const removeStepRow = (index: number) => {
    setSteps((prev) =>
      prev.length <= 1
        ? prev
        : prev.filter((_, idx) => idx !== index).map((item, idx) => ({ ...item, order: idx + 1 })),
    )
  }

  const handleSave = async () => {
    if (saving) {
      return
    }

    const validation = validateRecipeInput({
      title,
      coverFileId,
      category,
      appliance,
      cookingParams: {
        temperature,
        duration,
        rackOrMode,
        preheat,
      },
      tags,
      status,
      ingredients,
      steps,
      sourceRawText,
      familyNote,
    })

    if (!validation.ok) {
      Taro.showToast({ title: validation.error, icon: 'none' })
      return
    }

    setSaving(true)
    try {
      if (editingId) {
        await updateRecipe(editingId, validation.value)
        Taro.showToast({ title: '已更新菜谱', icon: 'success' })
      } else {
        await createRecipe(validation.value)
        Taro.showToast({ title: '已记入菜谱库', icon: 'success' })
      }
      void Taro.navigateBack()
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '保存失败',
        icon: 'none',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <View className="min-h-screen bg-kitchen-bg px-4 pt-4 pb-28 text-kitchen-ink">
      <View className="flex flex-col gap-4">
        {/* 菜名（唯一必填） */}
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <Text className="block text-xs font-bold text-kitchen-accent">菜名（唯一必填）</Text>
          <Input
            className="mt-2 h-12 border-b border-kitchen-border text-xl font-bold text-kitchen-ink"
            placeholder="例如：王刚版红烧肉、电饭煲焖鸡"
            placeholderClass="text-kitchen-muted font-normal"
            value={title}
            onInput={(e) => setTitle(e.detail.value)}
          />
        </View>

        {/* 原视频来源（整段口令粘贴） */}
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <View className="flex items-center justify-between">
            <Text className="text-xs font-bold text-kitchen-muted">原视频来源（可选）</Text>
            <View
              className="flex h-8 items-center rounded-full bg-kitchen-accent-soft px-3 active:opacity-75"
              onClick={() => void handlePasteSource()}
            >
              <Text className="text-xs font-semibold text-kitchen-accent">一键粘贴剪贴板</Text>
            </View>
          </View>
          <View className="mt-3 rounded-2xl bg-kitchen-bg px-3.5 py-3">
            <Textarea
              className="min-h-16 w-full text-sm leading-relaxed text-kitchen-ink"
              autoHeight
              placeholder="直接粘贴抖音、B站、小红书或下厨房分享口令，自动识别平台"
              value={sourceRawText}
              onInput={(e) => setSourceRawText(e.detail.value)}
            />
          </View>
          {parsedSource ? (
            <Text className="mt-2 block text-xs font-medium text-emerald-700">
              ✓ 已识别平台：{SOURCE_PLATFORM_LABELS[parsedSource.platform]}
              {parsedSource.url ? '（已提取链接）' : ''}
            </Text>
          ) : null}
        </View>

        {/* 成品封面图 */}
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <Text className="block text-xs font-bold text-kitchen-muted">成品封面图（可选）</Text>
          {coverFileId ? (
            <View className="mt-3 flex flex-col gap-3">
              <Image src={coverFileId} mode="aspectFill" className="h-44 w-full rounded-2xl" />
              <View className="flex gap-3">
                <View
                  className="flex h-10 flex-1 items-center justify-center rounded-xl bg-kitchen-bg active:opacity-75"
                  onClick={() => void handleChooseCover()}
                >
                  <Text className="text-xs font-medium text-kitchen-ink">更换图片</Text>
                </View>
                <View
                  className="flex h-10 items-center justify-center rounded-xl bg-kitchen-bg px-5 active:opacity-75"
                  onClick={() => setCoverFileId(undefined)}
                >
                  <Text className="text-xs font-medium text-rose-700">移除</Text>
                </View>
              </View>
            </View>
          ) : (
            <View
              className="mt-3 flex h-24 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-stone-300 bg-kitchen-bg active:opacity-75"
              onClick={() => void handleChooseCover()}
            >
              <Text className="text-xl">📷</Text>
              <Text className="text-xs text-kitchen-muted">拍照或从相册选择成品图</Text>
            </View>
          )}
        </View>

        {/* 状态、分类与标签 */}
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <Text className="block text-xs font-bold text-kitchen-muted">菜谱状态</Text>
          <View className="mt-2.5 flex gap-2">
            {RECIPE_STATUS_OPTIONS.map((item) => {
              const active = status === item.value
              return (
                <View
                  key={item.value}
                  className={`flex h-10 flex-1 items-center justify-center rounded-2xl active:opacity-80 ${
                    active ? 'bg-kitchen-accent text-white' : 'bg-kitchen-bg text-kitchen-muted'
                  }`}
                  onClick={() => setStatus(item.value)}
                >
                  <Text className="text-xs font-semibold">{item.label}</Text>
                </View>
              )
            })}
          </View>

          <Text className="mt-5 block text-xs font-bold text-kitchen-muted">分类（可选）</Text>
          <View className="mt-2.5 flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((item) => {
              const active = category === item.value
              return (
                <View
                  key={item.value}
                  className={`flex h-9 items-center rounded-full px-3.5 active:opacity-80 ${
                    active ? 'bg-kitchen-ink text-white' : 'bg-kitchen-bg text-kitchen-muted'
                  }`}
                  onClick={() => setCategory(active ? undefined : item.value)}
                >
                  <Text className="text-xs font-medium">{item.label}</Text>
                </View>
              )
            })}
          </View>

          <Text className="mt-5 block text-xs font-bold text-kitchen-muted">主厨具（可选）</Text>
          <View className="mt-2.5 flex flex-wrap gap-2">
            {APPLIANCE_OPTIONS.map((item) => {
              const active = appliance === item.value
              return (
                <View
                  key={item.value}
                  className={`flex h-9 items-center rounded-full px-3.5 active:opacity-80 ${
                    active ? 'bg-kitchen-accent text-white' : 'bg-kitchen-bg text-kitchen-muted'
                  }`}
                  onClick={() => setAppliance(active ? undefined : item.value)}
                >
                  <Text className="text-xs font-medium">{item.label}</Text>
                </View>
              )
            })}
          </View>

          {appliance === 'oven' || appliance === 'air_fryer' || appliance === 'pressure_cooker' ? (
            <View className="mt-4 rounded-2xl bg-kitchen-bg p-3.5">
              <Text className="block text-xs font-bold text-kitchen-ink">
                🔥 烤箱 / 设备参数（可选）
              </Text>
              <View className="mt-2.5 flex gap-2">
                <View className="flex h-10 flex-1 items-center rounded-xl bg-white px-3">
                  <Input
                    className="w-full text-sm text-kitchen-ink"
                    placeholder="温度（如 上下火 200°C）"
                    value={temperature}
                    onInput={(e) => setTemperature(e.detail.value)}
                  />
                </View>
                <View className="flex h-10 w-28 shrink-0 items-center rounded-xl bg-white px-3">
                  <Input
                    className="w-full text-sm text-kitchen-ink"
                    placeholder="时长（25分钟）"
                    value={duration}
                    onInput={(e) => setDuration(e.detail.value)}
                  />
                </View>
              </View>
              <View className="mt-2 flex h-10 items-center rounded-xl bg-white px-3">
                <Input
                  className="w-full text-sm text-kitchen-ink"
                  placeholder="层位/模式（如 中层 · 15分钟翻面）"
                  value={rackOrMode}
                  onInput={(e) => setRackOrMode(e.detail.value)}
                />
              </View>
              <View className="mt-2.5 flex gap-2">
                <View
                  className={`flex h-8 items-center rounded-full px-3 ${
                    preheat === true ? 'bg-kitchen-ink text-white' : 'bg-white text-kitchen-muted'
                  }`}
                  onClick={() => setPreheat(preheat === true ? undefined : true)}
                >
                  <Text className="text-xs font-medium">需提前预热</Text>
                </View>
                <View
                  className={`flex h-8 items-center rounded-full px-3 ${
                    preheat === false ? 'bg-kitchen-ink text-white' : 'bg-white text-kitchen-muted'
                  }`}
                  onClick={() => setPreheat(preheat === false ? undefined : false)}
                >
                  <Text className="text-xs font-medium">无需预热</Text>
                </View>
              </View>
            </View>
          ) : null}

          <Text className="mt-5 block text-xs font-bold text-kitchen-muted">标签（可选）</Text>
          <View className="mt-2.5 flex items-center gap-2">
            <View className="flex h-11 flex-1 items-center rounded-2xl bg-kitchen-bg px-3.5">
              <Input
                className="w-full text-sm text-kitchen-ink"
                placeholder="输入标签如：下饭、15分钟"
                value={tagInput}
                onInput={(e) => setTagInput(e.detail.value)}
                onConfirm={addTag}
              />
            </View>
            <View
              className="flex h-11 shrink-0 items-center justify-center rounded-2xl bg-kitchen-ink px-5 active:opacity-80"
              onClick={addTag}
            >
              <Text className="text-xs font-semibold text-white">添加</Text>
            </View>
          </View>
          {tags.length > 0 ? (
            <View className="mt-3 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <View
                  key={tag}
                  className="flex h-8 items-center gap-1.5 rounded-full bg-kitchen-bg px-3 active:opacity-75"
                  onClick={() => removeTag(tag)}
                >
                  <Text className="text-xs font-medium text-kitchen-ink">#{tag}</Text>
                  <Text className="text-xs text-kitchen-muted">✕</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* 结构化食材 */}
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <View className="flex items-center justify-between">
            <Text className="text-xs font-bold text-kitchen-muted">食材清单（可选）</Text>
            <View
              className="flex h-8 items-center rounded-full bg-kitchen-accent-soft px-3 active:opacity-75"
              onClick={() => addIngredientRow('main')}
            >
              <Text className="text-xs font-semibold text-kitchen-accent">+ 加一项食材</Text>
            </View>
          </View>
          <View className="mt-3 flex flex-col gap-3">
            {ingredients.map((item, idx) => (
              <View key={idx} className="rounded-2xl bg-kitchen-bg p-3.5">
                <View className="flex items-center justify-between gap-2">
                  <View className="flex gap-1.5">
                    {INGREDIENT_GROUP_OPTIONS.map((groupOpt) => {
                      const active = item.group === groupOpt.value
                      return (
                        <View
                          key={groupOpt.value}
                          className={`flex h-7 items-center rounded-full px-3 ${
                            active ? 'bg-kitchen-ink text-white' : 'bg-white text-kitchen-muted'
                          }`}
                          onClick={() => updateIngredient(idx, { group: groupOpt.value })}
                        >
                          <Text className="text-xs font-medium">{groupOpt.label}</Text>
                        </View>
                      )
                    })}
                  </View>
                  {ingredients.length > 1 ? (
                    <Text
                      className="px-2 py-1 text-xs font-medium text-rose-700"
                      onClick={() => removeIngredientRow(idx)}
                    >
                      删除
                    </Text>
                  ) : null}
                </View>
                <View className="mt-2.5 flex items-center gap-2">
                  <View className="flex h-10 flex-1 items-center rounded-xl bg-white px-3">
                    <Input
                      className="w-full text-sm text-kitchen-ink"
                      placeholder="食材名（如：五花肉）"
                      value={item.name}
                      onInput={(e) => updateIngredient(idx, { name: e.detail.value })}
                    />
                  </View>
                  <View className="flex h-10 w-24 shrink-0 items-center rounded-xl bg-white px-3">
                    <Input
                      className="w-full text-sm text-kitchen-ink"
                      placeholder="用量"
                      value={item.amount}
                      onInput={(e) => updateIngredient(idx, { amount: e.detail.value })}
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* 步骤 */}
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <View className="flex items-center justify-between">
            <Text className="text-xs font-bold text-kitchen-muted">做法步骤（可选）</Text>
            <View
              className="flex h-8 items-center rounded-full bg-kitchen-accent-soft px-3 active:opacity-75"
              onClick={addStepRow}
            >
              <Text className="text-xs font-semibold text-kitchen-accent">+ 加一步</Text>
            </View>
          </View>
          <View className="mt-3 flex flex-col gap-3">
            {steps.map((step, idx) => (
              <View key={idx} className="rounded-2xl bg-kitchen-bg p-3.5">
                <View className="flex items-center justify-between">
                  <Text className="text-xs font-bold text-kitchen-ink">第 {idx + 1} 步</Text>
                  {steps.length > 1 ? (
                    <Text
                      className="px-2 py-1 text-xs font-medium text-rose-700"
                      onClick={() => removeStepRow(idx)}
                    >
                      删除
                    </Text>
                  ) : null}
                </View>
                <View className="mt-2 rounded-xl bg-white px-3 py-2.5">
                  <Textarea
                    className="min-h-14 w-full text-sm leading-relaxed text-kitchen-ink"
                    autoHeight
                    placeholder="写下这一步的关键动作或火候..."
                    value={step.description}
                    onInput={(e) => updateStep(idx, e.detail.value)}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* 自家备注 */}
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <Text className="block text-xs font-bold text-kitchen-muted">自家备注（可选）</Text>
          <View className="mt-2.5 rounded-2xl bg-kitchen-bg px-3.5 py-3">
            <Textarea
              className="min-h-16 w-full text-sm leading-relaxed text-kitchen-ink"
              autoHeight
              placeholder="记录家人口味调整，如：少糖、不放香菜、高压锅压 20 分钟"
              value={familyNote}
              onInput={(e) => setFamilyNote(e.detail.value)}
            />
          </View>
        </View>
      </View>

      {/* 底部保存栏 */}
      <View className="fixed right-0 bottom-0 left-0 border-t border-kitchen-border/80 bg-kitchen-surface/95 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
        <View
          className="flex h-12 items-center justify-center rounded-2xl bg-kitchen-accent shadow-sm active:opacity-85"
          onClick={() => void handleSave()}
        >
          <Text className="text-base font-semibold text-white">
            {saving ? '保存中...' : editingId ? '保存修改' : '保存到菜谱库'}
          </Text>
        </View>
      </View>
    </View>
  )
}
