import type { Metadata } from "next";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import "./globals.css";
import "./store.css";

// Organised Octopus brand typefaces (as on organisedoctopus.com).
const display = Funnel_Display({ variable: "--font-oo-display", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const sans = Funnel_Sans({ variable: "--font-oo-sans", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "Organised Octopus | Art that works, made slowly by hand", template: "%s | Organised Octopus" },
  description: "A one-person studio making sculptural pieces for homes and offices. 3D printed, then sanded, painted and finished by hand. Made to order.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} antialiased`}>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
