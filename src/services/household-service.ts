import {
  generateInviteCode,
  isValidInviteCode,
  normalizeInviteCode,
  type Household,
  type Member,
} from '@/domain'
import { callCloudFunction, isCloudModeEnabled } from './cloud'
import { readMockState, writeMockState } from './mock-store'

export interface HouseholdContext {
  household: Household | null
  member: Member | null
  members: Member[]
}

export async function getCurrentHousehold(): Promise<HouseholdContext> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<HouseholdContext>('household', { action: 'getCurrent' })
  }

  const state = readMockState()
  return {
    household: state.household,
    member: state.member,
    members: state.members,
  }
}

export async function createHousehold(name: string, nickname: string): Promise<HouseholdContext> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<HouseholdContext>('household', {
      action: 'create',
      name,
      nickname,
    })
  }

  const state = readMockState()
  const now = Date.now()
  const household: Household = {
    id: `mock-household-${now}`,
    name: name.trim() || '我家厨房',
    inviteCode: generateInviteCode(),
    createdBy: 'mock-open-1',
    createdAt: now,
  }
  const member: Member = {
    id: `mock-member-${now}`,
    openId: 'mock-open-1',
    householdId: household.id,
    nickname: nickname.trim() || '主厨',
    joinedAt: now,
  }
  const nextState = {
    ...state,
    household,
    member,
    members: [member],
  }
  writeMockState(nextState)
  return { household, member, members: [member] }
}

export async function joinHousehold(
  inviteCodeInput: string,
  nickname: string,
): Promise<HouseholdContext> {
  const code = normalizeInviteCode(inviteCodeInput)
  if (!isValidInviteCode(code)) {
    throw new Error('请输入正确的 6 位家庭邀请码')
  }

  if (isCloudModeEnabled()) {
    return callCloudFunction<HouseholdContext>('household', {
      action: 'join',
      inviteCode: code,
      nickname,
    })
  }

  const state = readMockState()
  const now = Date.now()
  const household: Household = {
    id: `mock-household-${code}`,
    name: `家庭 ${code}`,
    inviteCode: code,
    createdBy: 'mock-host',
    createdAt: now,
  }
  const member: Member = {
    id: `mock-member-${now}`,
    openId: 'mock-open-1',
    householdId: household.id,
    nickname: nickname.trim() || '家人',
    joinedAt: now,
  }
  const nextState = {
    ...state,
    household,
    member,
    members: [member],
  }
  writeMockState(nextState)
  return { household, member, members: [member] }
}

export async function leaveHousehold(): Promise<HouseholdContext> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<HouseholdContext>('household', { action: 'leave' })
  }

  const state = readMockState()
  writeMockState({
    ...state,
    household: null,
    member: null,
    members: [],
  })
  return { household: null, member: null, members: [] }
}
