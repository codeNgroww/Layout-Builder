import { MAX_IMPORT_BYTES, MAX_IMPORT_LENGTH } from '../config/limits'
import type { Layout } from '../types/block'
import { serializeLayout } from '../utils/serialize'

export function downloadLayout(layout: Layout): void {
  const url = URL.createObjectURL(new Blob([serializeLayout(layout)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'layout.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/** Checks the size before reading, so a huge file never reaches memory. */
export async function readLayoutFile(
  file: File,
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const tooLarge = { ok: false, error: 'This file is too large.' } as const
  if (file.size > MAX_IMPORT_BYTES) return tooLarge
  try {
    const text = await file.text()
    return text.length > MAX_IMPORT_LENGTH ? tooLarge : { ok: true, text }
  } catch {
    return { ok: false, error: 'This file could not be read.' }
  }
}
