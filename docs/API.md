# Lanchi API

Base URL: `PUBLIC_BASE_URL` (example `http://localhost:4000`).

JSON errors look like `{ "code": "STRING", "message": "..." }`. Validation errors use `code: "VALIDATION_ERROR"` and an `errors` array.

User JWT: 365 days; payload contains `userId` and `tokenVersion`.
Admin JWT: 7 days; signed with `ADMIN_JWT_SECRET`; payload contains `adminId`.

---

## Telegram linking flow

1. **User account**  
   `POST /api/auth/register` returns `telegramLinkUrl`  
   `https://t.me/<TELEGRAM_BOT_USERNAME>?start=u_<token>`  
   Token is single-use and expires in 24 hours.  
   Opening it in Telegram runs `/start u_<token>` and stores `user.telegramChatId`.  
   If the user is not linked, `POST /api/auth/telegram-link` issues a new `u_` URL.

2. **Trusted contact**  
   `POST /api/contacts` and `POST /api/contacts/:id/invite` return `inviteLink`  
   `https://t.me/<TELEGRAM_BOT_USERNAME>?start=c_<token>`  
   `/start c_<token>` sets `TrustedContact.telegramChatId`.

3. **Phone book for Google-found numbers**  
   Someone (or a station officer) opens the bot with `/start` (no payload) and taps **Share my phone number**.  
   The bot upserts `{ phone (normalized to +251...), chatId }` in `TelegramContact`.  
   Nearby police/traffic numbers from Gemini are matched through this collection.

4. **Groups**  
   An admin adds the bot to a group and types `/register`.  
   Then `POST /api/admin/telegram-group-link` `{ phone, chatId }` links that group chat to a phone.

SOS requires `telegramLinked = true` (the **user** has completed step 1).

---

## Test mode

`AppSettings.testMode` defaults to **true**.

When `testMode` is true, every Telegram message meant for police or traffic is sent **only** to the chat linked to `testRecipientPhone` (default `0938532839`, stored/normalized as `+251...`). The message is prefixed with:

`[TEST] would have gone to: <station name> <station phone>`

Nothing is sent to a real station.

When `testMode` is false, messages go to the `TelegramContact` chat for that station phone. If none exists, delivery status is `not_on_telegram` and processing continues.

Trusted-contact messages are **not** redirected by test mode.

---

# User app

## Auth

### POST `/api/auth/register`

Auth: none. Rate limited.

Body:

```json
{ "name": "Ada", "phone": "0911223344", "faydaNumber": "1234567890", "password": "secret1" }
```

Example 201:

```json
{
  "token": "<jwt>",
  "user": {
    "id": "...",
    "name": "Ada",
    "phone": "+251911223344",
    "telegramLinked": false,
    "isBlocked": false,
    "invalidCount": 0,
    "evidenceSaveMode": "manual",
    "autoSendPolice": false,
    "autoSendTraffic": false,
    "autoSendContactIds": []
  },
  "telegramLinkUrl": "https://t.me/bot?start=u_abc"
}
```

Errors: `VALIDATION_ERROR`, `INVALID_PHONE`, `PHONE_TAKEN` (409), `FAYDA_TAKEN` (409).

Fayda is stored encrypted (AES-256-GCM) plus SHA-256 for uniqueness. It is never returned.

### POST `/api/auth/login`

Auth: none. Rate limited.

Body: `{ "phone": "0911223344", "password": "secret1" }`

Example 200: `{ "token": "<jwt>", "user": { ... } }` (same user shape as register, no `telegramLinkUrl`).

Errors: `INVALID_CREDENTIALS` (401), `INVALID_PHONE`, `VALIDATION_ERROR`.

### GET `/api/auth/me`

Auth: user JWT. **Allowed when blocked.**

Example 200: `{ "user": { ..., "telegramLinked": true, "isBlocked": false } }`

Errors: `UNAUTHORIZED` (401).

### POST `/api/auth/telegram-link`

Auth: user JWT. Not allowed when blocked.

Example 200: `{ "telegramLinkUrl": "https://t.me/bot?start=u_..." }`

Errors: `ALREADY_LINKED` (400), `BLOCKED` (403), `UNAUTHORIZED`.

### POST `/api/auth/logout-all`

Auth: user JWT. Not allowed when blocked.

Bumps `tokenVersion` so existing JWTs fail.

Example 200: `{ "ok": true }`

Errors: `UNAUTHORIZED`, `BLOCKED`.

---

## Trusted contacts (max 5)

All require user JWT and fail with `BLOCKED` if the account is blocked.

### POST `/api/contacts`

Body: `{ "name": "Sam", "phone": "0911000000" }` (`phone` optional)

Example 201:

```json
{
  "contact": { "id": "...", "name": "Sam", "phone": "+251911000000", "linked": false },
  "inviteLink": "https://t.me/bot?start=c_..."
}
```

Errors: `CONTACT_LIMIT` (400), `INVALID_PHONE`, `VALIDATION_ERROR`.

### GET `/api/contacts`

Example 200: `{ "contacts": [ { "id": "...", "name": "Sam", "phone": "+251...", "linked": false } ] }`

### POST `/api/contacts/:id/invite`

Example 200: `{ "inviteLink": "https://t.me/bot?start=c_..." }`

Errors: `NOT_FOUND` (404).

### DELETE `/api/contacts/:id`

Example 200: `{ "ok": true }`

Errors: `NOT_FOUND`.

---

## SOS

Rate limited. Requires linked Telegram.

### POST `/api/sos`

Body: `{ "lat": 9.03, "lng": 38.74 }`

In parallel: notify all **linked** trusted contacts (name, phone, Maps link, time) and look up nearest police/traffic via Gemini + Google Search (cached ~2 km, 7 days, 10s timeout). Then notify police/traffic with name, phone, **decrypted Fayda**, Maps link, time, and `{PUBLIC_BASE_URL}/validate/<token>`. Test mode applies to police/traffic only.

Example 201:

```json
{
  "id": "...",
  "occurredAt": "2026-12-04T15:00:00.000Z",
  "validity": "pending",
  "police": { "name": "Bole Police", "phone": "+251911111111", "address": "Bole" },
  "traffic": { "name": "Bole Traffic", "phone": "+251922222222", "address": "Bole" },
  "deliveries": [
    { "type": "contact", "name": "Sam", "status": "sent" },
    { "type": "police", "name": "Bole Police", "status": "sent" },
    { "type": "traffic", "name": "Bole Traffic", "status": "sent" }
  ]
}
```

`status` is `sent` | `failed` | `not_on_telegram` | `not_linked`.

The `police.phone` / `traffic.phone` values are for the client dialer.

Errors: `TELEGRAM_REQUIRED` (403), `BLOCKED`, `UNAUTHORIZED`, `VALIDATION_ERROR`, `RATE_LIMIT`.

### GET `/api/sos/history`

Example 200: `{ "reports": [ { "id": "...", "occurredAt": "...", "validity": "pending", "police": {}, "traffic": {}, "deliveries": [] } ] }`

---

## Validation (no login)

Used by police/traffic who open the Telegram link.

### GET `/validate/:token`

The **only HTML page**: report time and buttons “Report valid” / “Report not valid”.

Errors: 404 HTML if the token is unknown.

### GET `/api/validate/:token`

Example 200: `{ "time": "2026-12-04T15:00:00.000Z", "status": "pending" }`

No personal data.

Errors: `NOT_FOUND`.

### POST `/api/validate/:token`

Body: `{ "valid": true }`

One-time. If `valid` is false, `user.invalidCount += 1`. When `invalidCount >= AppSettings.maxInvalidReports` (default 5), `user.isBlocked = true`.

Example 200: `{ "status": "valid" }`

Errors: `NOT_FOUND`, `ALREADY_VALIDATED` (409), `VALIDATION_ERROR`.

---

## Unblock requests

### POST `/api/unblock-requests`

Auth: user JWT. **Blocked users only** (this path is allowed while blocked).

Body: `{ "message": "I hit the limit because a report was marked by mistake." }`

Example 201: `{ "id": "...", "status": "pending", "message": "..." }`

Errors: `NOT_BLOCKED` (403), `PENDING_REQUEST` (409), `UNAUTHORIZED`.

---

## Evidence

Owner only. Uploads go to Cloudinary `type: authenticated` (recordings use `resource_type: video`). List endpoints return short-lived signed URLs.

Optional body fields `lat`, `lng` (multipart).

If `evidenceSaveMode` is `automatic`, the file is also sent via Telegram to `autoSendContactIds`. If `autoSendPolice` / `autoSendTraffic` are true **and** lat/lng are present, nearest stations are notified with the same lookup and test-mode rule.

### POST `/api/evidence/images`

Auth: user JWT. Multipart field `file`.

Example 201: `{ "id": "...", "kind": "image", "createdAt": "...", "lat": 9.03, "lng": 38.74, "deliveries": [] }`

Errors: `FILE_REQUIRED`, `BLOCKED`.

### POST `/api/evidence/recordings`

Same, `kind: "recording"`.

### GET `/api/evidence/images`

Example 200: `{ "images": [ { "id": "...", "url": "https://...", "createdAt": "...", "lat": null, "lng": null } ] }`

### GET `/api/evidence/recordings`

Example 200: `{ "recordings": [ { "id": "...", "url": "https://...", "createdAt": "...", "lat": null, "lng": null } ] }`

### DELETE `/api/evidence/:id`

Example 200: `{ "ok": true }`

Errors: `NOT_FOUND`.

---

## User settings

### GET `/api/settings`

Example 200:

```json
{
  "evidenceSaveMode": "manual",
  "autoSendPolice": false,
  "autoSendTraffic": false,
  "autoSendContactIds": []
}
```

### PUT `/api/settings`

Body (all optional): `{ "evidenceSaveMode": "automatic", "autoSendPolice": true, "autoSendTraffic": false, "autoSendContactIds": ["..."] }`

`evidenceSaveMode`: `automatic` | `manual`.  
`autoSendPolice` / `autoSendTraffic` default false.  
`autoSendContactIds` default `[]`.

Example 200: `{ "user": { ... } }`

Errors: `INVALID_CONTACTS`, `VALIDATION_ERROR`, `BLOCKED`.

---

## Professionals (AI)

### POST `/api/professionals/search`

Body: `{ "query": "Bole", "language": "amharic" }` (`query` and `language` optional).

`language` accepts exactly `"amharic"` or `"english"` and defaults to `"english"` when omitted. The response echoes the selected language. Names, phone numbers, and source URLs remain as found; descriptive address/sub-city fields are requested in the selected language.

Gemini + Google Search, 24h cache. Free-tier limits: stale cache or `AI_BUSY` / `AI_UNAVAILABLE`.

Example 200:

```json
{
  "language": "amharic",
  "professionals": [
    {
      "name": "Dr Example",
      "type": "psychologist",
      "phone": "+251911223344",
      "address": "...",
      "subCity": "Bole",
      "sourceUrl": "https://..."
    }
  ]
}
```

---

## Support chat (AI)

### POST `/api/chat`

Body: `{ "message": "I feel ashamed", "sessionId": "optional", "language": "amharic" }`

`language` is optional, accepts exactly `"amharic"` or `"english"`, and defaults to `"english"`. It controls the language requested for the reply, and the response echoes the selected value.

History is stored per session. Replies use admin-uploaded research papers in the system prompt.

Example 200: `{ "sessionId": "...", "reply": "...", "language": "amharic" }`

Errors: `VALIDATION_ERROR` for an unsupported language or invalid request; `AI_BUSY` (429), `AI_UNAVAILABLE` (503). The local fallback chat reply is also available in both supported languages.

---

## Questionnaires (AI)

Generated from stored research papers (fallback text if none). Cached by module, question count, and language. Wording is original; structure follows common risk-category / true-false myth quizzes. For both endpoints, pass the optional `language` query parameter (`amharic` or `english`); it defaults to `english`. Generated question text follows the selected language. The response echoes the selected language. If AI generation fails, built-in English and Amharic fallback questions are returned in the requested language.

### GET `/api/questionnaire/risk`

Query: `?language=amharic` (optional; allowed values `amharic` or `english`).

Length = `AppSettings.aiQuestionCount` (default 12) across 7 categories: Coercive Control, Physical Abuse, Emotional and Psychological Abuse, Financial Abuse, Sexual Abuse, Digital and Stalking Behavior, Isolation. Category values remain in English; question and explanatory text are generated in the selected language.

Example 200:

```json
{
  "language": "amharic",
  "questions": [
    {
      "id": "r1",
      "category": "Coercive Control",
      "question": "...",
      "understandThisQuestion": "..."
    }
  ]
}
```

### GET `/api/questionnaire/myths`

Query: `?language=amharic` (optional; allowed values `amharic` or `english`).

Length = `AppSettings.mythQuizCount` (default 10). Statement and explanation are generated in the selected language; `answer` remains a boolean.

Example 200:

```json
{
  "language": "amharic",
  "questions": [
    {
      "id": "m1",
      "statement": "...",
      "answer": false,
      "explanation": "..."
    }
  ]
}
```

---

## Driver reports

Plate numbers are stored uppercase with spaces and dashes removed.

New reports are `approved` immediately when `driverReportsAutoPublish` is true (default), otherwise `pending`.

### POST `/api/driver-reports`

Body: `{ "platform": "ride", "plateNumber": "AA-12345", "driverName": "X", "description": "..." }`

`platform`: `ride` | `yango` | `feres` | `other`.

Example 201: `{ "id": "...", "platform": "ride", "plateNumber": "AA12345", "driverName": "X", "description": "...", "status": "approved" }`

### GET `/api/driver-reports/search?plate=AA12345`

Returns reports with status `approved` only.

Example 200: `{ "reports": [ { "id": "...", "platform": "ride", "plateNumber": "AA12345", "driverName": "X", "description": "...", "createdAt": "..." } ] }`

Errors: `PLATE_REQUIRED` (400).

---

## Blocked users

Middleware allows **only**:

- `GET /api/auth/me`
- `POST /api/unblock-requests`

Every other authenticated user route returns **403** `{ "code": "BLOCKED", "message": "Account is blocked" }`.

---

# Admin app

Separate JWT. First admin is created from `FIRST_ADMIN_EMAIL` / `FIRST_ADMIN_PASSWORD` if none exist.

### POST `/api/admin/login`

Auth: none. Rate limited.

Body: `{ "email": "admin@lanchi.local", "password": "ChangeMeAdmin1" }`

Example 200: `{ "token": "<admin jwt>" }`

Errors: `INVALID_CREDENTIALS` (401).

### PUT `/api/admin/password`

Auth: admin JWT.

Body: `{ "currentPassword": "...", "newPassword": "newpass1" }`

Example 200: `{ "ok": true }`

Errors: `INVALID_CREDENTIALS`, `UNAUTHORIZED`.

### GET `/api/admin/settings`

Example 200:

```json
{
  "maxInvalidReports": 5,
  "aiQuestionCount": 12,
  "mythQuizCount": 10,
  "driverReportsAutoPublish": true,
  "testMode": true,
  "testRecipientPhone": "0938532839",
  "fallbackPolicePhone": "",
  "fallbackTrafficPhone": ""
}
```

### PUT `/api/admin/settings`

Auth: admin JWT. Any subset of the fields above. Phone values are normalized to `+251...`. Cache (30s) is cleared on update.

Example 200: same shape as GET.

Errors: `VALIDATION_ERROR`, `INVALID_PHONE`.

### GET `/api/admin/users`

Example 200: `{ "users": [ { "id": "...", "name": "...", "phone": "+251...", "telegramLinked": false, "isBlocked": false, "invalidCount": 0, "createdAt": "..." } ] }`

No password hashes or Fayda numbers.

### PUT `/api/admin/users/:id/block`

Example 200: `{ "id": "...", "isBlocked": true }`

Errors: `NOT_FOUND`.

### PUT `/api/admin/users/:id/unblock`

Sets `isBlocked=false`, `invalidCount=0`.

Example 200: `{ "id": "...", "isBlocked": false, "invalidCount": 0 }`

### GET `/api/admin/unblock-requests`

Example 200: `{ "requests": [ { "id": "...", "message": "...", "status": "pending", "user": {}, "createdAt": "..." } ] }`

### PUT `/api/admin/unblock-requests/:id`

Body: `{ "action": "approve" }` or `{ "action": "reject" }`

Approve: user unblocked, `invalidCount` reset.

Example 200: `{ "id": "...", "status": "approved" }`

Errors: `NOT_FOUND`, `ALREADY_DECIDED` (409).

### GET `/api/admin/sos-reports`

Example 200:

```json
{
  "reports": [
    {
      "id": "...",
      "user": { "name": "...", "phone": "+251..." },
      "time": "...",
      "validity": "invalid",
      "deliveries": [ { "type": "police", "name": "...", "phone": "...", "status": "sent" } ],
      "police": {},
      "traffic": {}
    }
  ]
}
```

Validity answers are visible here (`pending` | `valid` | `invalid`).

### POST `/api/admin/papers`

JSON `{ "title": "Paper", "text": "..." }` **or** multipart `file` (PDF parsed with pdf-parse) plus optional `title`.

Example 201: `{ "id": "...", "title": "Paper", "createdAt": "..." }`

Errors: `TEXT_REQUIRED`.

### GET `/api/admin/papers`

Example 200: `{ "papers": [ { "id": "...", "title": "...", "text": "...", "createdAt": "..." } ] }`

### DELETE `/api/admin/papers/:id`

Example 200: `{ "ok": true }`

Errors: `NOT_FOUND`.

### POST `/api/admin/questionnaires/regenerate`

Body: `{ "module": "risk" }` or `{ "module": "myths" }`

Rebuilds from current papers and current count settings.

Example 200: `{ "module": "risk", "questions": [ ... ] }`

### GET `/api/admin/driver-reports`

Example 200: `{ "reports": [ { "id": "...", "platform": "ride", "plateNumber": "AA12345", "driverName": "...", "description": "...", "status": "pending", "createdAt": "..." } ] }`

### PUT `/api/admin/driver-reports/:id`

Body: `{ "status": "approved" }` (`approved` | `rejected` | `pending`)

Example 200: `{ "id": "...", "status": "approved" }`

### POST `/api/admin/telegram-group-link`

Body: `{ "phone": "0111111111", "chatId": "-100123" }`

Example 200: `{ "phone": "+251111111111", "chatId": "-100123", "isGroup": true }`

---

## Nearby lookup (internal)

`findNearbyServices(lat, lng)` asks Gemini with Google Search grounding for nearest police and traffic offices in Ethiopia. JSON is Zod-validated; phones normalized to `+251`. On failure or null numbers, `fallbackPolicePhone` / `fallbackTrafficPhone` from settings are used.

---

# Full original implementation brief

This section records the complete scope and acceptance requirements from the original build brief. It is a specification reference, not a claim that every requirement is implemented or that the full test suite passes.

## Product and technical scope

- The original backend brief was REST API only; the project now also includes a responsive web client under `web/` for the user app and the admin app at `/admin`. No mobile frontend is included.
- The frontend owns language selection and localization. For AI-powered requests, it can send `language: "amharic"` or `language: "english"` so generated responses follow the selected language. Omitting the field/query parameter defaults to English.
- The frontend UI is in English. Only Mekta chat and the questionnaires/myths quiz expose Amharic; the quiz includes an in-page language toggle. Other frontend screens remain English.
- Keep the prototype practical and limited to the features in this document.
- Stack: Node.js, Express, strict TypeScript, MongoDB/Mongoose, Zod, Multer memory storage, Cloudinary, JWT, bcrypt, grammY with Telegram long polling, and Gemini through `@google/genai` on the free tier.
- Keep code under `src/{config,models,routes,controllers,services,middleware,bot,utils}`; use a central error handler, Helmet, CORS, and rate limiting for authentication and SOS.
- `.env` contains technical values and secrets only: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `ADMIN_JWT_SECRET`, `ENCRYPTION_KEY`, `CLOUDINARY_*`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `PUBLIC_BASE_URL`, `FIRST_ADMIN_EMAIL`, and `FIRST_ADMIN_PASSWORD`. Admin-adjustable product settings belong in the database, not `.env`; their defaults are defined in code.
- Use `.env.example` as a placeholder template. Never put live credentials in documentation or commit `.env`. See [README.md](../README.md) for variable descriptions and setup steps.

## AppSettings singleton

Admin settings are stored in the `AppSettings` singleton, editable through `GET/PUT /api/admin/settings`, cached for 30 seconds, and the cache is cleared when settings are updated.

| Setting | Type and allowed values | Default |
| --- | --- | --- |
| `maxInvalidReports` | Integer, 1–100 | `5` |
| `aiQuestionCount` | Integer, 1–20 | `12` |
| `mythQuizCount` | Integer, 1–20 | `10` |
| `driverReportsAutoPublish` | Boolean | `true` |
| `testMode` | Boolean | `true` |
| `testRecipientPhone` | Phone string; Ethiopian phone numbers are normalized to `+251...` | `0938532839` |
| `fallbackPolicePhone` | String | Empty string |
| `fallbackTrafficPhone` | String | Empty string |

## Telegram bot contract

- Start the bot with the server using long polling.
- `/start` with no payload asks the person to tap a “Share my phone number” button. On contact sharing, upsert `{ phone (normalized), chatId }` in `TelegramContact`.
- `/start u_<token>` links a user chat; `/start c_<token>` links a trusted contact. Tokens are random, single-use, and expire after 24 hours. Reply with a short confirmation after linking.
- An admin may add the bot to a group, issue `/register` in that group, and associate that group chat with a phone through `POST /api/admin/telegram-group-link`.
- Build links as `https://t.me/<TELEGRAM_BOT_USERNAME>?start=<prefix>_<token>`.
- Use a shared `sendTelegram(chatId, text|file)` helper for bot delivery. It reports `sent` or `failed`; report-level recipient statuses also include `not_on_telegram` and `not_linked` where applicable.

## User account, access, and privacy rules

- Registration accepts `{ name, phone, faydaNumber, password }`. Phone numbers are unique. Encrypt Fayda using AES-256-GCM and store a SHA-256 digest for uniqueness.
- Login accepts `{ phone, password }`. `GET /api/auth/me` reports `telegramLinked` and `isBlocked`. Telegram linking issues a fresh link only when the account is not already linked. Logout-all increments `tokenVersion`.
- User JWTs last 365 days and contain `userId` and `tokenVersion`; reject tokens with an obsolete version so a normal user does not need to re-login during that period.
- SOS is available only after the user has linked Telegram.
- A blocked user may access only `GET /api/auth/me` and `POST /api/unblock-requests`. Other user routes return `403` with `{ "code": "BLOCKED" }`.
- Do not log phone numbers, Fayda numbers, Telegram chat IDs, or file URLs. Never return password hashes or Fayda numbers in API JSON. Fayda is included only in police/traffic Telegram messages. Evidence is visible only to its owner.
- Validate inputs with Zod. JSON errors use `{ "code": "STRING", "message": "..." }`; validation errors use `VALIDATION_ERROR` and an `errors` array.

## Route authentication reference

All user routes not explicitly marked public require a user JWT in the `Authorization` header. All admin routes except admin login require an admin JWT in the `Authorization` header. The blocked-user restriction above applies to authenticated user routes.

| Method and path | Authentication |
| --- | --- |
| `POST /api/auth/register` | Public; rate limited |
| `POST /api/auth/login` | Public; rate limited |
| `GET /api/auth/me` | User JWT; allowed while blocked |
| `POST /api/auth/telegram-link` | User JWT; blocked accounts rejected |
| `POST /api/auth/logout-all` | User JWT; blocked accounts rejected |
| `POST /api/contacts` | User JWT; blocked accounts rejected |
| `GET /api/contacts` | User JWT; blocked accounts rejected |
| `POST /api/contacts/:id/invite` | User JWT; blocked accounts rejected |
| `DELETE /api/contacts/:id` | User JWT; blocked accounts rejected |
| `POST /api/sos` | User JWT, linked Telegram required; rate limited |
| `GET /api/sos/history` | User JWT; own reports only |
| `GET /validate/:token` | Public; returns the sole HTML page |
| `GET /api/validate/:token` | Public; no personal data |
| `POST /api/validate/:token` | Public; one-time validation |
| `POST /api/unblock-requests` | User JWT; blocked accounts only |
| `POST /api/evidence/images` | User JWT; blocked accounts rejected |
| `POST /api/evidence/recordings` | User JWT; blocked accounts rejected |
| `GET /api/evidence/images` | User JWT; owner only; blocked accounts rejected |
| `GET /api/evidence/recordings` | User JWT; owner only; blocked accounts rejected |
| `DELETE /api/evidence/:id` | User JWT; owner only; blocked accounts rejected |
| `GET /api/settings` | User JWT; blocked accounts rejected |
| `PUT /api/settings` | User JWT; blocked accounts rejected |
| `POST /api/professionals/search` | User JWT; blocked accounts rejected |
| `POST /api/chat` | User JWT; blocked accounts rejected |
| `GET /api/questionnaire/risk` | User JWT; blocked accounts rejected |
| `GET /api/questionnaire/myths` | User JWT; blocked accounts rejected |
| `POST /api/driver-reports` | User JWT; blocked accounts rejected |
| `GET /api/driver-reports/search` | User JWT; blocked accounts rejected |
| `POST /api/admin/login` | Public; rate limited |
| `PUT /api/admin/password` | Admin JWT |
| `GET /api/admin/settings` | Admin JWT |
| `PUT /api/admin/settings` | Admin JWT |
| `GET /api/admin/users` | Admin JWT |
| `PUT /api/admin/users/:id/block` | Admin JWT |
| `PUT /api/admin/users/:id/unblock` | Admin JWT |
| `GET /api/admin/unblock-requests` | Admin JWT |
| `PUT /api/admin/unblock-requests/:id` | Admin JWT |
| `GET /api/admin/sos-reports` | Admin JWT |
| `POST /api/admin/papers` | Admin JWT |
| `GET /api/admin/papers` | Admin JWT |
| `DELETE /api/admin/papers/:id` | Admin JWT |
| `POST /api/admin/questionnaires/regenerate` | Admin JWT |
| `GET /api/admin/driver-reports` | Admin JWT |
| `PUT /api/admin/driver-reports/:id` | Admin JWT |
| `POST /api/admin/telegram-group-link` | Admin JWT |

Request bodies and successful response examples are documented with each route above. Endpoints without a body are bodyless unless a query string or multipart input is specified in that route's entry. The following shared errors also apply to the corresponding routes; endpoint-specific errors are listed inline.

| Error | HTTP status | Applies to |
| --- | --- | --- |
| `UNAUTHORIZED` | 401 | Any route requiring a user or admin JWT when it is missing, invalid, expired, or revoked |
| `BLOCKED` | 403 | Authenticated user routes other than `GET /api/auth/me` and `POST /api/unblock-requests` |
| `VALIDATION_ERROR` | 400 | Routes whose body, query, or input schema validation fails; includes an `errors` array |
| `RATE_LIMIT` | 429 | Rate-limited user/admin login or registration and SOS requests |
| `UPLOAD_ERROR` | 400 | Multipart upload parsing failures |
| `INTERNAL` | 500 | Unexpected server errors |

Additional resource-specific errors:

| Route(s) | Additional errors |
| --- | --- |
| `POST /api/contacts` | `CONTACT_LIMIT`, `INVALID_PHONE` |
| `POST /api/contacts/:id/invite`, `DELETE /api/contacts/:id` | `NOT_FOUND` |
| `POST /api/sos` | `TELEGRAM_REQUIRED` |
| `GET /validate/:token`, `/api/validate/:token` | Unknown/expired token; the HTML route returns an HTML 404, JSON routes return `NOT_FOUND` |
| `POST /api/validate/:token` | `NOT_FOUND`, `ALREADY_VALIDATED` |
| `POST /api/unblock-requests` | `NOT_BLOCKED`, `PENDING_REQUEST` |
| `POST /api/evidence/images`, `POST /api/evidence/recordings` | `FILE_REQUIRED`, `UPLOAD_ERROR` |
| `DELETE /api/evidence/:id` | `NOT_FOUND` |
| `PUT /api/settings` | `INVALID_CONTACTS` |
| `POST /api/professionals/search`, `/api/chat`, questionnaire GET routes, questionnaire regeneration | `AI_BUSY`, `AI_UNAVAILABLE` when the AI provider cannot serve the request and no suitable cached result is available |
| `GET /api/driver-reports/search` | `PLATE_REQUIRED` |
| `POST /api/admin/login` | `INVALID_CREDENTIALS` |
| `PUT /api/admin/password` | `INVALID_CREDENTIALS` |
| `PUT /api/admin/settings`, `POST /api/admin/telegram-group-link` | `INVALID_PHONE` where an invalid Ethiopian phone is supplied |
| `PUT /api/admin/users/:id/block`, `PUT /api/admin/users/:id/unblock`, `PUT /api/admin/driver-reports/:id`, `DELETE /api/admin/papers/:id` | `NOT_FOUND` |
| `PUT /api/admin/unblock-requests/:id` | `NOT_FOUND`, `ALREADY_DECIDED` |
| `POST /api/admin/papers` | `TEXT_REQUIRED`, `UPLOAD_ERROR` |

## Police and traffic lookup and SOS delivery rules

- `findNearbyServices(lat, lng)` returns `{ police: { name, phone, address }, traffic: { name, phone, address } }`.
- Use Gemini with Google Search grounding to find the nearest police station and traffic police office to the coordinates in Ethiopia. Use phone numbers only when found on real pages; never invent a number and use `null` when unknown. Validate the response with Zod and normalize Ethiopian phones to `+251...`.
- Cache results by coordinates rounded to approximately 2 km for 7 days and apply a 10-second timeout. On failure or a missing number, use the corresponding fallback phone from `AppSettings`.
- Resolve station phone numbers to chat IDs through `TelegramContact`.
- In test mode, every police/traffic message goes only to the chat linked to `testRecipientPhone`, prefixed `[TEST] would have gone to: <name> <phone>`. Do not send these messages to real stations. Outside test mode, send to the matched station chat; if there is no match, record `not_on_telegram` and continue.
- For SOS, notify all linked trusted contacts and perform the nearby lookup in parallel. Contact messages contain name, phone, Google Maps link, and time. Police/traffic messages contain the user's name, phone, decrypted Fayda number, Maps link, time, and `{PUBLIC_BASE_URL}/validate/<token>`.
- Save an `SOSReport` with per-recipient delivery status (`sent`, `failed`, `not_on_telegram`, or `not_linked`) and initial validity `pending`. Return discovered police/traffic phone numbers for the client dialer. `GET /api/sos/history` returns only the authenticated user's reports.

## Validation and unblock behavior

- `/validate/:token` is the only HTML response: a small self-contained page showing the report time and “Report valid” / “Report not valid” buttons.
- The public validation JSON endpoint returns only report time and status, never personal data. Validation is one-time.
- A not-valid answer increments the user's `invalidCount`; when it reaches `maxInvalidReports`, block the user. Admin SOS reports expose the validation answer.
- Blocked users can submit an unblock request explaining why the limit was reached. Admins list requests and approve (unblock and reset `invalidCount`) or reject them.

## Evidence and personal settings

- Upload images using multipart field `file` and recordings as audio, with optional `lat` and `lng`. Upload to Cloudinary with `type: authenticated`; recordings use `resource_type: video`. Save uploads only in the uploading user's media collection.
- Owner-only list endpoints return short-lived signed URLs. Owner-only delete endpoint removes evidence.
- User settings are `{ evidenceSaveMode: "automatic"|"manual", autoSendPolice: boolean, autoSendTraffic: boolean, autoSendContactIds: string[] }`; defaults are `manual`, `false`, `false`, and `[]`.
- Manual mode only saves the file. Automatic mode saves it and sends it through Telegram to selected trusted contacts. If enabled and coordinates are present, also notify nearest police/traffic using the same lookup and test-mode rules. Return delivery status per recipient.

## AI features

- **Professionals:** `POST /api/professionals/search` accepts optional `{ query }`. Use Gemini with Google Search grounding to find psychologists and psychiatrists in Addis Ababa, prioritizing recent sources and requiring a real-page phone number. Return validated objects `{ name, type, phone, address, subCity, sourceUrl }`; never invent a number and omit uncertain results. Cache for 24 hours. On free-tier rate limits, use cached results or return a friendly `AI_BUSY` / `AI_UNAVAILABLE` error.
- **Support chat:** `POST /api/chat` accepts `{ message, sessionId? }` and stores history per session. Use admin-uploaded research text in the system context. Replies should be warm, non-judgmental, short, simple, and in the user's language; address guilt, shame, and stigma gently; never blame, diagnose, or present the bot as a therapist. For immediate danger or self-harm, tell the user to use SOS or call emergency numbers.
- **Language selection:** AI endpoints accept the frontend's optional language selection: `language: "amharic"` or `language: "english"` in request bodies, or `?language=amharic|english` on questionnaire GET requests. Unsupported values return `VALIDATION_ERROR`; omitted values use English. The response includes the selected language so the frontend can confirm which localization it requested.
- **Web frontend:** React, TypeScript, Vite, React Router, Tailwind CSS, and Framer Motion. Sources are under `web/`; start with `npm run dev:web` and build with `npm run build:web`. Vite proxies `/api` and `/validate` to the local API at `http://localhost:4000`; set `VITE_API_BASE_URL` for another API origin. The app persists only user/admin authentication tokens in local storage; profile and feature data stay in memory.
- **Questionnaires:** Generate both modules with Gemini from stored research text, validate with Zod, store results in MongoDB, and cache per requested count. Use fallback text if there are no papers. Risk questions use the seven categories listed in the endpoint section and each includes a short explanation for recognizing subtle warning signs. Myth questions are true/false and challenge misconceptions such as substance use or a victim's behavior causing abuse, or abuse being only physical. Generate original wording; use the following references for structure only and do not copy their wording:
  - https://www.hestia.org/blog/questionnaire-family-or-friend-at-risk
  - https://cs.bright-sky.org/en/friend-or-family-at-risk
  - https://us.bright-sky.org/en/dispelling-myths
- Admin regeneration rebuilds the selected `risk` or `myths` module from current papers and current count settings.

## Driver reports and admin operations

- Users submit `{ platform, plateNumber, driverName, description }`, where platform is `ride`, `yango`, `feres`, or `other`. Normalize plates to uppercase and remove spaces and dashes.
- New reports are `approved` immediately when `driverReportsAutoPublish` is true; otherwise they are `pending`. User search returns approved reports only. Admins can list all reports and set status to `approved`, `rejected`, or `pending`.
- Use a separate admin JWT. Create the initial admin from `FIRST_ADMIN_EMAIL` / `FIRST_ADMIN_PASSWORD` only when there is no admin account. Admin operations include password change, settings, user block/unblock, unblock request decisions, SOS report review, paper upload/list/delete, questionnaire regeneration, driver report moderation, and Telegram group-to-phone mapping.
- Admin paper uploads accept PDF (extract text using `pdf-parse`) or pasted text.

## Documentation and verification acceptance criteria

- Keep this API reference organized around the user app and admin app and document every route's method, path, authentication, request input, example success response, and error codes. Include Telegram linking and test-mode behavior.
- Jest, Supertest, and `mongodb-memory-server` tests are expected for every endpoint, covering a success path and at least one failure path. Mock Cloudinary, Gemini, and Telegram sends.
- Specifically test blocked-user route restrictions, test-mode police/traffic redirection, invalid-report blocking, and `driverReportsAutoPublish` both enabled and disabled.
- Verify that supported AI language values are accepted, unsupported values are rejected, and language-specific output/cache behavior does not leak one language's generated questionnaire or professional search result into the other.
- Provide `.env.example`, setup/run instructions in the README, and a seed script.
- Original implementation order: (1) setup and auth; (2) bot and linking; (3) contacts; (4) nearby lookup, SOS, validation, and unblock; (5) evidence; (6) admin settings and endpoints; (7) chat, professionals, and questionnaires; (8) driver reports; (9) documentation and tests.
