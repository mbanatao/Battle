# Setup

## Supabase

1. Create a new Supabase project.
2. Apply every file in `supabase/migrations` in filename order.
3. Create the first office user in Auth.
4. Replace the email placeholder in `supabase/seed.sql` and execute it.
5. Enroll the initial administrator in MFA before granting production access.
6. Verify that the `matter-documents` bucket is private.

## Local environment

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_FIRM_SLUG`
- `NEXT_PUBLIC_SITE_URL`
- `SUPABASE_SECRET_KEY`
- `PUBLIC_FORM_RATE_LIMIT_SECRET`

`SUPABASE_SECRET_KEY` is server-only and is used by the inquiry route to call the narrowly granted submission function. `SUPABASE_SERVICE_ROLE_KEY` remains a supported legacy fallback. Never add either value to a `NEXT_PUBLIC_*` variable.

`PUBLIC_FORM_RATE_LIMIT_SECRET` must contain at least 32 random characters and must be different in development, preview and production. Generate a value with an approved secret-management tool, store it only in the local/Vercel secret store and rotate it if exposed. Rotation starts fresh rate-limit buckets because stored keys are HMACs, not raw client addresses.

The inquiry route has a fail-safe for a missing or accidentally weak dedicated rate-limit secret: it derives a domain-separated HMAC key from the existing server-only Supabase service-role credential. This prevents public inquiry intake from failing open or becoming unavailable while the dedicated secret is corrected. The fallback is not a substitute for configuring and rotating `PUBLIC_FORM_RATE_LIMIT_SECRET`.

## Vercel

Import the GitHub repository into Vercel and configure the same environment values for Development, Preview, and Production as appropriate. Mark `SUPABASE_SECRET_KEY` and `PUBLIC_FORM_RATE_LIMIT_SECRET` as sensitive server-only values. Environment changes require a new deployment.

## Auth URLs

Add the production and preview callback URLs in Supabase Auth settings:

- `https://YOUR_DOMAIN/auth/callback`
- Approved Vercel preview patterns, if previews require authentication testing

Do not enable ISR or shared caching for authenticated pages.


## Local test stack

Install dependencies and the Playwright browser:

```bash
npm ci
npm run test:e2e:install
```

Run application-level gates:

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run build
```

RLS/database tests require Docker and the Supabase local stack:

```bash
npm run supabase:start
npm run test:rls
npm run supabase:stop
```

The pgtap fixtures are synthetic. Never import a production dump or live client records into the local test stack.
