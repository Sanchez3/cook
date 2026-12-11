import Taro from '@tarojs/taro'

let initialized = false

function getCloudEnv(): string {
  return process.env.TARO_APP_CLOUD_ENV ?? ''
}

export function isCloudModeEnabled(): boolean {
  return Boolean(getCloudEnv()) && typeof Taro.cloud !== 'undefined'
}

export function initCloudBase(): void {
  if (initialized || !isCloudModeEnabled()) {
    return
  }

  Taro.cloud.init({
    env: getCloudEnv(),
    traceUser: true,
  })
  initialized = true
}

export interface CloudResponse<T> {
  ok: boolean
  data?: T
  error?: string
}

export async function callCloudFunction<T>(
  name: 'household' | 'recipe' | 'inbox' | 'meal',
  data: Record<string, unknown>,
): Promise<T> {
  const response = await Taro.cloud.callFunction({
    name,
    data,
  })
  const result = response.result as CloudResponse<T> | undefined
  if (!result || !result.ok) {
    throw new Error(result?.error ?? '云端服务暂时不可用，请稍后重试')
  }
  return result.data as T
}
