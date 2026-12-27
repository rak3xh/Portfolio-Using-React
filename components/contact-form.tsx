"use client";

import { useEffect, useRef, useState } from "react";
import { LIMITS, normalise, validate, type ContactInput, type FieldErrors } from "@/lib/contact";

type Status = "idle" | "submitting" | "success" | "error";

const EMPTY: ContactInput = { name: "", email: "", subject: "", message: "" };

function newKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

const MESSAGES: Record<string, string> = {
  rate_limited: "Too many messages in a short time. Please try again in a few minutes.",
  not_configured: "The contact form is not available right now.",
  delivery_failed: "Your message could not be delivered.",
  validation: "Please check the highlighted fields.",
};

export function ContactForm({ email }: { email: string }) {
  const [values, setValues] = useState<ContactInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof ContactInput, boolean>>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverError, setServerError] = useState("");
  const startedAt = useRef(0);
  const idempotencyKey = useRef("");
  const statusRef = useRef<HTMLParagraphElement>(null);
  // Synchronous lock: state updates are async, so two fast clicks could both see "idle".
  const inFlight = useRef(false);

  useEffect(() => {
    startedAt.current = Date.now();
    idempotencyKey.current = newKey();
  }, []);

  useEffect(() => {
    if (status === "success" || status === "error") statusRef.current?.focus();
  }, [status]);

  function update(field: keyof ContactInput, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    if (touched[field]) setErrors(validate(normalise(next)));
  }

  function blur(field: keyof ContactInput) {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors(validate(normalise(values)));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return; // guards against double submission

    const input = normalise(values);
    const found = validate(input);
    setErrors(found);
    setTouched({ name: true, email: true, subject: true, message: true });
    if (Object.keys(found).length) {
      const first = (["name", "email", "subject", "message"] as const).find((f) => found[f]);
      if (first) document.getElementById(`contact-${first}`)?.focus();
      return;
    }

    const form = e.currentTarget;
    const honeypot = (form.elements.namedItem("company") as HTMLInputElement | null)?.value ?? "";

    inFlight.current = true;
    setStatus("submitting");
    setServerError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...input,
          company: honeypot,
          startedAt: startedAt.current,
          idempotencyKey: idempotencyKey.current,
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; fields?: FieldErrors } | null;
      if (res.ok && data?.ok) {
        setStatus("success");
        setValues(EMPTY);
        setTouched({});
        setErrors({});
        idempotencyKey.current = newKey();
        startedAt.current = Date.now();
        return;
      }
      if (data?.fields) setErrors(data.fields);
      setServerError(MESSAGES[data?.error ?? ""] ?? "Something went wrong while sending your message.");
      setStatus("error");
    } catch {
      setServerError("Network error: your message was not sent. Check your connection and try again.");
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
  }

  const fieldClass = (f: keyof ContactInput) =>
    `mt-1.5 w-full rounded-xl border bg-white/[0.04] px-4 py-3 text-[0.98rem] text-white placeholder:text-white/35 outline-none transition-colors focus:border-[#c4f04a] focus:bg-white/[0.07] ${
      touched[f] && errors[f] ? "border-[#ff8a7a]" : "border-white/15"
    }`;

  const err = (f: keyof ContactInput) =>
    touched[f] && errors[f] ? (
      <p id={`contact-${f}-error`} className="mt-1.5 text-[0.86rem] text-[#ff9b8c]">
        {errors[f]}
      </p>
    ) : null;

  const describedBy = (f: keyof ContactInput) => (touched[f] && errors[f] ? `contact-${f}-error` : undefined);
  const busy = status === "submitting";

  return (
    <form onSubmit={onSubmit} noValidate aria-describedby="contact-status" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="text-[0.88rem] font-medium text-white/85">
            Name
          </label>
          <input
            id="contact-name"
            name="name"
            autoComplete="name"
            required
            maxLength={LIMITS.name.max}
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            onBlur={() => blur("name")}
            aria-invalid={!!(touched.name && errors.name)}
            aria-describedby={describedBy("name")}
            className={fieldClass("name")}
          />
          {err("name")}
        </div>
        <div>
          <label htmlFor="contact-email" className="text-[0.88rem] font-medium text-white/85">
            Email address
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={LIMITS.email.max}
            value={values.email}
            onChange={(e) => update("email", e.target.value)}
            onBlur={() => blur("email")}
            aria-invalid={!!(touched.email && errors.email)}
            aria-describedby={describedBy("email")}
            className={fieldClass("email")}
          />
          {err("email")}
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="text-[0.88rem] font-medium text-white/85">
          Subject
        </label>
        <input
          id="contact-subject"
          name="subject"
          required
          maxLength={LIMITS.subject.max}
          value={values.subject}
          onChange={(e) => update("subject", e.target.value)}
          onBlur={() => blur("subject")}
          aria-invalid={!!(touched.subject && errors.subject)}
          aria-describedby={describedBy("subject")}
          className={fieldClass("subject")}
        />
        {err("subject")}
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="contact-message" className="text-[0.88rem] font-medium text-white/85">
            Message
          </label>
          <span className="font-mono text-[0.72rem] text-white/45" aria-hidden="true">
            {values.message.length}/{LIMITS.message.max}
          </span>
        </div>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={6}
          maxLength={LIMITS.message.max}
          value={values.message}
          onChange={(e) => update("message", e.target.value)}
          onBlur={() => blur("message")}
          aria-invalid={!!(touched.message && errors.message)}
          aria-describedby={describedBy("message")}
          className={`${fieldClass("message")} resize-y`}
        />
        {err("message")}
      </div>

      {/* Honeypot: hidden from people and assistive technology, tempting to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-company">Company</label>
        <input id="contact-company" name="company" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <button type="submit" disabled={busy} aria-disabled={busy} className="btn btn-primary min-w-[10rem] disabled:cursor-wait disabled:opacity-70">
          {busy ? (
            <>
              <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
              Sending…
            </>
          ) : (
            "Send message"
          )}
        </button>
        <p className="text-[0.84rem] text-white/50">All fields are required.</p>
      </div>

      <p
        id="contact-status"
        ref={statusRef}
        tabIndex={-1}
        role={status === "error" ? "alert" : "status"}
        aria-live="polite"
        className={`rounded-xl text-[0.95rem] outline-none ${
          status === "success"
            ? "border border-[#c4f04a]/40 bg-[#c4f04a]/10 px-4 py-3 text-[#dff79a]"
            : status === "error"
              ? "border border-[#ff8a7a]/40 bg-[#ff8a7a]/10 px-4 py-3 text-[#ffc2b8]"
              : "sr-only"
        }`}
      >
        {status === "success" && "Thanks, your message has been delivered. I'll reply by email."}
        {status === "error" && (
          <>
            {serverError} You can also email me directly at{" "}
            <a className="underline underline-offset-2" href={`mailto:${email}`}>
              {email}
            </a>
            .
          </>
        )}
      </p>
    </form>
  );
}
