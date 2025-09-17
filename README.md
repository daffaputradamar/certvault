# Firebase Studio

This is a NextJS starter in Firebase Studio.

To get started, take a look at src/app/page.tsx.

# CertVault

Secure client-side encrypted credential vault built with Next.js. Data can be persisted to Neon Postgres via Drizzle ORM, while keeping zero-knowledge encryption.

## Database (Drizzle + Neon)

- Install packages: drizzle-orm, drizzle-kit, tsx, @neondatabase/serverless
- Create `drizzle.config.ts` (already included)
- Define schema in `src/db/schema.ts` (already included)
- Set `DATABASE_URL` in `.env.local`:

```
DATABASE_URL=postgres://user:pass@ep-...pooler.neon.tech/neondb?sslmode=require
```

- Apply schema using Drizzle Kit (choose one):
  - Quick push (dev):
    - npx drizzle-kit push
  - Migrations:
    - npx drizzle-kit generate
    - npx drizzle-kit migrate

Drizzle outputs SQL and snapshots to the `drizzle/` folder.

## Master Password Handling

- The master password never touches the server or database.
- A key is derived in-browser using PBKDF2 (SHA-256, 100k iters) from the master password and a per-user salt.
- The salt and an encrypted verification token are stored locally in the browser (localStorage) to validate the password on unlock.
- All credentials are encrypted client-side with AES-GCM using the derived key. Only ciphertext (data) and IV are sent to the backend.

Cross-device options:
- To unlock on another device, you need the same salt. You can sync the salt by storing it in the database as part of a user profile (still not secret) or exporting/importing it. For true multi-user, introduce authenticated users and store salts server-side per user.
- Never store the master password or the derived key server-side.

## API

- `GET /api/credentials` — list encrypted credentials
- `POST /api/credentials` — add encrypted credential `{ id, iv, data }`
- `DELETE /api/credentials` — delete all
- `GET /api/credentials/:id` — fetch single
- `PUT /api/credentials/:id` — update `{ iv, data }`
- `DELETE /api/credentials/:id` — delete single

## Local/Offline Mode

If `DATABASE_URL` is not set or the network fails, the app falls back to localStorage. Encryption is always client-side.

## Future Enhancements

- User accounts / multi-tenant partitioning (user_id FK)
- Incremental sync & conflict resolution
- Audit log table (writes only)
- Key strengthening (Argon2id via WASM) option
- End-to-end tests with ephemeral Neon branch

## Disclaimer

This is a reference implementation. Perform a full security review before production use.
