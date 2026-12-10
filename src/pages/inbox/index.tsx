import { useMemo, useState } from 'react'
import Taro, { useDidShow } from '@tarojs/taro'
import { Image, Input, Text, Textarea, View } from '@tarojs/components'
import {
  parseSourceText,
  SOURCE_PLATFORM_LABELS,
  validateCaptureInput,
  type Capture,
} from '@/domain'
import { getCurrentHousehold } from '@/services/household-service'
import {
  createCapture,
  listCaptures,
  removeCapture,
  uploadCaptureImage,
} from '@/services/inbox-service'

export default function InboxPage() {
  const [rawText, setRawText] = useState('')
  const [note, setNote] = useState('')
  const [imageFileIds, setImageFileIds] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [captures, setCaptures] = useState<Capture[]>([])

  const loadCaptures = async () => {
    try {
      const items = await listCaptures()
      setCaptures(items)
    } catch {
      // Ignore list failure on first load
    }
  }

  useDidShow(() => {
    void loadCaptures()
  })

  const parsedSource = useMemo(() => parseSourceText(rawText), [rawText])

  const handlePasteClipboard = async () => {
    try {
      const res = await Taro.getClipboardData()
      if (res.data) {
        setRawText((prev) => (prev.trim() ? `${prev.trim()}\n${res.data}` : res.data))
        Taro.showToast({ title: '已粘贴剪贴板', icon: 'none' })
      }
    } catch {
      Taro.showToast({ title: '读取剪贴板失败', icon: 'none' })
    }
  }

  const handlePickImages = async () => {
    const remain = Math.max(0, 4 - imageFileIds.length)
    if (remain === 0) {
      Taro.showToast({ title: '最多上传 4 张截图', icon: 'none' })
      return
    }
    try {
      const res = await Taro.chooseImage({
        count: remain,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
      })
      const ctx = await getCurrentHousehold()
      const householdId = ctx.household?.id ?? 'default'
      const uploaded: string[] = []
      for (const localPath of res.tempFilePaths) {
        const fileId = await uploadCaptureImage(localPath, householdId)
        uploaded.push(fileId)
      }
      setImageFileIds((prev) => [...prev, ...uploaded])
    } catch {
      // Cancelled
    }
  }

  const handleRemoveImage = (index: number) => {
    setImageFileIds((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleSubmit = async () => {
    if (submitting) {
      return
    }
    const validation = validateCaptureInput({ rawText, imageFileIds, note })
    if (!validation.ok) {
      Taro.showToast({ title: validation.error, icon: 'none' })
      return
    }

    setSubmitting(true)
    try {
      await createCapture(validation.value)
      setRawText('')
      setNote('')
      setImageFileIds([])
      Taro.showToast({ title: '已丢进待整理，等 CLI 解析', icon: 'success' })
      await loadCaptures()
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '提交失败',
        icon: 'none',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteCapture = async (id: string) => {
    try {
      await removeCapture(id)
      setCaptures((prev) => prev.filter((item) => item.id !== id))
      Taro.showToast({ title: '已删除', icon: 'none' })
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '删除失败',
        icon: 'none',
      })
    }
  }

  const goManualForm = () => {
    void Taro.navigateTo({ url: '/pages/recipe-form/index' })
  }

  const pendingCaptures = captures.filter((item) => item.status === 'pending')

  return (
    <View className="min-h-screen bg-kitchen-bg px-4 pt-4 pb-12 text-kitchen-ink">
      <View className="flex flex-col gap-4">
        {/* 顶部极速随手记主卡 */}
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <View className="flex items-center justify-between">
            <View>
              <Text className="block text-lg font-bold text-kitchen-ink">1 秒随手丢素材</Text>
              <Text className="mt-0.5 block text-xs text-kitchen-muted">
                粘贴口令/文字或丢几张截图，回家用 CLI AI 一键整理成正式菜谱
              </Text>
            </View>
          </View>

          <View className="mt-4 flex items-center justify-between">
            <Text className="text-xs font-bold text-kitchen-muted">口令 / 菜谱文字</Text>
            <View
              className="flex h-8 items-center rounded-full bg-kitchen-accent-soft px-3 active:opacity-75"
              onClick={() => void handlePasteClipboard()}
            >
              <Text className="text-xs font-semibold text-kitchen-accent">一键粘贴剪贴板</Text>
            </View>
          </View>

          <View className="mt-2.5 rounded-2xl bg-kitchen-bg px-3.5 py-3">
            <Textarea
              className="min-h-24 w-full text-sm leading-relaxed text-kitchen-ink"
              autoHeight
              placeholder="直接粘贴抖音、B站、小红书分享口令，或随手写几句做法和烤箱温度..."
              value={rawText}
              onInput={(e) => setRawText(e.detail.value)}
            />
          </View>

          {parsedSource ? (
            <Text className="mt-2 block text-xs font-medium text-emerald-700">
              ✓ 已识别来源：{SOURCE_PLATFORM_LABELS[parsedSource.platform]}
            </Text>
          ) : null}

          {/* 菜谱截图区 */}
          <View className="mt-4">
            <Text className="block text-xs font-bold text-kitchen-muted">
              菜谱截图 / 成品图（可选，最多 4 张）
            </Text>
            <View className="mt-2.5 flex flex-wrap gap-2.5">
              {imageFileIds.map((fileId, idx) => (
                <View
                  key={`${fileId}-${idx}`}
                  className="relative h-20 w-20 overflow-hidden rounded-2xl"
                >
                  <Image src={fileId} mode="aspectFill" className="h-20 w-20" />
                  <View
                    className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60"
                    onClick={() => handleRemoveImage(idx)}
                  >
                    <Text className="text-xs text-white">✕</Text>
                  </View>
                </View>
              ))}
              {imageFileIds.length < 4 ? (
                <View
                  className="flex h-20 w-20 flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-kitchen-bg active:opacity-75"
                  onClick={() => void handlePickImages()}
                >
                  <Text className="text-lg">📷</Text>
                  <Text className="text-xs text-kitchen-muted">加截图</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* 一句话备注 */}
          <View className="mt-4">
            <Text className="block text-xs font-bold text-kitchen-muted">一句话备注（可选）</Text>
            <View className="mt-2 flex h-11 items-center rounded-2xl bg-kitchen-bg px-3.5">
              <Input
                className="w-full text-sm text-kitchen-ink"
                placeholder="例如：用烤箱 200 度试做、少放糖"
                value={note}
                onInput={(e) => setNote(e.detail.value)}
              />
            </View>
          </View>

          <View
            className="mt-5 flex h-12 items-center justify-center rounded-2xl bg-kitchen-accent shadow-sm active:opacity-85"
            onClick={() => void handleSubmit()}
          >
            <Text className="text-base font-semibold text-white">
              {submitting ? '提交中...' : '存进待整理收件箱'}
            </Text>
          </View>

          <View
            className="mt-3 flex h-10 items-center justify-center rounded-xl active:opacity-70"
            onClick={goManualForm}
          >
            <Text className="text-xs font-medium text-kitchen-muted">
              想直接手填完整菜谱？点这里进入手动表单 →
            </Text>
          </View>
        </View>

        {/* 待整理列表 */}
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <View className="flex items-center justify-between">
            <Text className="text-base font-bold text-kitchen-ink">
              待 CLI 整理（{pendingCaptures.length}）
            </Text>
            <Text className="text-xs text-kitchen-muted">电脑端跑 add-dish 自动收割</Text>
          </View>

          {pendingCaptures.length === 0 ? (
            <Text className="mt-3 block text-sm text-kitchen-muted">
              当前收件箱已清空，刷到好菜随时丢进来！
            </Text>
          ) : (
            <View className="mt-3 flex flex-col gap-3">
              {pendingCaptures.map((item) => (
                <View key={item.id} className="rounded-2xl bg-kitchen-bg p-3.5">
                  {item.rawText ? (
                    <Text className="block text-sm leading-relaxed text-kitchen-ink">
                      {item.rawText}
                    </Text>
                  ) : null}
                  {item.note ? (
                    <Text className="mt-1.5 block text-xs text-kitchen-accent">
                      备注：{item.note}
                    </Text>
                  ) : null}
                  <View className="mt-2 flex items-center justify-between">
                    <Text className="text-xs text-kitchen-muted">
                      {item.imageFileIds.length > 0
                        ? `附带 ${item.imageFileIds.length} 张截图 · 待整理`
                        : '纯文本 · 待整理'}
                    </Text>
                    <Text
                      className="px-2 py-1 text-xs font-medium text-rose-700"
                      onClick={() => void handleDeleteCapture(item.id)}
                    >
                      删除
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </View>
  )
}
