# InstaGenius

InstaGenius is a React app for Instagram content, insights, and engagement. The frontend and Instagram OAuth API are deployed together on Vercel so Instagram credentials stay server-side and the session cookie remains first-party.

## Deploy to Vercel

1. Import this GitHub repository into Vercel and deploy it as a Vite project.
2. Create a Meta developer app with the Instagram API using Instagram Login. Add the deployed URL plus `/api/instagram/callback` as an allowed OAuth redirect URI.
3. Add these environment variables to the Vercel project, then redeploy:

   - `APP_URL`: the exact Vercel site origin, such as `https://your-project.vercel.app` (no trailing slash or path).
   - `INSTAGRAM_APP_ID`: the app ID from Meta.
   - `INSTAGRAM_APP_SECRET`: the app secret from Meta. Keep it in Vercel only; never add it to frontend variables or source control.
   - `INSTAGRAM_REDIRECT_URI`: exactly `${APP_URL}/api/instagram/callback`, also registered in the Meta app.
   - `INSTAGRAM_SESSION_SECRET`: a private random value of at least 32 characters.

   Generate the session secret with `openssl rand -base64 48`. Do not paste secrets into chat or commit them.
4. In Meta, enable the Instagram permissions needed by the app and add your account as a tester while the Meta app is in development mode. Instagram Login requires a professional Instagram account.
5. Open the Vercel deployment, sign in, and select **Connect Instagram**.

GitHub Pages is no longer used for deployment because it cannot run the OAuth API functions or securely store the Instagram session. The previous Pages site may remain visible until its settings are changed, but new releases deploy through Vercel.

## Local development

Copy `.env.example` to `.env.local`, set the Meta values, and use the exact local callback URL in the Meta app:

```text
APP_URL=http://localhost:3000
INSTAGRAM_REDIRECT_URI=http://localhost:3000/api/instagram/callback
```

Run `npm install`, then `vercel dev` with the Vercel CLI installed; plain `npm run dev` serves only the Vite frontend and does not run the OAuth API functions. The Instagram app must allow the local callback URL.

## Checks

```bash
npm run lint:types
npm run lint:js
npm run lint:css
npm test
npm run build
```
