<div align="center">

# Rakesh Mondal · Portfolio

Personal portfolio of a Software Engineer working in C++, C# and .NET,<br>
with **RAK3XH AI**, a guarded assistant that answers questions about the work on the site.

**[rak3xh-portfolio.vercel.app](https://rak3xh-portfolio.vercel.app)**

</div>

<p align="center">
  <a href="https://rak3xh-portfolio.vercel.app">
    <img src="docs/screenshots/desktop-hero.png" alt="Portfolio home page on desktop: name and introduction on the left, the portrait on the right with the RAK3XH AI terminal docked over its lower edge." width="100%">
  </a>
</p>

## About

A hand-built portfolio rather than a template. The home page opens with a composition called **Transmission**: the portrait is the signal source and the RAK3XH AI terminal docks onto it, so the person and the assistant read as one object. Behind it are case studies written from each project's source code, a full experience page, a contact form and a downloadable résumé.

The site is built with Next.js 16 and React 19, prerendered as static pages wherever possible, and deployed on Vercel. Two small server routes handle the contact form and the assistant.

## RAK3XH AI

<p align="center">
  <img src="docs/screenshots/rak3xh-ai.png" alt="The RAK3XH AI dialog answering “Tell me about his C++ experience.” with a link to the Experience page and two related project cards." width="100%">
</p>

Visitors can pick a suggested question or type their own, in the hero terminal or the dialog (also <kbd>Ctrl</kbd>/<kbd>⌘</kbd> <kbd>K</kbd>). Answers come only from public portfolio content and link to the relevant pages and case studies.

- **Grounded:** the knowledge base is built from selected public fields of `content/`, never from the résumé PDF or the repository.
- **Validated before display:** the complete answer is checked on the server before it is sent; nothing unvalidated is streamed to the browser. Links can only come from an allowlist.
- **Zero cost by design:** Groq free plan only, no paid fallback, no tools for the model. Suggested questions use pre-written answers and never call the model.
- **Rate limited:** per-IP, per-session and global limits are enforced by a Cloudflare Worker with a Durable Object, kept below the free-plan quota. If the limiter is unreachable, the assistant fails closed.
- **Accessible:** keyboard and screen-reader friendly, with focus management and full support for reduced motion.

### Architecture

```mermaid
flowchart LR
    V["Browser<br/>hero terminal · dialog"] -->|"POST /api/ai"| R["Next.js route on Vercel<br/>validation · signed session"]
    R -->|"suggested question"| F["Pre-written answer<br/>(no model call)"]
    R -->|"HMAC-signed reserve"| L["Cloudflare Worker<br/>Durable Object limiter"]
    L -->|"allowed"| G["Groq<br/>openai/gpt-oss-120b"]
    G --> C["Answer validation<br/>+ link allowlist"]
    C --> V
    F --> V
```

| Layer | Where |
|---|---|
| Request handling, sessions, pre-filter | `lib/ai/handler.ts`, `lib/ai/session.ts`, `lib/ai/guard.ts` |
| Knowledge and system prompt | `lib/ai/knowledge.ts`, `lib/ai/system-prompt.ts`, `content/ai/` |
| Provider (Groq, non-streaming, no tools) | `lib/ai/providers/groq.ts` |
| Shared limiter (Workers Free, SQLite Durable Object) | `cloudflare/limiter/` |
| Interface (launcher, hero terminal, dialog) | `components/ai/` |

Kill switches: `AI_ENABLED` on Vercel and `LIMITER_ENABLED` on the Worker. All AI configuration is server-only; see `.env.example` for the variable names.

## Features

- **Transmission hero** with one choreographed entrance driven by a single timeline (`lib/motion/hero-timeline.ts`): CSS for the sequence, the Web Animations API for interaction feedback, no animation library. It rests once the entrance ends and is shown complete immediately under `prefers-reduced-motion`.
- **Case studies** for four projects at `/work/[slug]`, statically generated, each with its own Open Graph image.
- **Experience page** with education and skills, and achievements on the home page, all from typed content in `content/site.ts`.
- **Light and dark themes**, following the system setting with a manual toggle.
- **Contact form** sent through Resend, with validation, a honeypot and per-instance rate limiting.
- **SEO**: metadata, structured data (JSON-LD), sitemap, robots and generated social images.
- **Security headers**: Content Security Policy, HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` and COOP (`next.config.ts`).
- **Confidentiality gate** (`npm run verify:confidential`) that scans the source and the build output before deployment.

## Responsive design

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/mobile-hero.png" alt="Home page on a phone: name, portrait in a 4:5 frame and the RAK3XH AI terminal overlapping its lower edge." width="100%"></td>
    <td width="50%" align="center"><img src="docs/screenshots/mobile-ai.png" alt="RAK3XH AI full screen on a phone, answering “Show me his projects.” with project cards." width="100%"></td>
  </tr>
  <tr>
    <td align="center"><sub>Home on a phone (390 × 844)</sub></td>
    <td align="center"><sub>RAK3XH AI full screen on a phone</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/work-section.png" alt="Selected work section: “Projects, explained from the source.” with the Online Railway Reservation System and Discord Bot case studies." width="100%">
</p>

## Technology

| Area | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 with design tokens in `app/globals.css` |
| Typography | Bricolage Grotesque, Geist and Geist Mono via `next/font` |
| Motion | CSS and the Web Animations API, respecting `prefers-reduced-motion` |
| AI | Groq (free plan), Cloudflare Workers + Durable Objects for rate limiting |
| Email | Resend |
| Testing | `node:test` unit and adversarial tests, Playwright (core) browser tests, Worker integration tests with `wrangler dev` |
| Hosting | Vercel (site), Cloudflare Workers (limiter) |

## Local development

Requires Node.js 24 (see `.nvmrc`).

```bash
npm install
cp .env.example .env.local   # optional: placeholders only; fill in your own values
npm run dev                  # http://localhost:3000
```

The site runs without any keys. RAK3XH AI stays off until `AI_ENABLED=true` and its server variables are set, and the contact form needs a Resend key.

```bash
npm run build                # production build
npm run start                # serve the production build
npm run lint
npm run typecheck
npm test                     # unit and adversarial tests for RAK3XH AI (offline, mocked)
npm run verify:confidential  # run after `npm run build`, before every deploy
```

Browser tests run in a real Chrome against a production build and intercept every `/api/ai` call, so they never reach Groq or the limiter:

```bash
AI_ENABLED=true NEXT_DIST_DIR=.next-verify npx next build
AI_ENABLED=true NEXT_DIST_DIR=.next-verify npx next start -p 3200
BASE_URL=http://localhost:3200 npm run test:ui   # CHROME_PATH=... if Chrome is not in a standard location
```

The rate limiter has its own setup and deployment notes in [`cloudflare/limiter/README.md`](cloudflare/limiter/README.md).

## Project structure

```
app/
  page.tsx               home: Transmission hero, work, experience, skills, achievements, about, contact
  work/[slug]/           case studies (statically generated)
  experience/            full experience, education and skills
  resume/                résumé download
  api/ai/                RAK3XH AI endpoint
  api/contact/           contact form endpoint
components/
  ai/                    launcher, hero terminal and dialog
  hero/                  portrait frame
content/
  site.ts                profile, experience, skills, achievements
  projects.ts            case studies, verified against each project's source
  ai/                    suggested questions and the link allowlist
lib/
  ai/                    handler, guard, sessions, knowledge, provider, limiter client
  motion/                hero entrance timeline
cloudflare/limiter/      Worker + Durable Object rate limiter
tests/                   unit, browser and limiter integration tests
scripts/                 confidentiality check
docs/screenshots/        images used in this README
```

## Content and confidentiality

All copy lives in `content/`. Case studies describe only behaviour that can be verified in the linked repository. `npm run verify:confidential` scans every project file and the build output for prohibited terms, résumé-only details and credential-shaped strings; the only exemption is the approved résumé PDF, matched by its exact path and SHA-256 hash. Text from the résumé PDF is never copied into site content, metadata or the assistant's knowledge.

## Contact

- Website: [rak3xh-portfolio.vercel.app](https://rak3xh-portfolio.vercel.app/#contact)
- GitHub: [@rak3xh](https://github.com/rak3xh)
- LinkedIn: [in/rak3xh](https://www.linkedin.com/in/rak3xh/)
- LeetCode: [rak3xh](https://leetcode.com/u/rak3xh/)
- GeeksforGeeks: [rak3xh](https://www.geeksforgeeks.org/user/rak3xh/)
- Email: [rakeshmondal859@gmail.com](mailto:rakeshmondal859@gmail.com)

## License

Apache 2.0, see [LICENSE](LICENSE). The written content, résumé and portrait are not covered by the license and may not be reused.
