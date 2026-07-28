import { createClient } from '@blinkdotnew/sdk'

export const blink = createClient({
  projectId: import.meta.env.VITE_BLINK_PROJECT_ID || 'insta-ai-manager-aqwed9h7',
  publishableKey: import.meta.env.VITE_BLINK_PUBLISHABLE_KEY || 'blnk_pk_l74bdTaL9T0Rcv1wEvd63q1C_5RapiDX',
  authRequired: false,
  auth: { mode: 'managed' },
})
