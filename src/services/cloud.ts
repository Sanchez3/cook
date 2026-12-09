import Taro from '@tarojs/taro'

let initialized = false

export function initCloudBase(): void {
  if (initialized) {
    return
  }

  if (typeof Taro.cloud === 'undefined') {
    return
  }

  const env = process.env.TARO_APP_CLOUD_ENV
  Taro.cloud.init({
    env: env || undefined,
    traceUser: true,
  })
  initialized = true
}
