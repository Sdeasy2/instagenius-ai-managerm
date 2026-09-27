// Auto-generated from your database schema — do not edit by hand.
// Regenerates automatically whenever a table is created or altered.

export type EngagementLogsRow = {
  id: string
  userId: string
  commentId: string
  mediaId: string
  commentText: string
  commentUsername: string
  replyText: string
  status: string
  createdAt: string
}

export type PostsRow = {
  id: string
  userId: string
  caption: string
  hashtags: string
  imageUrl: string | null
  imagePrompt: string | null
  status: string
  scheduledFor: string | null
  createdAt: string
  updatedAt: string
}

export type UsersRow = {
  id: string
  email: string
  emailVerified: number | string | null
  displayName: string | null
  avatarUrl: string | null
  phone: string | null
  phoneVerified: number | string | null
  role: string | null
  metadata: string | null
  createdAt: string
  updatedAt: string
  lastSignIn: string
}
