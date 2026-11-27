# Krishi Guide

Krishi Guide is a web application foundation for smallholder farmers in Bangladesh, built for the World Problem Solver Track at Hack the Vibe 2026.

## Problem statement

Smallholder farmers often receive generic advice even though planting and fieldwork decisions depend on their soil, water availability, location, and weather.

## Project objectives

- Help farmers compare suitable crops and understand the reasons behind each ranking.
- Use validated weather information to identify risks and guide the timing of farm tasks.
- Connect crop decisions and weather risks to a practical farming plan.
- Explain the farmer's existing results and plans in Bangla through a grounded assistant.

## Tech stack

The foundation uses Next.js App Router, React, JavaScript, Tailwind CSS, ESLint, npm, and Mongoose. MongoDB Atlas is the planned database host. The Tailwind theme lives in `src/app/globals.css` and is loaded through PostCSS.

Development and production builds use Webpack because Turbopack's PostCSS worker failed on the Windows setup used to verify this foundation.

## Installation

Use Node.js 20.19 or newer and npm.

```sh
git clone https://github.com/mahjabin-alif-lamiya/krishi-guide.git
cd krishi-guide
npm ci
npm run dev
```

Open <http://localhost:3000>.

## Environment setup

The landing page, lint, and production build run without credentials. When configuring an integration, copy `.env.example` to `.env.local` and fill in the appropriate values. Keep `.env.local` private.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Connection string required when the server-side connection helper is called |
| `BETTER_AUTH_URL` | App origin, such as `http://localhost:3000` for local development |
| `BETTER_AUTH_SECRET` | Private random secret of at least 32 characters |
| `GOOGLE_CLIENT_ID` | Google OAuth web application client ID |
| `GOOGLE_CLIENT_SECRET` | Private Google OAuth client secret |
| `GEMINI_API_KEY` | API key reserved for the planned assistant |
| `GEMINI_MODEL` | Model identifier reserved for the planned assistant |

Generate a local Better Auth secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. In Google Cloud Console, create a Web application client and add `http://localhost:3000/api/auth/callback/google` to its authorized redirect URIs. Use the deployed app origin for production and register its corresponding callback URI. Restart the app after saving the settings.

Existing users can sign in with their existing password to keep access to their farms, then link Google from the account page using the same email address.

## Development commands

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked dependency versions |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Create the production build |
| `npm start` | Serve the production build |

## Project structure

```text
krishi-guide/
├── .env.example
├── eslint.config.mjs
├── next.config.js
├── postcss.config.mjs
├── scripts/
└── src/
    ├── app/
    │   ├── api/
    │   ├── globals.css
    │   ├── layout.js
    │   └── page.js
    ├── components/
    │   ├── Footer.js
    │   └── Navbar.js
    ├── data/
    ├── lib/
    │   ├── db.js
    │   ├── assistant/
    │   ├── resilient/
    │   ├── rules/
    │   └── weather/
    └── models/
```

## Current development phase

Phase 1 begins with repository setup, a responsive home page, shared layout components, and an on-demand database connection helper. The empty directories reserve the locations defined by the build specification. Models, validation, authentication, authorization, and audit logging are pending, followed by the crop, weather, planner, and assistant workflows. This phase includes no demo data.
