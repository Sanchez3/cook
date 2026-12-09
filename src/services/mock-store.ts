import Taro from '@tarojs/taro'
import type { Household, Member, Recipe } from '@/domain'

const STORAGE_KEY = 'family_cook_mock_state_v1'

export interface MockState {
  household: Household | null
  member: Member | null
  members: Member[]
  recipes: Recipe[]
}

function createInitialMockState(): MockState {
  const now = Date.now()
  const household: Household = {
    id: 'mock-household-1',
    name: '我家厨房',
    inviteCode: 'HOME88',
    createdBy: 'mock-open-1',
    createdAt: now - 86_400_000 * 7,
  }
  const member: Member = {
    id: 'mock-member-1',
    openId: 'mock-open-1',
    householdId: household.id,
    nickname: '主厨',
    joinedAt: now - 86_400_000 * 7,
  }
  const partner: Member = {
    id: 'mock-member-2',
    openId: 'mock-open-2',
    householdId: household.id,
    nickname: '帮厨',
    joinedAt: now - 86_400_000 * 5,
  }

  const recipes: Recipe[] = [
    {
      id: 'mock-recipe-1',
      householdId: household.id,
      title: '王刚版家常红烧肉',
      category: 'stew_soup',
      tags: ['下饭', '周末大菜'],
      status: 'signature',
      ingredients: [
        { name: '带皮五花肉', amount: '500g', group: 'main' },
        { name: '生姜', amount: '5片', group: 'side' },
        { name: '大葱', amount: '1段', group: 'side' },
        { name: '冰糖', amount: '25g', group: 'seasoning' },
        { name: '生抽', amount: '2勺', group: 'seasoning' },
        { name: '老抽', amount: '半勺', group: 'seasoning' },
      ],
      steps: [
        { order: 1, description: '五花肉切麻将块，冷水下锅加葱姜料酒焯水，撇净浮沫后捞出沥干。' },
        { order: 2, description: '热锅凉油小火炒冰糖至枣红色糖色，下五花肉翻炒均匀上色。' },
        { order: 3, description: '加开水没过肉块，放葱姜与生抽老抽，小火加盖慢炖 50 分钟。' },
        { order: 4, description: '最后转中大火收汁至汤汁浓亮即可出锅。' },
      ],
      source: {
        platform: 'bilibili',
        url: 'https://www.bilibili.com/video/BV1example',
        rawText: '【美食作家王刚】红烧肉家常做法 https://www.bilibili.com/video/BV1example',
      },
      familyNote: '按家里口味少放了 10g 冰糖，收汁别太干，留点汤拌米饭最香。',
      createdBy: member.openId,
      createdAt: now - 86_400_000 * 4,
      updatedAt: now - 3_600_000 * 3,
    },
    {
      id: 'mock-recipe-2',
      householdId: household.id,
      title: '番茄土豆炖牛腩',
      category: 'stew_soup',
      tags: ['下饭', '一锅出'],
      status: 'regular',
      ingredients: [
        { name: '牛腩', amount: '600g', group: 'main' },
        { name: '番茄', amount: '3个', group: 'side' },
        { name: '土豆', amount: '2个', group: 'side' },
        { name: '盐', amount: '适量', group: 'seasoning' },
      ],
      steps: [
        { order: 1, description: '牛腩切块冷水焯水洗净；番茄去皮切丁，一半炒成番茄酱汁。' },
        { order: 2, description: '下牛腩翻炒后加开水炖 60 分钟，再下土豆块与剩余番茄炖 20 分钟。' },
        { order: 3, description: '按咸淡加盐调味，撒葱花出锅。' },
      ],
      source: {
        platform: 'douyin',
        url: 'https://v.douyin.com/example123/',
        rawText: '7.12 复制打开抖音，看看【番茄土豆炖牛腩】 https://v.douyin.com/example123/',
      },
      familyNote: '高压锅上汽后压 25 分钟省时间，土豆最后放不容易化。',
      createdBy: partner.openId,
      createdAt: now - 86_400_000 * 2,
      updatedAt: now - 3_600_000 * 12,
    },
    {
      id: 'mock-recipe-3',
      householdId: household.id,
      title: '空气炸锅蒜香鸡翅',
      category: 'stir_fry',
      tags: ['空气炸锅', '15分钟'],
      status: 'to_try',
      ingredients: [
        { name: '鸡中翅', amount: '10个', group: 'main' },
        { name: '蒜末', amount: '2勺', group: 'side' },
        { name: '生抽', amount: '1.5勺', group: 'seasoning' },
        { name: '蚝油', amount: '1勺', group: 'seasoning' },
      ],
      steps: [
        { order: 1, description: '鸡翅两面划刀，加蒜末、生抽、蚝油抓匀腌制 30 分钟。' },
        { order: 2, description: '空气炸锅 180°C 烤 10 分钟，翻面再烤 6 分钟至表皮金黄。' },
      ],
      source: {
        platform: 'xiaohongshu',
        rawText: '小红书收藏：空气炸锅免油蒜香鸡翅，周末试做',
      },
      createdBy: member.openId,
      createdAt: now - 3_600_000 * 20,
      updatedAt: now - 3_600_000 * 20,
    },
  ]

  return {
    household,
    member,
    members: [member, partner],
    recipes,
  }
}

let memoryFallback: MockState | null = null

export function readMockState(): MockState {
  try {
    const raw = Taro.getStorageSync(STORAGE_KEY) as MockState | ''
    if (raw && typeof raw === 'object' && Array.isArray(raw.recipes)) {
      return raw
    }
  } catch {
    // Fall back to in-memory store when storage is unavailable
  }

  if (!memoryFallback) {
    memoryFallback = createInitialMockState()
    writeMockState(memoryFallback)
  }
  return memoryFallback
}

export function writeMockState(state: MockState): void {
  memoryFallback = state
  try {
    Taro.setStorageSync(STORAGE_KEY, state)
  } catch {
    // Ignore storage write errors in non-weapp environments
  }
}
