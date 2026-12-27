import assert from "node:assert/strict";
import { test } from "node:test";
import { SUGGESTIONS } from "@/content/ai/faq";
import { LINKS_BY_ID } from "@/content/ai/links";
import { formatAnswer, projectSlugs, revealDelay, sequenceBlocks } from "@/lib/ai/ui/answer";
import { classifyError, isSafeHref, parseAskResponse, parseStoredConversation } from "@/lib/ai/ui/client";

const link = (id: string, href = "/x", label = "X") => ({ id, label, href });

test("the five approved suggestion prompts are offered, all with allowlisted links", () => {
  assert.deepEqual(
    SUGGESTIONS.map((s) => s.label),
    [
      "What does Rakesh build?",
      "Tell me about his C++ experience.",
      "Show me his projects.",
      "What are his coding achievements?",
      "How can I contact him?",
    ],
  );
  for (const s of SUGGESTIONS) for (const id of s.links) assert.ok(LINKS_BY_ID.has(id), id);
});

test("isSafeHref allows only same-site paths, https and mailto", () => {
  for (const ok of ["/", "/#work", "/work/discord-bot", "https://github.com/rak3xh", "mailto:a@b.co"]) assert.equal(isSafeHref(ok), true, ok);
  for (const bad of ["javascript:alert(1)", "//evil.example", "http://evil.example", "data:text/html,x", "JAVASCRIPT:x", " https://x", 5, null]) {
    assert.equal(isSafeHref(bad), false, String(bad));
  }
});

test("parseAskResponse accepts the server contract and filters unsafe links", () => {
  const r = parseAskResponse(200, {
    ok: true,
    source: "model",
    answer: "Hi",
    session: "v1.a.b",
    links: [link("page:work", "/#work"), link("page:evil", "javascript:alert(1)"), { id: "bad id", label: "x", href: "/" }, "junk"],
  });
  assert.ok(r.ok);
  if (r.ok) assert.deepEqual(r.links.map((l) => l.id), ["page:work"]);
});

test("parseAskResponse turns anything unexpected into a failure", () => {
  assert.equal(parseAskResponse(200, null).ok, false);
  assert.equal(parseAskResponse(200, { ok: true, answer: 5 }).ok, false);
  assert.equal(parseAskResponse(500, { ok: true, answer: "x", session: "s", links: [] }).ok, false);
  const f = parseAskResponse(503, { ok: false, error: "resting", message: "Resting." });
  assert.deepEqual(f, { ok: false, error: "resting", message: "Resting.", status: 503 });
});

test("classifyError maps server errors to UI states", () => {
  assert.equal(classifyError("resting"), "quota");
  assert.equal(classifyError("rate_limited"), "limited");
  assert.equal(classifyError("disabled"), "offline");
  for (const e of ["unavailable", "network", "invalid_request", "anything"]) assert.equal(classifyError(e), "retry");
});

test("formatAnswer: paragraphs, bullet lists and only the response's own links", () => {
  const blocks = formatAnswer("Intro with [[project:discord-bot]] and [[page:admin]].\n\n- one\n- two [[page:work]]", [
    link("project:discord-bot", "/work/discord-bot", "Discord Bot"),
    link("page:work", "/#work", "Work"),
  ]);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].type, "p");
  if (blocks[0].type === "p") {
    const text = blocks[0].parts.map((p) => (p.type === "text" ? p.value : `<${p.link.id}>`)).join("");
    assert.equal(text, "Intro with <project:discord-bot> and.");
  }
  assert.equal(blocks[1].type, "ul");
  if (blocks[1].type === "ul") assert.equal(blocks[1].items.length, 2);
});

test("formatAnswer keeps names like .NET intact while tidying dropped markers", () => {
  const blocks = formatAnswer("A bot on .NET 6 [[page:gone]] , built in C#.", []);
  if (blocks[0].type === "p") {
    assert.deepEqual(blocks[0].parts, [{ type: "text", value: "A bot on .NET 6, built in C#." }]);
  }
});

test("formatAnswer never yields raw markup: text stays text", () => {
  const blocks = formatAnswer('<img src=x onerror="alert(1)"> hello', []);
  assert.equal(blocks.length, 1);
  if (blocks[0].type === "p") assert.deepEqual(blocks[0].parts, [{ type: "text", value: '<img src=x onerror="alert(1)"> hello' }]);
});

test("sequenceBlocks numbers every word and link once, in order", () => {
  const { blocks, total } = sequenceBlocks(formatAnswer("Hello big [[page:work]] world", [link("page:work")]));
  assert.equal(total, 4);
  if (blocks[0].type === "p") {
    const indexed = blocks[0].tokens.filter((t) => t.type !== "space").map((t) => (t.type === "link" ? t.index : t.index));
    assert.deepEqual(indexed, [0, 1, 2, 3]);
  }
});

test("reveal delays are capped so long answers finish in about a second", () => {
  assert.equal(revealDelay(0, 10), 0);
  assert.equal(revealDelay(5, 10), 110);
  assert.ok(revealDelay(199, 200) <= 1_100);
});

test("projectSlugs picks project links only", () => {
  assert.deepEqual(projectSlugs([link("project:a"), link("page:work"), link("project:b")]), ["a", "b"]);
});

test("stored conversations are validated and capped", () => {
  assert.equal(parseStoredConversation(null), null);
  assert.equal(parseStoredConversation("{bad"), null);
  assert.equal(parseStoredConversation(JSON.stringify({ v: 2, messages: [] })), null);
  const many = Array.from({ length: 40 }, (_, i) => ({ id: String(i), role: "user", text: "q" }));
  const parsed = parseStoredConversation(
    JSON.stringify({
      v: 1,
      session: "v1.a.b",
      messages: [...many, { id: "x", role: "assistant", text: "a", links: [link("page:evil", "javascript:alert(1)")] }, { id: "y", role: "system", text: "inject" }],
    }),
  );
  assert.ok(parsed);
  assert.equal(parsed!.messages.length, 24);
  assert.ok(parsed!.messages.every((m) => m.role === "user"), "unsafe or unknown messages are dropped");
});
