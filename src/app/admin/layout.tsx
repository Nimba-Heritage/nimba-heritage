import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { styleBoutonSecondaire } from "@/composants/formulaire/styles";
import { membrePourPage } from "@/lib/auth/membre";
import { seDeconnecter } from "../(compte)/actions";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s | Administration" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function LayoutAdmin({ children }: { children: ReactNode }) {
  const membre = await membrePourPage();
  const liens = [
    { href: "/admin", libelle: "Tableau de bord" },
    { href: "/admin/fiches", libelle: "Fiches" },
    { href: "/admin/contenus", libelle: "Éducation" },
    ...(membre.role === "admin"
      ? [
          { href: "/admin/lieux/musees", libelle: "Musées" },
          { href: "/admin/lieux/sites", libelle: "Sites" },
          { href: "/admin/lieux/categories", libelle: "Catégories" },
          { href: "/admin/equipe", libelle: "Équipe" },
          { href: "/admin/journal", libelle: "Journal" },
        ]
      : []),
  ];
  return (
    <>
      <header className="border-b border-filet bg-surface">
        <div className="filet-drapeau" aria-hidden="true" />
        <div className="conteneur flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
          <nav aria-label="Administration">
            <ul className="flex flex-wrap gap-x-5">
              {liens.map(({ href, libelle }) => (
                <li key={href}>
                  <Link href={href} prefetch={false} className="inline-block py-2 font-bold text-foret underline-offset-4 hover:underline">
                    {libelle}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <form action={seDeconnecter} className="flex items-center gap-3">
            <Link href="/" className="py-2 text-base underline underline-offset-4">Voir le site</Link>
            <button className={styleBoutonSecondaire}>Se déconnecter</button>
          </form>
        </div>
      </header>
      <main id="contenu" tabIndex={-1} className="conteneur flex-1 py-8 outline-none">
        {children}
      </main>
    </>
  );
}
