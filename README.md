# Lanchi API

Lanchy Safe is a responsive web app and REST API for a one-day hackathon prototype that helps prevent gender-based violence in Ethiopia. The web client is under `web/`; the API is built for the user app and admin web app.

## Stack

Web: React, TypeScript, Vite, React Router, Tailwind CSS, Framer Motion. API: Node.js, Express, TypeScript (strict), MongoDB + Mongoose, Zod, Multer (memory), Cloudinary, JWT, bcrypt, grammY (Telegram long polling), Google Gemini (`@google/genai`).

## Setup

1. Copy environment file and fill in secrets:

   ```bash
   copy .env.example .env
   ```

   On macOS/Linux use `cp .env.example .env`.

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start MongoDB locally (or set `MONGODB_URI` to a hosted cluster).

4. Seed the first admin, default `AppSettings`, a demo user, and a test Telegram mapping:

   ```bash
   npm run seed
   ```

5. Run the API (also starts the Telegram bot when `TELEGRAM_BOT_TOKEN` is set):

   ```bash
   npm run dev
   ```

   Production-style:

   ```bash
   npm run build
   npm start
   ```

6. Run the web app in a second terminal:

   ```bash
   npm run dev:web
   ```

   The Vite app is served at `http://127.0.0.1:5173` and proxies `/api` requests to the API at `http://localhost:4000`. For a deployed API, set `VITE_API_BASE_URL` before starting/building the web app.

7. Create a production web build:

   ```bash
   npm run build:web
   ```

   The built static app is written to `dist-web/`. The React app source and Vite configuration live in `web/`; the existing Express API remains in `src/`.

The web app is English-first. Mekta chat and the questionnaire/quiz offer Amharic as an additional language; other screens stay in English. Only authentication tokens are stored in browser local storage.

## Tests

```bash
npm test
```

Tests use `mongodb-memory-server` and mock Cloudinary, Gemini, and Telegram sends.

## Configuration

`.env` holds **only** secrets and technical values (`PORT`, `MONGODB_URI`, JWT secrets, `ENCRYPTION_KEY`, Cloudinary, Telegram, Gemini, `PUBLIC_BASE_URL`, first-admin credentials).

Everything an admin might change (test mode, invalid-report limit, questionnaire lengths, fallback phones, driver auto-publish) lives in the `AppSettings` singleton and is edited with `GET/PUT /api/admin/settings`.

On first boot, if no admin exists, one is created from `FIRST_ADMIN_EMAIL` and `FIRST_ADMIN_PASSWORD`.

| Variable | Purpose |
| --- | --- |
| `PORT` | API listening port. |
| `MONGODB_URI` | MongoDB connection string. |
| `JWT_SECRET`, `ADMIN_JWT_SECRET` | Separate signing secrets for user and admin tokens. |
| `ENCRYPTION_KEY` | Secret used to encrypt Fayda numbers; keep it stable or stored values cannot be decrypted. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary credentials. |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME` | Bot credentials; the username is used to create Telegram deep links (with or without `@`). |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini credentials and model ID. `gemini-flash-latest` is the example model. |
| `PUBLIC_BASE_URL` | Public API origin used in generated validation links. |
| `FIRST_ADMIN_EMAIL`, `FIRST_ADMIN_PASSWORD` | Initial admin login, used only when no admin account exists. |

Keep `.env` local and never commit or share it. Start from `.env.example`, replace every placeholder, and use unique randomly generated JWT and encryption secrets in each deployment. The sample `.env.example` contains no live credentials.

## Docs

See [docs/API.md](docs/API.md) for every user and admin endpoint, Telegram linking, and test-mode behaviour.

## Safety notes

Phone numbers, Fayda numbers, chat IDs, and file URLs are never written to logs. Fayda numbers are stored with AES-256-GCM and are **never** returned in API JSON. They are included only in Telegram messages to police/traffic.
