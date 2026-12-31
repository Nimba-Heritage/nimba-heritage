import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { textes } from "@/textes/fr";

export const metadata: Metadata = {
  title: "Espace équipe",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Rendu à chaque requête : la CSP contient un nonce.
export const dynamic = "force-dynamic";

export default function LayoutCompte({ children }: { children: ReactNode }) {
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-md flex-1 px-5 py-10 outline-none">
      <p className="mb-8 flex items-center gap-3 font-bold text-foret">
        <Image src="/monogramme.webp" alt="" width={60} height={40} unoptimized loading="eager" />
        {textes.site.nom}, espace équipe
      </p>
      {children}
    </main>
  );
}
