export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

const ID_PATTERN = /^b-[a-z0-9-]{1,64}$/i

/** `getRandomValues` also works over plain http, where `randomUUID` is unavailable. */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  return `b-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`
}

/** The required `b-` prefix rules out ids such as `__proto__`. */
export function isValidId(value: unknown): value is string {
  return typeof value === 'string' && ID_PATTERN.test(value)
}

export function insertAt<T>(list: readonly T[], index: number, item: T): T[] {
  const position = clamp(index, 0, list.length)
  return [...list.slice(0, position), item, ...list.slice(position)]
}
