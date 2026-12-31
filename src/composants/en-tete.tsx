import Image from "next/image";
import Link from "next/link";
import { textes } from "@/textes/fr";

const liens = [
  { href: "/catalogue", libelle: textes.navigation.catalogue },
  { href: "/lieux", libelle: textes.navigation.lieux },
  { href: "/education", libelle: textes.navigation.education },
  { href: "/a-propos", libelle: textes.navigation.aPropos },
] as const;

export function EnTete() {
  return (
    <header className="border-b border-filet">
      <div className="filet-drapeau" aria-hidden="true" />
      <div className="conteneur flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-3">
        <Link href="/" className="flex items-center gap-3 text-xl font-bold text-foret">
          {/* Déjà optimisé par scripts/generer-logos.mjs. Texte alternatif vide : le nom suit. */}
          <Image src="/monogramme.webp" alt="" width={60} height={40} unoptimized loading="eager" />
          {textes.site.nom}
        </Link>
        <nav aria-label={textes.navigation.principale}>
          <ul className="flex flex-wrap gap-x-5">
            {liens.map(({ href, libelle }) => (
              <li key={href}>
                <Link href={href} className="inline-block py-2 underline-offset-4 hover:underline">
                  {libelle}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
