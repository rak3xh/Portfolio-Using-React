/**
 * Contact-form rules shared by the browser (for instant feedback) and the
 * server (which is the only authority: client checks can be bypassed).
 */

export const LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 254 },
  subject: { min: 3, max: 150 },
  message: { min: 20, max: 5000 },
} as const;

/** Minimum time a human takes to fill the form; faster submissions are treated as bots. */
export const MIN_FILL_MS = 3000;

export type ContactInput = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

export type FieldErrors = Partial<Record<keyof ContactInput, string>>;

// Pragmatic address check: one @, no spaces, a dot in the domain, sane TLD.
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[A-Za-z]{2,63}$/;

/** Removes control characters (except newlines/tabs in the message) and trims. */
function clean(value: unknown, keepNewlines = false): string {
  if (typeof value !== "string") return "";
  const stripped = keepNewlines
    ? value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    : value.replace(/[\u0000-\u001F\u007F]/g, " ");
  return stripped.trim();
}

export function normalise(raw: Record<string, unknown>): ContactInput {
  return {
    name: clean(raw.name).replace(/\s+/g, " "),
    email: clean(raw.email).toLowerCase(),
    subject: clean(raw.subject).replace(/\s+/g, " "),
    message: clean(raw.message, true),
  };
}

export function validate(input: ContactInput): FieldErrors {
  const errors: FieldErrors = {};
  const { name, email, subject, message } = input;

  if (!name) errors.name = "Please enter your name.";
  else if (name.length < LIMITS.name.min) errors.name = "Name is too short.";
  else if (name.length > LIMITS.name.max) errors.name = `Name must be at most ${LIMITS.name.max} characters.`;

  if (!email) errors.email = "Please enter your email address.";
  else if (email.length > LIMITS.email.max || !EMAIL_RE.test(email)) errors.email = "Please enter a valid email address.";

  if (!subject) errors.subject = "Please add a subject.";
  else if (subject.length < LIMITS.subject.min) errors.subject = "Subject is too short.";
  else if (subject.length > LIMITS.subject.max) errors.subject = `Subject must be at most ${LIMITS.subject.max} characters.`;

  if (!message) errors.message = "Please write a message.";
  else if (message.length < LIMITS.message.min) errors.message = `Message must be at least ${LIMITS.message.min} characters.`;
  else if (message.length > LIMITS.message.max) errors.message = `Message must be at most ${LIMITS.message.max} characters.`;

  return errors;
}
