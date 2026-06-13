# Environment Variables Setup

## Local Development

Create `.env.local` in the `frontend/` directory:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8547

# Optional — analytics (client-side PostHog project key)
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

## Production (Vercel)

When deploying to Vercel, set this environment variable in the Vercel dashboard:

**Variable Name:** `NEXT_PUBLIC_API_URL`  
**Value:** `https://api-jj.clannai.com`

Or create `.env.production`:

```bash
NEXT_PUBLIC_API_URL=https://api-jj.clannai.com
```

## Important Notes

1. **Local Development:** Uses `http://localhost:8547` (Vercel dev server port)
2. **Production:** Uses `https://api-jj.clannai.com` (your production API domain)
3. **Vercel Dashboard:** Always set environment variables in Vercel dashboard for production deployments
4. **Next.js:** `NEXT_PUBLIC_*` variables are exposed to the browser, so they're safe for API URLs

## Quick Setup Commands

```bash
# Create local env file
echo "NEXT_PUBLIC_API_URL=http://localhost:8547" > frontend/.env.local

# For production, set in Vercel dashboard:
# Settings → Environment Variables → Add:
# NEXT_PUBLIC_API_URL = https://api-jj.clannai.com
```

