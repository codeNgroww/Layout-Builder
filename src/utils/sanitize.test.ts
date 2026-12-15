import { describe, expect, it } from 'vitest'
import { sanitizeColor, sanitizeText, sanitizeUrl, toSafeUrl } from './sanitize'

describe('sanitizeUrl', () => {
  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    '  javascript:alert(1)',
    'java\nscript:alert(1)',
    'java\tscript:alert(1)',
    '\u0001javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'blob:https://example.com/id',
    '//example.com/a',
    'not a url',
  ])('rejects %j as a link', (url) => {
    expect(sanitizeUrl(url, 'link').ok).toBe(false)
    expect(toSafeUrl(url, 'link')).toBeUndefined()
  })

  it('rejects embedded credentials, which would leak into exports', () => {
    expect(sanitizeUrl('https://user:secret@example.com', 'link').ok).toBe(false)
  })

  it('allows mailto for links but not for images', () => {
    expect(sanitizeUrl('mailto:a@example.com', 'link').ok).toBe(true)
    expect(sanitizeUrl('mailto:a@example.com', 'image').ok).toBe(false)
  })

  it('adds https to a bare domain', () => {
    expect(sanitizeUrl('example.com/a?b=1', 'link')).toEqual({
      ok: true,
      value: 'https://example.com/a?b=1',
    })
  })
})

describe('sanitizeColor', () => {
  it('normalizes hex colours', () => {
    expect(sanitizeColor('#FA0')).toEqual({ ok: true, value: '#ffaa00' })
  })

  it.each(['red', 'url(https://evil.test)', '#fff;background:url(x)', 'var(--a)', '#ggg'])(
    'rejects %j',
    (color) => expect(sanitizeColor(color).ok).toBe(false),
  )
})

describe('sanitizeText', () => {
  it('removes control characters, keeps line breaks and limits length', () => {
    expect(sanitizeText('a\u0000b\r\nc\u001b', 10)).toBe('ab\nc')
    expect(sanitizeText('abcdef', 3)).toBe('abc')
  })
})
