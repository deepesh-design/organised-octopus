// "Notify me" sign-ups. Sent by email to the studio through FormSubmit
// (formsubmit.co), the same service the old site's contact form used, so it
// works on the static site too. FormSubmit asks the receiving address to
// confirm once, on the first submission.
import { CONTACT } from "./config";

const ENDPOINT = `https://formsubmit.co/ajax/${CONTACT.email}`;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Signs an email up for one piece (back in stock) or, with no piece, for new pieces. */
export async function notifySignup({ email, piece, country }: { email: string; piece?: string; country?: string }) {
  const subject = piece ? `Notify me: ${piece} is back` : "Notify me: new pieces";
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      email,
      wants: piece ? `${piece}, when it's back in stock` : "New pieces, when they're ready",
      country: country ?? "",
      _replyto: email,
      _subject: subject,
      _template: "table",
      _captcha: "false",
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { success?: string | boolean };
  if (!res.ok || String(body.success) === "false") throw new Error("not sent");
}
