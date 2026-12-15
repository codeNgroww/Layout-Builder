import type { FieldDefinition, UrlField } from '../config/blockDefinitions'
import { MAX_URL_LENGTH } from '../config/limits'
import type { PropValue } from '../types/block'
import { clamp } from './helpers'

const SAFE_PROTOCOLS: Record<UrlField['usage'], ReadonlySet<string>> = {
  link: new Set(['https:', 'http:', 'mailto:', 'tel:']),
  image: new Set(['https:', 'http:']),
}
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i
const LOOKS_LIKE_DOMAIN = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#]|$)/i
const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
// Everything below space except tab and newline, plus DEL.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b-\u001f\u007f]/g

export type FieldResult = { ok: true; value: PropValue } | { ok: false; error: string }

/**
 * Allow-lists by the protocol the URL parser reports, not by matching the raw
 * string, so `java\nscript:`, mixed case and leading spaces cannot get through.
 */
export function sanitizeUrl(raw: string, usage: UrlField['usage']): FieldResult {
  const input = raw.trim()
  if (input === '') return { ok: true, value: '' }
  if (input.length > MAX_URL_LENGTH) return { ok: false, error: 'This URL is too long.' }

  const candidate = LOOKS_LIKE_DOMAIN.test(input) ? `https://${input}` : input
  if (!HAS_SCHEME.test(candidate) || !URL.canParse(candidate)) {
    return { ok: false, error: 'Enter a full URL, such as https://example.com.' }
  }
  const url = new URL(candidate)
  if (!SAFE_PROTOCOLS[usage].has(url.protocol)) {
    const allowed = usage === 'link' ? 'https, http, mailto and tel' : 'https and http'
    return { ok: false, error: `Only ${allowed} URLs are allowed.` }
  }
  if (url.username || url.password) {
    return { ok: false, error: 'Remove the username and password from this URL.' }
  }
  return { ok: true, value: url.href }
}

/** Hex only: excludes `url(...)`, `var(...)` and anything else CSS would evaluate. */
export function sanitizeColor(raw: string): FieldResult {
  const input = raw.trim().toLowerCase()
  if (!HEX_COLOR.test(input)) return { ok: false, error: 'Enter a hex colour, such as #0f766e.' }
  const value = input.length === 4 ? `#${[...input.slice(1)].map((c) => c + c).join('')}` : input
  return { ok: true, value }
}

export function sanitizeText(raw: string, maxLength: number): string {
  return raw.replace(/\r\n?/g, '\n').replace(CONTROL_CHARACTERS, '').slice(0, maxLength)
}

/**
 * The only way a property value enters the layout. Panel edits and imported
 * files both pass through here.
 */
export function parseField(field: FieldDefinition, raw: unknown): FieldResult {
  if (field.kind === 'number') {
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      return { ok: false, error: 'Enter a number.' }
    }
    return { ok: true, value: clamp(raw, field.min, field.max) }
  }
  if (typeof raw !== 'string') return { ok: false, error: 'Expected text.' }

  switch (field.kind) {
    case 'text':
      return { ok: true, value: sanitizeText(raw, field.maxLength) }
    case 'color':
      return sanitizeColor(raw)
    case 'url':
      return sanitizeUrl(raw, field.usage)
    case 'select':
      return field.options.some((option) => option.value === raw)
        ? { ok: true, value: raw }
        : { ok: false, error: 'Choose one of the listed options.' }
  }
}

/** A second check where URLs reach the DOM, in case state was ever set another way. */
export function toSafeUrl(url: string, usage: UrlField['usage']): string | undefined {
  const result = sanitizeUrl(url, usage)
  return result.ok && result.value !== '' ? String(result.value) : undefined
}
