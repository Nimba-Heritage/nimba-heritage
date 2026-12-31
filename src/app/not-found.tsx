import type { Metadata } from "next";
import Link from "next/link";
import { CadrePublic } from "@/composants/cadre-public";
import { textes } from "@/textes/fr";

const t = textes.introuvable;

export const metadata: Metadata = { title: t.titre };

export default function Introuvable() {
  return (
    <CadrePublic>
      <div className="conteneur py-20">
      <h1 className="text-4xl font-bold">{t.titre}</h1>
      <p className="mt-4">{t.texte}</p>
      <Link href="/" className="mt-6 inline-block py-2 font-bold text-foret underline underline-offset-4">
        {t.retour}
      </Link>
      </div>
    </CadrePublic>
  );
}
