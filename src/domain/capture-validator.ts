import type { ValidationResult } from './recipe-validator'

export interface CaptureDraftInput {
  rawText: string
  imageFileIds?: string[]
  note?: string
}

export interface NormalizedCaptureDraft {
  rawText: string
  imageFileIds: string[]
  note?: string
}

export function validateCaptureInput(
  input: CaptureDraftInput,
): ValidationResult<NormalizedCaptureDraft> {
  const rawText = input.rawText.trim()
  const imageFileIds = (input.imageFileIds ?? [])
    .map((item) => item.trim())
    .filter((item) => item.length > 0)

  if (!rawText && imageFileIds.length === 0) {
    return { ok: false, error: '请粘贴菜谱文字/口令，或上传至少一张截图' }
  }

  const note = input.note?.trim() || undefined

  return {
    ok: true,
    value: {
      rawText,
      imageFileIds,
      ...(note ? { note } : {}),
    },
  }
}
