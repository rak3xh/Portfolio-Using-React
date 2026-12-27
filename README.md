# Rakesh Mondal: Portfolio

Personal portfolio of Rakesh Mondal, Software Engineer (C++, C#, .NET, Windows applications, network test automation).

Live: <https://rak3xh-portfolio.vercel.app>

## Stack

- **Next.js 16** (App Router, fully static prerendering) with **React 19** and **TypeScript**
- **Tailwind CSS 4** with design tokens defined in `app/globals.css`
- Fonts self-hosted via `next/font`: Instrument Serif, Schibsted Grotesk, JetBrains Mono
- No animation library: motion is CSS plus a single `IntersectionObserver`, and it respects `prefers-reduced-motion`
- Deployed on Vercel

## Structure

```
app/                 routes, metadata, sitemap, robots, OG image, icon
  page.tsx           home: hero, introduction, work, experience, skills, achievements, about, contact
  work/[slug]/       case studies (statically generated)
  experience/        full experience, education, skills
  resume/            résumé download
  not-found.tsx      custom 404
components/          UI components (client components only where interaction needs them)
content/
  site.ts            profile, experience, skills, achievements
  projects.ts        case-study content, verified against each project's source
assets/              optimised images processed by next/image
public/documents/    résumé PDF, served unchanged as supplied
assets/source/       original, unoptimised photo (not served)
scripts/
  verify-confidential.mjs   pre-deploy content check
```

## Development

Requires Node.js 24 LTS (see `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # production build
npm run start        # serve the production build
npm run lint
npm run typecheck
npm test             # offline unit + adversarial tests for RAK3XH AI (mocked, no quota)
npm run test:ui      # browser tests for the assistant UI (needs a running build, see below)
npm run verify:confidential   # run after `npm run build`, before every deploy
```

## Editing content

All copy lives in `content/`. Case studies should only describe behaviour that can be verified in the linked repository.

## Confidentiality check

`npm run verify:confidential` scans every project file and the build output for prohibited names. The only exemption is the approved résumé PDF, matched by its exact path and SHA-256 hash. If the résumé is replaced, its new hash must be approved and updated in `scripts/verify-confidential.mjs`. Never copy text from the résumé PDF into site content or metadata.

It also fails on résumé-only details, on credential-shaped strings (outside the git-ignored `.env*` / `.dev.vars*` files), and if the AI knowledge sources (`content/ai`, `lib/ai`) reference the résumé PDF.

## RAK3XH AI

A portfolio assistant restricted to public portfolio facts. Zero API cost by design:

- **Provider:** Groq free plan only (`openai/gpt-oss-120b` by default; allowlist in `lib/ai/config.ts`). No paid provider, no fallback, no tools.
- **Endpoint:** `POST /api/ai` with `{ question }`, `{ suggestion }` (pre-written, no model call) and an optional signed `session`. Logic lives in `lib/ai/handler.ts`.
- **Knowledge:** built only from selected public fields of `content/` (`lib/ai/knowledge.ts`), never from the résumé PDF or the repository. Assume the system prompt is discoverable; it contains no secrets.
- **Safety:** every complete answer is validated before it is returned (`lib/ai/guard.ts`); links come only from `content/ai/links.ts`.
- **Limits:** shared per-IP, per-session and global limits in a Cloudflare Durable Object (`cloudflare/limiter`, see its README). If the limiter is unreachable, the assistant fails closed.
- **Kill switches:** `AI_ENABLED` (Vercel) and `LIMITER_ENABLED` (Worker variable).
- **Configuration:** see `.env.example`. All variables are server-only.
- **Interface:** `components/ai/` holds the launcher (bottom right, also Ctrl/⌘ K) and the lazily loaded dialog. It shows answers only after the server has validated the complete response, then reveals them word by word (skipped under reduced motion). The launcher is rendered only when `AI_ENABLED=true` at build time.

Browser tests run in a real Chrome against a production build and intercept every `/api/ai` call, so they never reach Groq or the limiter:

```bash
AI_ENABLED=true NEXT_DIST_DIR=.next-verify npx next build
AI_ENABLED=true NEXT_DIST_DIR=.next-verify npx next start -p 3200
BASE_URL=http://localhost:3200 npm run test:ui   # CHROME_PATH=... if Chrome is not in a standard location
```

## License

Apache 2.0, see [LICENSE](LICENSE). The written content, résumé and portrait are not covered by the license and may not be reused.
