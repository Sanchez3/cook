import { useState } from 'react'
import Taro, { useDidShow } from '@tarojs/taro'
import { Text, View } from '@tarojs/components'
import { getMealOrderSummary, type MealSession, type MealSessionStatus } from '@/domain'
import { listMealSessions } from '@/services/meal-service'

const MEAL_STATUS_LABEL: Record<MealSessionStatus, string> = {
  open: '点菜中',
  locked: '已拍板',
  archived: '已归档',
}

const MEAL_STATUS_CLASS: Record<MealSessionStatus, string> = {
  open: 'bg-kitchen-accent-soft text-kitchen-accent',
  locked: 'bg-emerald-50 text-emerald-700',
  archived: 'bg-stone-100 text-kitchen-muted',
}

export default function MealListPage() {
  const [sessions, setSessions] = useState<MealSession[]>([])
  const [loading, setLoading] = useState(true)

  const loadSessions = async () => {
    setLoading(true)
    try {
      const items = await listMealSessions()
      setSessions(items)
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '加载饭局失败',
        icon: 'none',
      })
    } finally {
      setLoading(false)
    }
  }

  useDidShow(() => {
    void loadSessions()
  })

  const goCreate = () => {
    void Taro.navigateTo({ url: '/pages/meal-create/index' })
  }

  const goDetail = (id: string) => {
    void Taro.navigateTo({ url: `/pages/meal-order/index?id=${id}` })
  }

  return (
    <View className="min-h-screen bg-kitchen-bg px-4 pt-4 pb-28 text-kitchen-ink">
      <View className="mb-4 rounded-3xl bg-kitchen-surface p-5 shadow-xs">
        <Text className="block text-lg font-bold text-kitchen-ink">发给朋友点菜</Text>
        <Text className="mt-1.5 block text-xs leading-relaxed text-kitchen-muted">
          勾选今晚开放的菜品，一键转发给微信好友或群。朋友免加家庭直接点菜，同菜自动合并防重复，你作为主厨可随时删减超量菜、拍板截单并一键汇总买菜清单。
        </Text>
      </View>

      {loading ? (
        <View className="flex flex-col gap-3">
          {[1, 2].map((item) => (
            <View key={item} className="h-24 rounded-3xl bg-kitchen-surface opacity-60" />
          ))}
        </View>
      ) : sessions.length === 0 ? (
        <View className="mt-6 flex flex-col items-center rounded-3xl bg-kitchen-surface px-6 py-12 text-center shadow-xs">
          <Text className="text-3xl">🍽️</Text>
          <Text className="mt-3 text-base font-bold text-kitchen-ink">还没有发起过饭局</Text>
          <Text className="mt-1.5 text-xs text-kitchen-muted">
            点下方按钮花 5 秒挑好开放菜单，发给朋友就能开始点菜啦。
          </Text>
          <View
            className="mt-6 flex h-11 items-center justify-center rounded-full bg-kitchen-accent px-7 shadow-sm active:opacity-85"
            onClick={goCreate}
          >
            <Text className="text-sm font-semibold text-white">发起一场饭局</Text>
          </View>
        </View>
      ) : (
        <View className="flex flex-col gap-3">
          {sessions.map((session) => {
            const summary = getMealOrderSummary(session.orderItems, session.recommendedLimit)
            return (
              <View
                key={session.id}
                className="rounded-3xl bg-kitchen-surface p-4 shadow-xs active:opacity-90"
                onClick={() => goDetail(session.id)}
              >
                <View className="flex items-center justify-between gap-2">
                  <Text className="flex-1 truncate text-base font-bold text-kitchen-ink">
                    {session.title}
                  </Text>
                  <View
                    className={`rounded-full px-2.5 py-0.5 ${MEAL_STATUS_CLASS[session.status]}`}
                  >
                    <Text className="text-xs font-semibold">
                      {MEAL_STATUS_LABEL[session.status]}
                    </Text>
                  </View>
                </View>

                <View className="mt-2 flex flex-wrap items-center gap-3 text-xs text-kitchen-muted">
                  <Text className="text-xs text-kitchen-muted">
                    开放 {session.menuRecipes.length} 道菜
                  </Text>
                  <Text className="text-xs font-medium text-kitchen-accent">
                    已点 {summary.activeCount} 道
                    {session.recommendedLimit ? ` / 建议 ${session.recommendedLimit} 道` : ''}
                  </Text>
                  {session.guestNotes.length > 0 ? (
                    <Text className="text-xs text-kitchen-muted">
                      {session.guestNotes.length} 条忌口备注
                    </Text>
                  ) : null}
                </View>
              </View>
            )
          })}
        </View>
      )}

      <View className="fixed right-5 bottom-7 pb-[env(safe-area-inset-bottom)]">
        <View
          className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-kitchen-accent px-6 shadow-lg active:opacity-85"
          onClick={goCreate}
        >
          <Text className="text-lg font-bold text-white">+</Text>
          <Text className="text-sm font-semibold text-white">发起饭局</Text>
        </View>
      </View>
    </View>
  )
}
