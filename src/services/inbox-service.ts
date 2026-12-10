import Taro from '@tarojs/taro'
import type { Capture, NormalizedCaptureDraft } from '@/domain'
import { callCloudFunction, isCloudModeEnabled } from './cloud'
import { readMockState, writeMockState } from './mock-store'

export async function listCaptures(): Promise<Capture[]> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<Capture[]>('inbox', { action: 'list' })
  }

  const state = readMockState()
  return [...state.captures].sort((a, b) => b.createdAt - a.createdAt)
}

export async function createCapture(draft: NormalizedCaptureDraft): Promise<Capture> {
  if (isCloudModeEnabled()) {
    return callCloudFunction<Capture>('inbox', { action: 'create', payload: draft })
  }

  const state = readMockState()
  if (!state.household || !state.member) {
    throw new Error('请先创建或加入家庭空间')
  }

  const now = Date.now()
  const capture: Capture = {
    id: `mock-capture-${now}`,
    householdId: state.household.id,
    ...draft,
    status: 'pending',
    createdBy: state.member.openId,
    createdAt: now,
  }
  writeMockState({
    ...state,
    captures: [capture, ...state.captures],
  })
  return capture
}

export async function removeCapture(id: string): Promise<void> {
  if (isCloudModeEnabled()) {
    await callCloudFunction<{ id: string }>('inbox', { action: 'remove', id })
    return
  }

  const state = readMockState()
  writeMockState({
    ...state,
    captures: state.captures.filter((item) => item.id !== id),
  })
}

export async function uploadCaptureImage(
  localFilePath: string,
  householdId: string,
): Promise<string> {
  if (!isCloudModeEnabled()) {
    return localFilePath
  }

  let uploadSource = localFilePath
  try {
    const compressed = await Taro.compressImage({
      src: localFilePath,
      quality: 75,
    })
    uploadSource = compressed.tempFilePath
  } catch {
    uploadSource = localFilePath
  }

  const cloudPath = `households/${householdId}/inbox/${Date.now()}-${Math.floor(Math.random() * 1000)}.jpg`
  const res = await Taro.cloud.uploadFile({
    cloudPath,
    filePath: uploadSource,
  })
  return res.fileID
}
