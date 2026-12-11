import { CONTACT } from "./config";
import type { Country } from "./countries";
import { productUrl, type Product } from "./products";

// Inquiries go where they do on organisedoctopus.com: a WhatsApp chat (with
// the same "could you share the price?" wording) or email. The selected
// delivery country is written into the message so the quote can include it.

function where(c: Country) {
  return `\nDelivering to: ${c.name}`;
}

export function inquiryText(pieces: Product[], country: Country): string {
  if (pieces.length === 1) {
    const p = pieces[0];
    return `Hi Organised Octopus, I’d like to know the price and lead time for the ${p.name}. ${productUrl(p.slug)}${where(country)}`;
  }
  const lines = pieces.map((p) => `• ${p.name} — ${productUrl(p.slug)}`).join("\n");
  return `Hi Organised Octopus, I’d like to know the prices and lead times for these pieces:\n${lines}${where(country)}`;
}

export const whatsappUrl = (pieces: Product[], c: Country) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(inquiryText(pieces, c))}`;

export const emailUrl = (pieces: Product[], c: Country) =>
  `mailto:${CONTACT.email}?subject=${encodeURIComponent(pieces.length === 1 ? `Price and lead time: ${pieces[0].name}` : "Price inquiry")}&body=${encodeURIComponent(inquiryText(pieces, c))}`;
