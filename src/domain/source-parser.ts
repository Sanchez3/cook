import type { Source, SourcePlatform } from './types'

const URL_PATTERN = /https?:\/\/[^\s"'<>]+/i

const PLATFORM_RULES: ReadonlyArray<{ platform: SourcePlatform; pattern: RegExp }> = [
  { platform: 'douyin', pattern: /(douyin\.com|iesdouyin\.com|抖音)/i },
  { platform: 'bilibili', pattern: /(bilibili\.com|b23\.tv|哔哩哔哩|b站)/i },
  { platform: 'xiaohongshu', pattern: /(xiaohongshu\.com|xhslink\.com|小红书)/i },
  { platform: 'xiachufang', pattern: /(xiachufang\.com|下厨房)/i },
  { platform: 'wechat_channels', pattern: /(视频号|weixin\.qq\.com)/i },
]

export function detectSourcePlatform(input: string): SourcePlatform {
  for (const rule of PLATFORM_RULES) {
    if (rule.pattern.test(input)) {
      return rule.platform
    }
  }
  return 'other'
}

export function parseSourceText(rawInput: string): Source | null {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    return null
  }

  const urlMatch = trimmed.match(URL_PATTERN)
  const url = urlMatch?.[0]

  return {
    platform: detectSourcePlatform(trimmed),
    url,
    rawText: trimmed,
  }
}
