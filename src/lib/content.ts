import { z } from 'zod'

export const generatedContentSchema = z.object({
  caption: z.string(),
  hashtags: z.array(z.string()),
  variations: z.array(z.string()).length(3),
})

export function extractGeneratedContent(text: string) {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end === -1) {
    throw new Error('The AI returned an invalid response')
  }
  return generatedContentSchema.parse(JSON.parse(text.slice(start, end + 1)))
}

export function isPostDue(scheduledFor: string | null, now = Date.now()) {
  if (!scheduledFor) return false
  const scheduledTime = Date.parse(scheduledFor)
  return Number.isFinite(scheduledTime) && scheduledTime <= now
}
