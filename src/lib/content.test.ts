import { describe, expect, it } from 'vitest'
import { extractGeneratedContent, isPostDue } from './content'

describe('extractGeneratedContent', () => {
  it('extracts and validates JSON from an AI response', () => {
    const result = extractGeneratedContent(`\`\`\`json
{"caption":"Hello","hashtags":["#one","#two"],"variations":["Short","Long","Question"]}
\`\`\``)

    expect(result.caption).toBe('Hello')
    expect(result.hashtags).toHaveLength(2)
    expect(result.variations).toHaveLength(3)
  })

  it('rejects invalid AI structures', () => {
    expect(() => extractGeneratedContent('{"caption":"Hello"}')).toThrow()
  })
})

describe('isPostDue', () => {
  it('only marks past scheduled posts as due', () => {
    expect(isPostDue('2026-01-01T00:00:00Z', Date.parse('2026-01-02T00:00:00Z'))).toBe(true)
    expect(isPostDue('2026-01-03T00:00:00Z', Date.parse('2026-01-02T00:00:00Z'))).toBe(false)
  })

  it('rejects missing or invalid schedules', () => {
    expect(isPostDue(null)).toBe(false)
    expect(isPostDue('not-a-date')).toBe(false)
  })
})
