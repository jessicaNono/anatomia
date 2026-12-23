import type { Metadata } from "next";
import { Fraunces, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { TouchFeedback } from "../components/TouchFeedback";
import { siteUrl } from "./share-metadata";
import "./styles.css";

// Plus Jakarta Sans for the interface, Geist Mono for ontology identifiers, Fraunces (optical-size + softness axes) for names.
const sans = Plus_Jakarta_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });
const display = Fraunces({ subsets: ["latin"], axes: ["SOFT", "opsz"], style: ["normal", "italic"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: "Anatomia",
  icons: {
    icon: { url: "/share/anatomia-icon-v1.png", sizes: "180x180", type: "image/png" },
    apple: { url: "/share/anatomia-icon-v1.png", sizes: "180x180", type: "image/png" },
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${sans.variable} ${mono.variable} ${display.variable}`}>
      {/* Browser extensions can add attributes to body before React hydrates it. */}
      <body suppressHydrationWarning>
        <TouchFeedback />
        {children}
      </body>
    </html>
  );
}
