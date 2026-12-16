// The legal pages (/legal/<slug>): terms, privacy, shipping, returns and the
// company's details. Written for an Indian LLP selling handmade pieces online
// to India and the US: the Consumer Protection Act, 2019 and the Consumer
// Protection (E-Commerce) Rules, 2020; the Information Technology Act, 2000
// and its 2011 rules on personal data; the Digital Personal Data Protection
// Act, 2023; the Copyright Act, 1957 and the Trade Marks Act, 1999.
//
// Text may link with [label](/legal/slug) or [label](mailto:...). Lists are
// arrays. Have a lawyer read these before relying on them, and update
// LEGAL_UPDATED whenever the wording changes.

import { COMPANY, COPYRIGHT_YEAR } from "./company";

export const LEGAL_UPDATED = "16 December 2026";

export type LegalBlock = string | string[];
export type LegalSection = { title: string; body: LegalBlock[] };
export type LegalPage = { slug: string; title: string; short: string; intro: string; sections: LegalSection[] };

const C = COMPANY;
const contactLine = `Email [${C.email}](mailto:${C.email}) or write to ${C.legalName}, ${C.placeOfBusiness}.`;
/** For the customer-facing policies (shipping, returns): no company name or postal address. */
const customerContact = `Email us at [${C.email}](mailto:${C.email}) or message us on [WhatsApp](https://wa.me/${C.phone.replace(/\D/g, "")}).`;

const terms: LegalPage = {
  slug: "terms",
  title: "Terms and conditions",
  short: "Terms",
  intro: `These terms apply when you use organisedoctopus.com or buy from Organised Octopus. Please read them with our [privacy policy](/legal/privacy), [shipping policy](/legal/shipping) and [returns policy](/legal/returns), which form part of them.`,
  sections: [
    {
      title: "Who we are",
      body: [
        `Organised Octopus is the trade name of ${C.legalName}, a limited liability partnership registered in India (LLPIN ${C.llpin}, GSTIN ${C.gstin}). “We”, “us” and “our” mean ${C.legalName}. Our full details are on the [company details](/legal/company) page.`,
      ],
    },
    {
      title: "Two stores",
      body: [
        "We run a separate store for India and for the United States. Each has its own pieces and delivers only within its own country. Pick your store with the switch at the bottom of every page; your choice decides what you see and where an order can be delivered.",
        "India store prices are in Indian rupees and include GST. US store prices are in US dollars; any sales tax or import charges are shown before you confirm an order.",
      ],
    },
    {
      title: "Handmade pieces",
      body: [
        "Every piece is 3D printed, then sanded, painted and finished by hand, one at a time. No two are exactly alike: small differences in colour, texture and finish are part of the piece and not a defect.",
        "Product photos are digital visualisations made from photographs of the piece. Colours on screen vary between devices. Sizes are approximate, to within about 2 cm.",
      ],
    },
    {
      title: "Availability and orders",
      body: [
        "Pieces marked “Out of stock” can’t be ordered. You can leave your email to hear when one is available again; we use it only for that ([privacy policy](/legal/privacy)).",
        "Placing an order, or asking for a piece, is an offer to buy. We confirm the price, delivery charge and expected dispatch date in writing. A contract is formed only when we accept your order and receive payment.",
        "We may decline or cancel an order, for example if a price was shown in error, the piece can’t be made, or delivery isn’t possible to your address. If you’ve paid, we refund you in full.",
      ],
    },
    {
      title: "Made-to-order pieces and commissions",
      body: [
        "Made-to-order pieces take weeks. Making times are estimates; we tell you promptly if one changes and you may then cancel for a full refund.",
        "Commissions (pieces designed for you) are agreed in writing, including price, payment stages and timing. Because they are made to your brief, they can’t be returned for a change of mind.",
      ],
    },
    {
      title: "Payment",
      body: [
        "Payment methods are shown when you place an order. We don’t store card details; payments are handled by our payment provider. We issue a GST invoice for every India order.",
      ],
    },
    {
      title: "Delivery, cancellations and returns",
      body: ["Delivery is covered in our [shipping policy](/legal/shipping); cancellations, returns and refunds in our [returns policy](/legal/returns)."],
    },
    {
      title: "Using and caring for your piece",
      body: [
        "Use each piece as described on its page. Our pieces are decorative and light-duty furniture, not toys, and are not suitable for small children to play with.",
        "They are made of printed plastic with a painted finish: keep them away from heat sources and long hours of direct sun, which can soften or fade them. Wipe with a soft, dry or slightly damp cloth; don’t use solvents.",
      ],
    },
    {
      title: "Using this website",
      body: [
        "You may browse, share links to and order from this site for personal use. Don’t copy, scrape or reuse its content commercially, try to break or overload it, or use it for anything unlawful.",
      ],
    },
    {
      title: "Copyright and trademarks",
      body: [
        `© ${COPYRIGHT_YEAR} ${C.legalName}. All rights reserved. The designs of our pieces, the photographs, text, graphics and the look of this site are protected by copyright under the Copyright Act, 1957 and international treaties. You may not reproduce, copy or make our designs or images without our written permission.`,
        `Organised Octopus™ and the Organised Octopus logo are trademarks of ${C.trademarkOwner}, used by ${C.legalName} with permission. They may not be used without written permission.`,
      ],
    },
    {
      title: "Our responsibility",
      body: [
        "Nothing in these terms limits your rights as a consumer under the Consumer Protection Act, 2019 or, for US customers, the consumer laws of your state.",
        "Otherwise, to the extent the law allows, we’re not responsible for losses that weren’t foreseeable, for business losses, or for damage caused by using a piece other than as described. Our total liability for an order is limited to the amount you paid for it.",
      ],
    },
    {
      title: "Disputes",
      body: [
        `Please contact us first: most things are solved quickly. If you’re not satisfied, you can contact our grievance officer (see [company details](/legal/company)).`,
        `These terms are governed by the laws of India. Subject to your right as a consumer to bring a complaint where you live or work, the courts at ${C.courts} have jurisdiction.`,
      ],
    },
    {
      title: "Changes",
      body: ["We may update these terms. The version on this page on the day you place an order applies to that order."],
    },
    { title: "Contact", body: [contactLine] },
  ],
};

const privacy: LegalPage = {
  slug: "privacy",
  title: "Privacy policy",
  short: "Privacy",
  intro: `This policy explains what personal data ${C.legalName} (“Organised Octopus”, “we”) collects through organisedoctopus.com and our orders, why, and your rights. We collect as little as we can.`,
  sections: [
    {
      title: "Who is responsible",
      body: [
        `${C.legalName}, ${C.placeOfBusiness}, is responsible for your personal data (the “data fiduciary” under India’s Digital Personal Data Protection Act, 2023). Questions go to our grievance officer, below.`,
      ],
    },
    {
      title: "What we collect",
      body: [
        [
          "Your email address, if you sign up to hear about new pieces or ask to be told when a piece is back.",
          "If you create an account: your email address, and the name, phone number and delivery address you save in your profile.",
          "If you order or ask about a piece: your name, email, phone number, delivery address and what you ordered. Payment is handled by our payment provider; we don’t see or store card details.",
          "Anything you send us by email, WhatsApp or Instagram.",
          "Your country, worked out from your IP address when you first visit, to open the right store. We don’t store your IP address.",
        ],
        "We don’t use advertising or analytics trackers, and we don’t sell or rent your personal data.",
      ],
    },
    {
      title: "Cookies and storage on your device",
      body: [
        "We use a few small, necessary settings, and nothing for advertising or tracking:",
        [
          "oo_cc: the store you chose (India or United States), kept for a year.",
          "oo_cc_auto: the country detected from your IP address, kept for a day so we don’t look it up on every page.",
          "oo_theme: the colour theme you picked, kept for a year.",
          "Your cart, kept in your browser’s local storage until you clear it.",
          "If you sign in: your session, kept in your browser so you stay signed in until you sign out.",
        ],
      ],
    },
    {
      title: "Why we use it",
      body: [
        [
          "To show you the right store, and remember your cart and settings.",
          "To process, deliver and support your orders, and to issue invoices (keeping records as tax law requires).",
          "To send the emails you asked for: one email when a piece is back, or occasional news of new pieces. Every email lets you stop them.",
          "To answer your messages, and to protect the site against misuse.",
        ],
        "We rely on your consent for emails you sign up to, and on the uses the law allows for carrying out an order you ask for and meeting legal obligations. You can withdraw consent at any time; it doesn’t affect what we did before.",
      ],
    },
    {
      title: "Who we share it with",
      body: [
        "Only with services that help us run the shop, each for its own purpose:",
        [
          "FormSubmit, which delivers sign-up emails to our inbox.",
          "GitHub Pages, which hosts this site and keeps standard server logs.",
          "country.is, which tells us the country of your IP address.",
          "Supabase, which stores accounts, profiles and orders, and sends sign-in emails.",
          "Our payment provider, when online payment is in use.",
          "Courier companies, to deliver your order.",
          "Authorities, where the law requires it.",
        ],
        "Some of these are outside India, mainly in the United States. We share only what each needs.",
      ],
    },
    {
      title: "How long we keep it",
      body: [
        "Sign-up emails until you unsubscribe. Your account and profile until you ask us to delete them. Order records for 8 years, as Indian tax law requires. Messages for as long as needed to help you. Then we delete them.",
      ],
    },
    {
      title: "Your rights",
      body: [
        "You can ask us to show you the personal data we hold about you, correct or update it, delete it (unless we must keep it by law), or stop using it for emails. You can also withdraw consent, nominate someone to act for you, and complain to our grievance officer.",
        "If you’re not satisfied with our answer, you can complain to the Data Protection Board of India.",
        "US residents: we don’t sell or share personal information for targeted advertising. You can ask to know, correct or delete what we hold, and we won’t treat you differently for asking.",
        `To make a request, ${contactLine.charAt(0).toLowerCase()}${contactLine.slice(1)} We reply within 30 days.`,
      ],
    },
    {
      title: "Children",
      body: ["This site and our shop are for adults. We don’t knowingly collect personal data from anyone under 18."],
    },
    {
      title: "Security",
      body: ["The site runs over HTTPS, and access to orders and messages is limited to the people who make and send your pieces. No system is perfectly secure; if a breach affects you, we’ll tell you and the authorities as the law requires."],
    },
    {
      title: "Grievance officer",
      body: [
        `${C.grievanceOfficer.name}, ${C.grievanceOfficer.role}, ${C.legalName}, ${C.placeOfBusiness}. Email [${C.email}](mailto:${C.email}). We acknowledge complaints within 48 hours and resolve them within one month.`,
      ],
    },
    {
      title: "Changes",
      body: ["We’ll post any change to this policy here, with a new date, and tell you by email if it affects you significantly."],
    },
  ],
};

const shipping: LegalPage = {
  slug: "shipping",
  title: "Shipping and delivery",
  short: "Shipping",
  intro: "How your piece gets from our studio in Anantapur to you.",
  sections: [
    {
      title: "Where we deliver",
      body: [
        "The India store delivers anywhere in India. The US store delivers within the United States. Neither store ships to other countries, and an order from one store can’t be sent to the other’s country.",
      ],
    },
    {
      title: "When it ships",
      body: [
        "Ready pieces are dispatched within 5 working days of payment. Made-to-order pieces take a few weeks to make: we confirm the expected dispatch date before you pay, and keep you posted.",
        "Delivery then usually takes 3 to 10 working days in India, depending on where you are. We send tracking details as soon as your piece is on its way.",
      ],
    },
    {
      title: "Delivery charges",
      body: [
        "Delivery charges depend on the piece’s size and your address and are always shown before you confirm an order. Large pieces may travel by surface freight and need someone at the address to receive them.",
        "US orders: any sales tax, duties or import charges are shown before you confirm.",
      ],
    },
    {
      title: "Packing",
      body: ["Each piece is wrapped and packed by hand to travel safely. Please keep the packaging until you’ve checked your piece."],
    },
    {
      title: "When it arrives",
      body: [
        "Please check the parcel on delivery. If it’s damaged, note it with the courier if you can, take photos of the box and the piece, and tell us within 48 hours. See our [returns policy](/legal/returns) for what happens next.",
      ],
    },
    {
      title: "If a delivery fails",
      body: [
        "Please give a complete address and a phone number the courier can reach. If a parcel comes back to us because the address was wrong or no one could receive it, we’ll arrange to send it again; the extra delivery charge is yours.",
      ],
    },
    { title: "Questions", body: [customerContact] },
  ],
};

const returns: LegalPage = {
  slug: "returns",
  title: "Returns, refunds and cancellations",
  short: "Returns & refunds",
  intro: "Every piece is made by hand, often just for you. If something isn’t right, we’ll make it right.",
  sections: [
    {
      title: "Cancelling your order",
      body: [
        "You can cancel for a full refund any time before we start making your piece or, for a ready piece, before it’s dispatched. Just send us a message.",
        "Once we’ve started making a made-to-order piece or a commission, we can’t cancel it, because it’s being made just for you. If we’re ever unable to finish or deliver your piece, you’ll get a full refund.",
      ],
    },
    {
      title: "If your piece arrives damaged or isn’t right",
      body: [
        "If your piece arrives damaged, has a fault, or isn’t what you ordered, let us know within 48 hours of delivery and send us a few photos of the piece and its packaging. We’ll repair or replace it, or give you a full refund, and we’ll arrange and pay for the collection.",
        "Small variations in colour, texture and finish are part of every handmade piece, so we don’t treat them as faults.",
      ],
    },
    {
      title: "If you change your mind",
      body: [
        "Ready pieces can come back within 7 days of delivery, unused and in their original packaging. Drop us a message first and we’ll send you the return address. The return shipping is yours to arrange; we refund the full price of the piece once it’s back with us.",
        "Made-to-order pieces and commissions are made just for you, so we can’t take them back if you change your mind.",
      ],
    },
    {
      title: "Your refund",
      body: ["Refunds go back to your original payment method within 7 working days of being approved. Your bank may take a few more days to show it."],
    },
    {
      title: "Get in touch",
      body: [customerContact, "Tell us your order details and, if something’s damaged, send a few photos."],
    },
  ],
};

const company: LegalPage = {
  slug: "company",
  title: "Company details",
  short: "Company details",
  intro: `Organised Octopus is the trade name of ${C.legalName}.`,
  sections: [
    {
      title: "The business",
      body: [
        [
          `Legal name: ${C.legalName}`,
          `Trade name: ${C.tradeName}`,
          `Constitution: ${C.constitution}`,
          `LLP identification number (LLPIN): ${C.llpin}, incorporated ${C.incorporated}`,
          `GSTIN: ${C.gstin}`,
          `Udyam registration: ${C.udyam} (micro enterprise)`,
        ],
      ],
    },
    {
      title: "Addresses",
      body: [[`Registered office: ${C.registeredOffice}`, `Principal place of business: ${C.placeOfBusiness}`]],
    },
    {
      title: "Contact",
      body: [[`Email: [${C.email}](mailto:${C.email})`, `Phone and WhatsApp: ${C.phone}`]],
    },
    {
      title: "Grievance officer",
      body: [
        "For complaints about an order, a piece, or your personal data, as required by the Consumer Protection (E-Commerce) Rules, 2020 and the Digital Personal Data Protection Act, 2023:",
        [`${C.grievanceOfficer.name}, ${C.grievanceOfficer.role}`, `Email: [${C.email}](mailto:${C.email})`, `Address: ${C.placeOfBusiness}`],
        "We acknowledge complaints within 48 hours and resolve them within one month.",
      ],
    },
    {
      title: "Copyright and trademarks",
      body: [
        `© ${COPYRIGHT_YEAR} ${C.legalName}. All rights reserved.`,
        `Organised Octopus™ is a trademark of ${C.trademarkOwner}, used by ${C.legalName} with permission.`,
      ],
    },
  ],
};

export const LEGAL_PAGES: LegalPage[] = [terms, privacy, shipping, returns, company];
export const getLegalPage = (slug: string) => LEGAL_PAGES.find((p) => p.slug === slug);
