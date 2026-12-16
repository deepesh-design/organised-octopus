// The business behind Organised Octopus, as on its registration documents.
// Shown on the legal pages and in the footer.
//
// - Certificate of Incorporation (Form 16, MCA): LLPIN ACR-5690, 22 Sep 2025,
//   registered office as below.
// - GST registration (Form GST REG-06, 31 Jan 2026): GSTIN, trade name
//   "Organised Octopus", principal place of business as below.
// - Udyam registration (12 Feb 2026): micro enterprise; manufacture of
//   plastics products, retail via e-commerce, specialised design.
// - Trademark: word mark ORGANISED OCTOPUS, Class 21, application filed
//   17 Sep 2025 (Form TM-A, Trade Marks Act 1999) by Venkata Deepesh Reddy
//   Kamalapuram. It is an application, not yet a registration, so the mark
//   is shown with ™, never ® (using ® on an unregistered mark is an offence
//   under s.107 of the Act). Switch to ® only once the registration
//   certificate is issued.

export const COMPANY = {
  legalName: "Strataform Innovations LLP",
  tradeName: "Organised Octopus",
  constitution: "Limited Liability Partnership, incorporated under the Limited Liability Partnership Act, 2008",
  llpin: "ACR-5690",
  incorporated: "22 September 2025",
  gstin: "37AFSFS7365H1Z5",
  udyam: "UDYAM-AP-01-0124473",
  registeredOffice: "6-59, Veeranagamma Temple, Ram Nagar, Uma Nagar, Old Town, Anantapur, Andhra Pradesh 515002, India",
  placeOfBusiness: "14/54, Pangal Road, Raptadu, Anantapur, Andhra Pradesh 515002, India",
  email: "contact@organisedoctopus.com",
  phone: "+91 70133 19687",
  /** Required by the Consumer Protection (E-Commerce) Rules, 2020 and the DPDP Act, 2023. */
  grievanceOfficer: { name: "Venkata Deepesh Reddy Kamalapuram", role: "Designated Partner" },
  trademarkOwner: "Venkata Deepesh Reddy Kamalapuram",
  /** City whose courts hear disputes (consumers keep the right to file where they live). */
  courts: "Anantapur, Andhra Pradesh",
} as const;

export const COPYRIGHT_YEAR = 2026;
