# RAK3XH AI rate limiter (Cloudflare Workers Free)

A Cloudflare Worker with a SQLite-backed Durable Object that enforces the
assistant's shared limits across all Vercel serverless instances:

| Scope | Limit | Notes |
|---|---|---|
| Per IP (keyed hash; IPv6 grouped by /64) | 5 per 10 min, 20 per UTC day | the real per-visitor bound |
| Per session | 15 total | user-experience limit (sessions expire after 30 min) |
| Global | 8 requests and 6,400 tokens per minute; 35 requests and 160,000 tokens per UTC day | 80% of the Groq free plan; 35/day is the owner's 40/day cap reduced by the token budget |
| Per request | ≤ 4,500 reserved tokens | worst case: prompt + full completion allowance |

Every request from Vercel is signed (HMAC-SHA256 with `LIMITER_SECRET`),
timestamped (±60 s) and carries a one-time nonce. Unsigned, stale or
replayed requests get 401; misconfiguration or storage errors get 503. The
Vercel side treats anything except an explicit "allowed" as **do not call
the model** (fail closed).

## Free plan only

Use a Cloudflare account on **Workers Free with no payment method**. On the
Free plan, exceeding a daily allowance makes requests fail with an error;
it is never billed. Do not upgrade to Workers Paid for this project.

## Deploy (done by the owner, not automated)

```bash
cd cloudflare/limiter
npm ci
npx wrangler login                       # opens a browser; uses your Cloudflare account
npx wrangler secret put LIMITER_SECRET   # paste a NEW 64-hex-char secret; never commit it
npx wrangler deploy
```

Then set the same secret as `AI_LIMITER_SECRET` in Vercel and the Worker's
`https://…workers.dev` URL as `AI_LIMITER_URL`.

**Kill switch:** set the variable `LIMITER_ENABLED` to anything other than
`true` (Cloudflare dashboard → Worker → Settings → Variables). All requests
are then denied, without a code change.

## Local development and tests (offline, no account needed)

```bash
cd cloudflare/limiter
node -e "require('fs').writeFileSync('.dev.vars','LIMITER_SECRET=\"'+require('crypto').randomBytes(32).toString('hex')+'\"\n')"
npm run types        # generates worker-configuration.d.ts (git-ignored)
npm run typecheck
npm run dev          # wrangler dev --local on 127.0.0.1:8799
```

From the repository root, with the Worker running:

```bash
PHASE=default npm run test:limiter    # auth, replay, per-IP, tokens/minute, 30-way concurrency
node --import ./tests/setup/register.mjs tests/limiter/e2e.integration.ts
```

`.dev.vars` and `.wrangler/` are git-ignored.
