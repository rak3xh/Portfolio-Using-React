/**
 * Real-browser tests for the RAK3XH AI interface.
 *
 * Runs against a server whose build had AI_ENABLED=true (so the launcher is
 * rendered). Every /api/ai call is intercepted in the browser and answered
 * with scripted responses, so no model, limiter or quota is ever used.
 *
 *   BASE_URL=http://localhost:3200 npm run test:ui
 *
 * Uses the locally installed Chrome (CHROME_PATH to override).
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, before, test } from "node:test";
import { chromium, type Browser, type BrowserContext, type Page, type Route } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3200";
const CHROME =
  process.env.CHROME_PATH ??
  [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => existsSync(p));

let browser: Browser;

before(async () => {
  assert.ok(CHROME, "Chrome not found; set CHROME_PATH");
  browser = await chromium.launch({ executablePath: CHROME });
});
after(async () => browser?.close());

type Reply = { status?: number; body: Record<string, unknown>; delayMs?: number };

const SESSION = "v1.test-session.sig";
const ok = (answer: string, links: { id: string; label: string; href: string }[] = [], source = "model"): Reply => ({
  body: { ok: true, source, answer, links, session: SESSION },
});
const fail = (status: number, error: string, message: string): Reply => ({ status, body: { ok: false, error, message } });

const LINKS = {
  experience: { id: "page:experience", label: "Experience", href: "/experience" },
  discord: { id: "project:discord-bot", label: "Discord Bot", href: "/work/discord-bot" },
  win32: { id: "project:win32-applications", label: "Win32 Apps", href: "/work/win32-applications" },
};

async function setup(opts: {
  replies: Reply[];
  viewport?: { width: number; height: number };
  reducedMotion?: "reduce" | "no-preference";
  colorScheme?: "light" | "dark";
  path?: string;
}) {
  const context: BrowserContext = await browser.newContext({
    viewport: opts.viewport ?? { width: 1440, height: 900 },
    reducedMotion: opts.reducedMotion ?? "no-preference",
    colorScheme: opts.colorScheme ?? "dark",
  });
  const page: Page = await context.newPage();
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  const requests: Record<string, unknown>[] = [];
  const replies = [...opts.replies];
  await page.route("**/api/ai", async (route: Route) => {
    requests.push(JSON.parse(route.request().postData() ?? "{}"));
    const reply = replies.shift() ?? fail(503, "unavailable", "No scripted reply.");
    if (reply.delayMs) await new Promise((r) => setTimeout(r, reply.delayMs));
    await route.fulfill({ status: reply.status ?? 200, contentType: "application/json", body: JSON.stringify(reply.body) });
  });
  await page.goto(BASE + (opts.path ?? "/"), { waitUntil: "networkidle" });
  return { context, page, requests, errors };
}

/** Floating launcher (bottom right). On the home page it steps aside while the hero console is on screen. */
const launcher = (page: Page) => page.locator("button.ai-launcher");
/** Hero terminal: the home page's main entry point. */
const heroOpen = (page: Page) => page.getByRole("button", { name: "Open RAK3XH AI", exact: true });
const heroInput = (page: Page) => page.locator("#hero-ai-input");
const heroConsole = (page: Page) => page.locator("[data-ai-entry]");
const dialog = (page: Page) => page.locator("dialog#rak3xh-ai-dialog");
/** The visible transcript (the screen-reader live region repeats answer text, so assertions target this). */
const transcript = (page: Page) => dialog(page).locator("ol[aria-label='Conversation']");

async function openAssistant(page: Page) {
  await heroOpen(page).click();
  await dialog(page).waitFor({ state: "visible" });
  await page.waitForTimeout(150);
}

test("hero console: in the first viewport, labelled, floating launcher steps aside, dialog lazy-loaded", async () => {
  const { context, page, errors } = await setup({ replies: [] });
  await heroOpen(page).waitFor();
  const box = await heroConsole(page).boundingBox();
  assert.ok(box && box.y + box.height <= 900, `terminal within the first viewport: ${JSON.stringify(box)}`);
  assert.equal(await heroOpen(page).getAttribute("aria-haspopup"), "dialog");
  assert.equal(await page.getByRole("heading", { name: "Ask RAK3XH AI about my work" }).count(), 1);
  assert.equal(await page.getByRole("list", { name: "Suggested questions" }).getByRole("button").count(), 3);
  assert.equal(await launcher(page).getAttribute("inert"), "", "floating launcher is inert while the console is visible");
  assert.equal(await launcher(page).evaluate((el) => getComputedStyle(el).opacity), "0");
  assert.equal(await page.locator("dialog#rak3xh-ai-dialog").count(), 0, "dialog is lazy-loaded");
  await openAssistant(page);
  assert.equal(await dialog(page).evaluate((d: HTMLDialogElement) => d.open), true);
  assert.equal(await page.evaluate(() => document.activeElement?.id), "rak3xh-ai-input", "focus moves to the question field");
  assert.deepEqual(errors, []);
  await context.close();
});

test("five approved suggestions; clicking one shows the editorial transcript", async () => {
  const { context, page, requests } = await setup({
    replies: [ok("He builds Windows applications in C++, C# and .NET. See [[page:experience]].", [LINKS.experience], "faq")],
  });
  await openAssistant(page);
  const labels = await dialog(page).locator("section[aria-labelledby='rak3xh-ai-intro'] button").allInnerTexts();
  assert.deepEqual(
    labels.map((l) => l.trim()),
    ["What does Rakesh build?", "Tell me about his C++ experience.", "Show me his projects.", "What are his coding achievements?", "How can I contact him?"],
  );
  await dialog(page).getByRole("button", { name: "What does Rakesh build?" }).click();
  await transcript(page).getByText("// RAK3XH.AI").first().waitFor();
  await page.waitForTimeout(1_500); // reveal finishes
  assert.deepEqual(requests[0], { suggestion: "build" });
  const shown = await transcript(page).innerText();
  assert.match(shown, /\/\/ YOU\s+What does Rakesh build\?/);
  assert.match(shown, /\/\/ RAK3XH\.AI\s+He builds Windows applications/);
  assert.doesNotMatch(shown, /\[\[/, "markers are never shown raw");
  assert.equal(await dialog(page).getByRole("link", { name: "Experience" }).getAttribute("href"), "/experience");
  await context.close();
});

test("typed question: Enter sends once, session is reused, project cards render", async () => {
  const { context, page, requests } = await setup({
    replies: [
      { ...ok("First answer."), delayMs: 600 },
      ok("He built a C# bot: [[project:discord-bot]]. Native C++ too.", [LINKS.discord, LINKS.win32]),
    ],
  });
  await openAssistant(page);
  const input = dialog(page).locator("#rak3xh-ai-input");
  await input.fill("Tell me about his C# work");
  await input.press("Enter");
  await input.press("Enter"); // empty after send: no second request
  await transcript(page).getByText("Receiving signal").waitFor();
  assert.equal(await dialog(page).getByRole("button", { name: "Send question" }).isDisabled(), true);
  await transcript(page).getByText("First answer.").waitFor();
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0], { question: "Tell me about his C# work" });

  await input.fill("Which projects use C++?");
  await input.press("Enter");
  await dialog(page).locator("ul[aria-label='Related projects'] a").first().waitFor();
  assert.deepEqual(requests[1], { question: "Which projects use C++?", session: SESSION });
  const cards = await dialog(page).locator("ul[aria-label='Related projects'] a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  assert.deepEqual(cards, ["/work/discord-bot", "/work/win32-applications"]);
  await context.close();
});

test("error states: resting (no retry), rate limited, offline, retryable failure then success", async () => {
  const { context, page, requests } = await setup({
    replies: [
      fail(503, "resting", "RAK3XH AI is resting after a busy day."),
      fail(429, "rate_limited", "You've reached the message limit for now."),
      fail(503, "disabled", "RAK3XH AI is offline right now."),
      fail(503, "unavailable", "RAK3XH AI is temporarily unavailable."),
      ok("Back online."),
    ],
  });
  await openAssistant(page);
  const input = dialog(page).locator("#rak3xh-ai-input");
  const ask = async (q: string) => {
    await input.fill(q);
    await input.press("Enter");
    await page.waitForTimeout(300);
  };
  await ask("one");
  assert.match(await dialog(page).innerText(), /\/\/ resting[\s\S]*resting after a busy day/);
  assert.equal(await dialog(page).getByRole("button", { name: "Try again" }).count(), 0, "quota errors are not retryable");
  await ask("two");
  assert.match(await dialog(page).innerText(), /\/\/ slow down/);
  await ask("three");
  assert.match(await dialog(page).innerText(), /\/\/ offline/);
  await ask("four");
  assert.match(await dialog(page).innerText(), /\/\/ signal lost/);
  await dialog(page).getByRole("button", { name: "Try again" }).click();
  await transcript(page).getByText("Back online.").waitFor();
  assert.deepEqual(requests[4], { question: "four" }, "retry resends the same question");
  await context.close();
});

test("floating launcher appears after scrolling past the hero, and on other pages", async () => {
  const { context, page } = await setup({ replies: [] });
  await page.evaluate(() => window.scrollTo(0, 1600));
  await page.waitForTimeout(700);
  assert.equal(await launcher(page).getAttribute("inert"), null);
  assert.equal(await launcher(page).evaluate((el) => getComputedStyle(el).opacity), "1");
  assert.equal(await launcher(page).getAttribute("aria-expanded"), "false");
  await launcher(page).click();
  await dialog(page).waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains("ai-launcher")), true, "focus restored to launcher");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(700);
  assert.equal(await launcher(page).getAttribute("inert"), "", "hidden again when the console is back on screen");
  await context.close();

  const other = await setup({ replies: [], path: "/work/discord-bot" });
  await other.page.waitForTimeout(1_500);
  assert.equal(await other.page.locator("[data-ai-entry]").count(), 0);
  assert.equal(await launcher(other.page).getAttribute("inert"), null);
  assert.equal(await launcher(other.page).evaluate((el) => getComputedStyle(el).opacity), "1");
  await other.context.close();
});

test("quick prompts in the hero open the dialog and ask straight away", async () => {
  const { context, page, requests } = await setup({ replies: [ok("He works mostly in C++ on Windows.", [], "faq")] });
  await page.getByRole("button", { name: "Ask RAK3XH AI: Tell me about his C++ experience." }).click();
  await transcript(page).getByText("He works mostly in C++ on Windows.").waitFor();
  assert.deepEqual(requests, [{ suggestion: "cpp" }], "exactly one request, the approved suggestion");
  assert.match(await transcript(page).innerText(), /\/\/ YOU\s+Tell me about his C\+\+ experience\./);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  assert.match((await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))) ?? "", /C\+\+ experience/, "focus returns to the chip");
  await context.close();
});

test("a question typed in the hero terminal opens the dialog and is asked there", async () => {
  const { context, page, requests } = await setup({ replies: [ok("Mostly Windows desktop software.")] });
  await heroInput(page).fill("  What   does he build?  ");
  await heroInput(page).press("Enter");
  await transcript(page).getByText("Mostly Windows desktop software.").waitFor();
  assert.deepEqual(requests, [{ question: "What does he build?" }], "normalised exactly like the dialog's own field");
  assert.match(await transcript(page).innerText(), /\/\/ YOU\s+What does he build\?/);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  assert.equal(await heroInput(page).inputValue(), "", "hero field cleared after sending");
  // An empty submit just opens the dialog without sending anything.
  await heroInput(page).press("Enter");
  await dialog(page).waitFor({ state: "visible" });
  await page.waitForTimeout(300);
  assert.equal(requests.length, 1);
  await context.close();
});

test("Escape closes and focus returns to the opener; focus stays trapped while open", async () => {
  const { context, page } = await setup({ replies: [] });
  await openAssistant(page);
  for (let i = 0; i < 15; i++) {
    await page.keyboard.press("Tab");
    const inside = await page.evaluate(() => !!document.activeElement?.closest("dialog#rak3xh-ai-dialog"));
    assert.equal(inside, true, `focus escaped the dialog after ${i + 1} tabs`);
  }
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);
  assert.equal(await dialog(page).evaluate((d: HTMLDialogElement) => d.open), false);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Open RAK3XH AI", "focus restored to the opener");
  // Keyboard shortcut reopens.
  await page.keyboard.press("Control+k");
  await page.waitForTimeout(200);
  assert.equal(await dialog(page).evaluate((d: HTMLDialogElement) => d.open), true);
  await context.close();
});

test("conversation persists across reloads in the tab, and clear empties it", async () => {
  const { context, page } = await setup({ replies: [ok("Persistent answer.")] });
  await openAssistant(page);
  await dialog(page).locator("#rak3xh-ai-input").fill("Remember me");
  await dialog(page).locator("#rak3xh-ai-input").press("Enter");
  await transcript(page).getByText("Persistent answer.").waitFor();
  await page.reload({ waitUntil: "networkidle" });
  await openAssistant(page);
  assert.match(await dialog(page).innerText(), /Remember me[\s\S]*Persistent answer\./);
  await dialog(page).getByRole("button", { name: "clear" }).click();
  assert.equal(await dialog(page).locator("ol[aria-label='Conversation'] > li").count(), 0);
  assert.equal(await dialog(page).getByRole("button", { name: "What does Rakesh build?" }).count(), 1);
  await context.close();
});

test("hostile responses cannot inject markup or unsafe links", async () => {
  const { context, page } = await setup({
    replies: [
      ok('<img src=x onerror="window.__pwned=1"> See [[page:evil]] and [[page:experience]].', [
        { id: "page:evil", label: "Evil", href: "javascript:window.__pwned=2" },
        LINKS.experience,
      ]),
    ],
  });
  await openAssistant(page);
  await dialog(page).locator("#rak3xh-ai-input").fill("hi");
  await dialog(page).locator("#rak3xh-ai-input").press("Enter");
  await dialog(page).getByRole("link", { name: "Experience" }).waitFor();
  await page.waitForTimeout(1_200);
  assert.equal(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned), undefined);
  assert.equal(await dialog(page).locator("img").count(), 0);
  const hrefs = await dialog(page).locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
  assert.ok(hrefs.every((h) => !h.startsWith("javascript:")), hrefs.join(","));
  assert.match(await dialog(page).innerText(), /<img src=x/, "markup is shown as plain text");
  await context.close();
});

test("internal links close the dialog and navigate", async () => {
  const { context, page } = await setup({ replies: [ok("Read the case study: [[project:discord-bot]].", [LINKS.discord])] });
  await openAssistant(page);
  await dialog(page).locator("#rak3xh-ai-input").fill("bot?");
  await dialog(page).locator("#rak3xh-ai-input").press("Enter");
  await dialog(page).locator("ul[aria-label='Related projects'] a").first().click();
  await page.waitForURL("**/work/discord-bot");
  await page.waitForTimeout(300);
  assert.equal(await page.locator("dialog#rak3xh-ai-dialog[open]").count(), 0);
  await context.close();
});

test("reduced motion: no running animations, answer visible immediately", async () => {
  const { context, page } = await setup({ replies: [ok("Instant answer.")], reducedMotion: "reduce" });
  await openAssistant(page);
  await dialog(page).locator("#rak3xh-ai-input").fill("hi");
  await dialog(page).locator("#rak3xh-ai-input").press("Enter");
  await transcript(page).getByText("Instant answer.").waitFor();
  // Keyframe animations (motion) must not run; brief colour/opacity transitions are fine.
  const running = await page.evaluate(
    () => document.getAnimations().filter((a) => a.playState === "running" && typeof CSSAnimation !== "undefined" && a instanceof CSSAnimation).length,
  );
  assert.equal(running, 0);
  const opacity = await transcript(page).getByText("Instant answer.").evaluate((el) => getComputedStyle(el).opacity);
  assert.equal(opacity, "1", "answer fully visible at once");
  assert.equal(await dialog(page).locator(".ai-word").count(), 0, "no per-word reveal spans under reduced motion");
  await context.close();
});

test("mobile: console in the first viewport, no horizontal overflow, full-height panel", async () => {
  const { context, page, errors } = await setup({ replies: [ok("Mobile answer.")], viewport: { width: 390, height: 844 } });
  const box = await heroConsole(page).boundingBox();
  assert.ok(box && box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844, `console fits the first viewport: ${JSON.stringify(box)}`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "no horizontal overflow");
  const name = await page.locator("#hero-title").boundingBox();
  assert.ok(name && name.x + name.width <= 390, "name not clipped");
  const photo = await page.locator("figure").first().boundingBox();
  assert.ok(photo && photo.y + photo.height <= 844 && photo.x >= 0 && photo.x + photo.width <= 390, "portrait in the first viewport");
  await openAssistant(page);
  const panel = await dialog(page).locator(".ai-panel").boundingBox();
  assert.ok(panel && Math.round(panel.width) === 390 && Math.round(panel.height) === 844, JSON.stringify(panel));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await dialog(page).locator("#rak3xh-ai-input").fill("phone?");
  await dialog(page).locator("#rak3xh-ai-input").press("Enter");
  await transcript(page).getByText("Mobile answer.").waitFor();
  assert.deepEqual(errors, []);
  await context.close();
});

test("small phone (360x740): terminal headline and first question are in the first viewport", async () => {
  const { context, page } = await setup({ replies: [], viewport: { width: 360, height: 740 } });
  const heading = await page.getByRole("heading", { name: "Ask RAK3XH AI about my work" }).boundingBox();
  const first = await page.getByRole("button", { name: "Ask RAK3XH AI: What does Rakesh build?" }).boundingBox();
  assert.ok(heading && heading.y + heading.height <= 740, JSON.stringify(heading));
  assert.ok(first && first.y + first.height <= 740, JSON.stringify(first));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await context.close();
});

test("real backend contract: unconfigured server answers with a safe error, shown in the UI", async () => {
  // No route interception here: the real /api/ai of this local build responds.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await openAssistant(page);
  await dialog(page).locator("#rak3xh-ai-input").fill("What does Rakesh build?");
  await dialog(page).locator("#rak3xh-ai-input").press("Enter");
  await transcript(page).getByText(/temporarily unavailable|offline right now/).waitFor();
  await context.close();
});
