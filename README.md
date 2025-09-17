# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

# CertVault

Secure client-side encrypted credential vault built with Next.js, now with optional Neon Postgres persistence.

## Features

- Client-side AES-GCM encryption derived from master password (zero-knowledge server)
- Local fallback (localStorage) for offline use
- Optional cloud persistence via Neon Postgres (stores only encrypted blobs + IV)
- Strong password generator (flow)

## Neon Integration

1. Create a Neon project and database.
2. Copy the connection string (include `?sslmode=require`). Example:
   `postgres://user:password@ep-...pooler.neon.tech/neondb?sslmode=require`
3. Create a `.env.local` file in the project root:

```
NEON_DATABASE_URL=postgres://user:password@ep-...pooler.neon.tech/neondb?sslmode=require
```

4. On first API call the table is created automatically:

```sql
CREATE TABLE IF NOT EXISTS credentials (
  id TEXT PRIMARY KEY,
  iv TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

All fields (`iv`, `data`) are opaque base64 values produced client-side. The server never sees plaintext credentials or master password.

## Running Locally

Install deps and start dev server:

```
npm install
npm run dev
```

If `NEON_DATABASE_URL` is omitted, the app will still function using only localStorage.

## Security Model

- Master password never leaves the browser
- PBKDF2 (100k iterations, SHA-256) -> 256-bit AES-GCM key
- Each credential encrypted individually with random 96-bit IV
- Verification token stored encrypted to validate password on unlock
- Remote sync currently replaces full credential set (future optimization: diff uploads)

## API Routes

- `GET /api/credentials` – list encrypted credentials
- `POST /api/credentials` – add encrypted credential { id, iv, data }
- `DELETE /api/credentials` – delete all (dev/reset)
- `GET /api/credentials/:id` – fetch single
- `PUT /api/credentials/:id` – update { iv, data }
- `DELETE /api/credentials/:id` – delete single

## Future Enhancements

- User accounts / multi-tenant partitioning (user_id FK)
- Incremental sync & conflict resolution
- Audit log table (writes only)
- Key strengthening (Argon2id via WASM) option
- End-to-end tests with ephemeral Neon branch

## Disclaimer

This is a reference implementation. Perform a full security review before production use.
