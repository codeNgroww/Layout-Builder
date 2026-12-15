import { describe, expect, it } from 'vitest'
import { MAX_IMPORT_LENGTH } from '../config/limits'
import { readLayoutFile } from './layoutFile'

// jsdom's File has no text() method, so this stands in for one.
function createFile(text: string): File {
  const { size } = new Blob([text])
  return { size, text: async () => text } as File
}

describe('readLayoutFile', () => {
  it('limits characters rather than bytes, so non-Latin exports can be imported again', async () => {
    const text = '漢'.repeat(MAX_IMPORT_LENGTH / 2)
    const file = createFile(text)
    expect(file.size).toBeGreaterThan(MAX_IMPORT_LENGTH)
    expect(await readLayoutFile(file)).toEqual({ ok: true, text })
  })

  it('rejects a file with too many characters', async () => {
    const file = createFile('a'.repeat(MAX_IMPORT_LENGTH + 1))
    expect(await readLayoutFile(file)).toEqual({ ok: false, error: 'This file is too large.' })
  })
})
