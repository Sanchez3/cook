import { describe, expect, it } from 'vitest'
import { parseSourceText } from './source-parser'

describe('parseSourceText', () => {
  it('returns null for blank input', () => {
    expect(parseSourceText('   ')).toBeNull()
  })

  it('extracts platform and clean url from douyin share text', () => {
    const raw = '7.12 复制打开抖音，看看【王刚的红烧肉】 https://v.douyin.com/iRNB1234/ 好吃下饭'
    expect(parseSourceText(raw)).toEqual({
      platform: 'douyin',
      url: 'https://v.douyin.com/iRNB1234/',
      rawText: raw,
    })
  })

  it('detects bilibili short link', () => {
    const raw = '【电饭煲懒人红烧肉】 https://b23.tv/abcXYZ'
    expect(parseSourceText(raw)).toEqual({
      platform: 'bilibili',
      url: 'https://b23.tv/abcXYZ',
      rawText: raw,
    })
  })

  it('keeps rawText when share note has no url', () => {
    const raw = '小红书搜：外婆红烧肉少糖版'
    expect(parseSourceText(raw)).toEqual({
      platform: 'xiaohongshu',
      url: undefined,
      rawText: raw,
    })
  })
})
