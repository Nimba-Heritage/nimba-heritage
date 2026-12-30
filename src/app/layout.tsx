import type { Metadata, Viewport } from "next";
import { Source_Sans_3 } from "next/font/google";
import { EnTete } from "@/composants/en-tete";
import { PiedDePage } from "@/composants/pied-de-page";
import { urlSite } from "@/lib/url-site";
import { textes } from "@/textes/fr";
import "./globals.css";

// next/font télécharge la police au build et la sert depuis notre site.
const police = Source_Sans_3({
  variable: "--police",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: urlSite(),
  title: { default: textes.site.nom, template: `%s | ${textes.site.nom}` },
  description: textes.site.description,
  openGraph: { type: "website", locale: "fr_FR", siteName: textes.site.nom },
};

export const viewport: Viewport = { themeColor: "#fafbf6" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${police.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col text-lg leading-relaxed">
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:bg-foret focus:px-4 focus:py-2 focus:text-white"
        >
          {textes.navigation.allerAuContenu}
        </a>
        <EnTete />
        <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <PiedDePage />
      </body>
    </html>
  );
}
