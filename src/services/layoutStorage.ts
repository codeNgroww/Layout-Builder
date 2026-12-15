import type { Layout } from '../types/block'
import { serializeLayout } from '../utils/serialize'
import { type ParseResult, parseLayout } from '../utils/validate'

const STORAGE_KEY = 'dnd-builder:layout'

/** Returns an error message, or null on success. */
export function saveLayout(layout: Layout): string | null {
  try {
    localStorage.setItem(STORAGE_KEY, serializeLayout(layout))
    return null
  } catch {
    return 'This browser could not store the layout. Export it as a file instead.'
  }
}

/**
 * Saved data goes through the same validation as an import, since anything on
 * this origin can write to localStorage. Returns null when nothing is saved.
 */
export function loadLayout(): ParseResult | null {
  let json: string | null
  try {
    json = localStorage.getItem(STORAGE_KEY)
  } catch {
    return { ok: false, error: 'Browser storage is not available.' }
  }
  return json === null ? null : parseLayout(json)
}
