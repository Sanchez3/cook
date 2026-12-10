import { useState } from 'react'
import Taro, { useDidShow, useShareAppMessage } from '@tarojs/taro'
import { Button, Input, Text, View } from '@tarojs/components'
import type { Household, Member } from '@/domain'
import {
  createHousehold,
  getCurrentHousehold,
  joinHousehold,
  leaveHousehold,
} from '@/services/household-service'

export default function HouseholdPage() {
  const [household, setHousehold] = useState<Household | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [mode, setMode] = useState<'create' | 'join'>('create')
  const [householdName, setHouseholdName] = useState('硫酸菜谱')
  const [inviteCode, setInviteCode] = useState('')
  const [nickname, setNickname] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const refresh = async () => {
    try {
      const ctx = await getCurrentHousehold()
      setHousehold(ctx.household)
      setMembers(ctx.members)
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '加载家庭信息失败',
        icon: 'none',
      })
    }
  }

  useDidShow(() => {
    void refresh()
  })

  useShareAppMessage(() => ({
    title: household
      ? `加入「${household.name}」，邀请码：${household.inviteCode}`
      : '一起记录硫酸菜谱',
    path: '/pages/household/index',
  }))

  const copyInviteCode = async () => {
    if (!household) {
      return
    }
    await Taro.setClipboardData({ data: household.inviteCode })
    Taro.showToast({ title: '已复制家庭邀请码', icon: 'success' })
  }

  const handleCreate = async () => {
    if (submitting) {
      return
    }
    setSubmitting(true)
    try {
      const ctx = await createHousehold(householdName, nickname || '主厨')
      setHousehold(ctx.household)
      setMembers(ctx.members)
      Taro.showToast({ title: '家庭创建成功', icon: 'success' })
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '创建失败',
        icon: 'none',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleJoin = async () => {
    if (submitting) {
      return
    }
    setSubmitting(true)
    try {
      const ctx = await joinHousehold(inviteCode, nickname || '家人')
      setHousehold(ctx.household)
      setMembers(ctx.members)
      Taro.showToast({ title: '已加入家庭', icon: 'success' })
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '加入失败',
        icon: 'none',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleLeave = async () => {
    const modal = await Taro.showModal({
      title: '退出当前家庭',
      content: '退出后你可以创建新家庭，或凭邀请码加入其他家庭。',
      confirmColor: '#d3542a',
    })
    if (!modal.confirm) {
      return
    }
    try {
      await leaveHousehold()
      setHousehold(null)
      setMembers([])
      Taro.showToast({ title: '已退出家庭', icon: 'none' })
    } catch (err) {
      Taro.showToast({
        title: err instanceof Error ? err.message : '操作失败',
        icon: 'none',
      })
    }
  }

  return (
    <View className="min-h-screen bg-kitchen-bg p-4 text-kitchen-ink">
      {household ? (
        <View className="flex flex-col gap-4">
          <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
            <Text className="block text-xs font-medium text-kitchen-muted">当前家庭空间</Text>
            <Text className="mt-1 block text-2xl font-bold text-kitchen-ink">{household.name}</Text>

            <View className="mt-4 flex items-center justify-between rounded-2xl bg-kitchen-bg px-4 py-3.5">
              <View>
                <Text className="block text-xs text-kitchen-muted">6 位家庭邀请码</Text>
                <Text userSelect className="mt-1 block text-2xl font-bold tracking-widest">
                  {household.inviteCode}
                </Text>
              </View>
              <View
                className="flex h-10 items-center rounded-full bg-kitchen-accent px-4 shadow-xs active:opacity-80"
                onClick={() => void copyInviteCode()}
              >
                <Text className="text-xs font-semibold text-white">复制邀请码</Text>
              </View>
            </View>

            <Button
              openType="share"
              className="mt-3.5 flex h-11 items-center justify-center rounded-2xl bg-kitchen-bg text-sm font-semibold text-kitchen-ink"
            >
              转发邀请给家人
            </Button>
          </View>

          <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
            <Text className="block text-sm font-bold text-kitchen-ink">
              家庭成员（{members.length} 人）
            </Text>
            <View className="mt-3 flex flex-col">
              {members.map((item) => (
                <View
                  key={item.id}
                  className="flex h-12 items-center justify-between border-b border-kitchen-border/70"
                >
                  <View className="flex items-center gap-2.5">
                    <View className="flex h-8 w-8 items-center justify-center rounded-full bg-kitchen-accent-soft">
                      <Text className="text-xs font-bold text-kitchen-accent">
                        {item.nickname.slice(0, 1)}
                      </Text>
                    </View>
                    <Text className="text-sm font-semibold text-kitchen-ink">{item.nickname}</Text>
                  </View>
                  <Text className="text-xs text-kitchen-muted">共同编辑</Text>
                </View>
              ))}
            </View>
          </View>

          <View
            className="mt-1 flex h-12 items-center justify-center rounded-2xl bg-kitchen-surface shadow-sm active:opacity-75"
            onClick={() => void handleLeave()}
          >
            <Text className="text-sm font-medium text-rose-700">退出当前家庭</Text>
          </View>
        </View>
      ) : (
        <View className="rounded-3xl bg-kitchen-surface p-5 shadow-sm">
          <View className="flex rounded-2xl bg-kitchen-bg p-1">
            <View
              className={`flex h-10 flex-1 items-center justify-center rounded-xl ${
                mode === 'create'
                  ? 'bg-kitchen-surface font-semibold text-kitchen-ink shadow-xs'
                  : 'text-kitchen-muted'
              }`}
              onClick={() => setMode('create')}
            >
              <Text className="text-sm">创建家庭</Text>
            </View>
            <View
              className={`flex h-10 flex-1 items-center justify-center rounded-xl ${
                mode === 'join'
                  ? 'bg-kitchen-surface font-semibold text-kitchen-ink shadow-xs'
                  : 'text-kitchen-muted'
              }`}
              onClick={() => setMode('join')}
            >
              <Text className="text-sm">加入家庭</Text>
            </View>
          </View>

          {mode === 'create' ? (
            <View className="mt-5 flex flex-col gap-4">
              <View>
                <Text className="block text-xs font-bold text-kitchen-muted">家庭名称</Text>
                <View className="mt-2 flex h-11 items-center rounded-2xl bg-kitchen-bg px-3.5">
                  <Input
                    className="w-full text-sm text-kitchen-ink"
                    placeholder="例如：硫酸菜谱"
                    value={householdName}
                    onInput={(e) => setHouseholdName(e.detail.value)}
                  />
                </View>
              </View>
              <View>
                <Text className="block text-xs font-bold text-kitchen-muted">你在家里的称呼</Text>
                <View className="mt-2 flex h-11 items-center rounded-2xl bg-kitchen-bg px-3.5">
                  <Input
                    className="w-full text-sm text-kitchen-ink"
                    placeholder="例如：爸爸、妈妈、主厨"
                    value={nickname}
                    onInput={(e) => setNickname(e.detail.value)}
                  />
                </View>
              </View>
              <View
                className="mt-2 flex h-12 items-center justify-center rounded-2xl bg-kitchen-accent shadow-sm active:opacity-85"
                onClick={() => void handleCreate()}
              >
                <Text className="text-sm font-semibold text-white">
                  {submitting ? '创建中...' : '创建家庭空间'}
                </Text>
              </View>
            </View>
          ) : (
            <View className="mt-5 flex flex-col gap-4">
              <View>
                <Text className="block text-xs font-bold text-kitchen-muted">6 位家庭邀请码</Text>
                <View className="mt-2 flex h-11 items-center rounded-2xl bg-kitchen-bg px-3.5">
                  <Input
                    className="w-full text-base font-bold tracking-widest text-kitchen-ink"
                    placeholder="例如：HOME88"
                    maxlength={8}
                    value={inviteCode}
                    onInput={(e) => setInviteCode(e.detail.value)}
                  />
                </View>
              </View>
              <View>
                <Text className="block text-xs font-bold text-kitchen-muted">你在家里的称呼</Text>
                <View className="mt-2 flex h-11 items-center rounded-2xl bg-kitchen-bg px-3.5">
                  <Input
                    className="w-full text-sm text-kitchen-ink"
                    placeholder="例如：家人、帮厨"
                    value={nickname}
                    onInput={(e) => setNickname(e.detail.value)}
                  />
                </View>
              </View>
              <View
                className="mt-2 flex h-12 items-center justify-center rounded-2xl bg-kitchen-accent shadow-sm active:opacity-85"
                onClick={() => void handleJoin()}
              >
                <Text className="text-sm font-semibold text-white">
                  {submitting ? '加入中...' : '加入家庭空间'}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  )
}
