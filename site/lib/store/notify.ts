// Email sign-ups ("Fresh from the studio" and "Notify me" on pieces).
//
// With MailerLite connected (its account and form IDs in site/store.public.env,
// both public: they're in MailerLite's own embed code), every sign-up joins
// the subscriber list there, which sends the launch emails, handles
// unsubscribes and, if switched on, double opt-in. Until then sign-ups are
// emailed to the studio through FormSubmit (formsubmit.co), which delivers
// only after its one-time activation email to the inbox has been confirmed.
import { CONTACT } from "./config";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ML_ACCOUNT = process.env.NEXT_PUBLIC_MAILERLITE_ACCOUNT ?? "";
const ML_FORM = process.env.NEXT_PUBLIC_MAILERLITE_FORM ?? "";
/** True once the MailerLite list is connected. */
export const MAILING_LIST = !!ML_ACCOUNT && !!ML_FORM;

/** Adds an email to the MailerLite list through its embedded-form endpoint. */
async function mailerLite(email: string) {
  const data = new FormData();
  data.append("fields[email]", email);
  data.append("ml-submit", "1");
  data.append("anticsrf", "true");
  const res = await fetch(`https://assets.mailerlite.com/jsonp/${encodeURIComponent(ML_ACCOUNT)}/forms/${encodeURIComponent(ML_FORM)}/subscribe`, { method: "POST", body: data });
  const body = (await res.json().catch(() => ({}))) as { success?: boolean };
  if (!res.ok || body.success === false) throw new Error("not subscribed");
}

/** Emails a sign-up to the studio inbox through FormSubmit. */
async function formSubmit({ email, piece, country }: { email: string; piece?: string; country?: string }) {
  const res = await fetch(`https://formsubmit.co/ajax/${CONTACT.email}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      email,
      wants: piece ? `${piece}, when it's back in stock` : "New pieces, when they're ready",
      country: country ?? "",
      _replyto: email,
      _subject: piece ? `Notify me: ${piece} is back` : "Notify me: new pieces",
      _template: "table",
      _captcha: "false",
    }),
  });
  const body = (await res.json().catch(() => ({}))) as { success?: string | boolean };
  if (!res.ok || String(body.success) === "false") throw new Error("not sent");
}

/** Signs an email up for new pieces (or, with a piece, for when that one is back). */
export async function notifySignup(signup: { email: string; piece?: string; country?: string }) {
  if (MAILING_LIST) return mailerLite(signup.email);
  return formSubmit(signup);
}
