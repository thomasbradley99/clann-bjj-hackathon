# Clann — AI BJJ Coaching

Mobile app that analyzes your Brazilian Jiu-Jitsu rolls and lets you have a real-time
voice conversation with an AI coach about what happened on the mat.

> Submitted to the **8x London Mobile App Hackathon** (June 13, 2026).
> This is a public, frontend-only snapshot of a larger production app.

## What it does

- **Upload a roll** — record or upload sparring footage from your phone
- **AI video analysis** — key moments, techniques, and feedback surfaced automatically
- **Talk to an AI coach** — real-time conversational video avatar (powered by [Anam](https://anam.ai))
  that discusses your roll with you, with swappable coaching personas

## Tech stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4**
- **Capacitor 7** — wraps the web app as a native iOS / Android app
- **PWA** — installable from the browser (`next-pwa`)
- **Anam AI SDK** — real-time interactive avatar
- **Google Gemini** (`@google/genai`) — analysis
- **PostHog** — product analytics

## Running locally

```bash
npm install
npm run dev      # http://localhost:3004
```

Copy the environment variables described in [`ENV_SETUP.md`](./ENV_SETUP.md) into
`.env.local` (none are committed to this repo).

## Mobile builds

```bash
npm run cap:add:ios      # generate the native iOS project
npm run cap:ios          # build + open in Xcode
npm run cap:android      # build + open in Android Studio
```

## Notes

This repository contains only the frontend client for the hackathon submission.
The backend, infrastructure, and credentials live in a separate private repo.
