import { CONTACT } from "./config";
import type { Country } from "./countries";
import { productUrl, type Product } from "./products";

// Inquiries go by email (the site shows no phone number). The selected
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

/** Commissions: an email with a short prompt for the idea. */
export const commissionEmailUrl = `mailto:${CONTACT.email}?subject=${encodeURIComponent("Commission")}&body=${encodeURIComponent("Hi Organised Octopus, I have an idea for a commission:\n\n")}`;

export const emailUrl = (pieces: Product[], c: Country) =>
  `mailto:${CONTACT.email}?subject=${encodeURIComponent(pieces.length === 1 ? `Price and lead time: ${pieces[0].name}` : "Price inquiry")}&body=${encodeURIComponent(inquiryText(pieces, c))}`;
