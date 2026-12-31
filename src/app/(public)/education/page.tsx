import type { Metadata } from "next";
import Link from "next/link";
import { listerContenus } from "@/lib/public/requetes";
import { NIVEAUX } from "@/lib/regions";
import { textes } from "@/textes/fr";

const t = textes.education;
export const revalidate = 3600;
export const metadata: Metadata = { title: t.titre, description: t.description, alternates: { canonical: "/education" } };

export default async function Education() {
  const contenus = await listerContenus();
  return (
    <div className="conteneur py-10">
      <h1 className="text-4xl font-bold">{t.titre}</h1>
      <p className="mt-4 max-w-prose text-discret">{t.description}</p>
      {contenus.length === 0 ? <p className="mt-8">{t.vide}</p> : null}
      {NIVEAUX.map((niveau) => {
        const duNiveau = contenus.filter((c) => c.niveau === niveau);
        return duNiveau.length ? (
          <section key={niveau} className="mt-10">
            <h2 className="text-2xl font-bold">{t.niveaux[niveau]}</h2>
            <ul className="mt-4 divide-y divide-filet">
              {duNiveau.map((c) => (
                <li key={c.slug}>
                  <Link href={`/education/${c.slug}`} className="block py-3 font-bold text-foret underline underline-offset-4">{c.titre_fr}</Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </div>
  );
}
