import type { Metadata } from "next";
import Link from "next/link";
import { GrilleFiches } from "@/composants/grille-fiches";
import { fichesAccueil } from "@/lib/public/requetes";
import { textes } from "@/textes/fr";

// Secours : la page est aussi régénérée à chaque publication ou dépublication.
export const revalidate = 3600;

export const metadata: Metadata = { alternates: { canonical: "/" } };

const t = textes.accueil;

export default async function Accueil() {
  const fiches = await fichesAccueil();
  return (
    <div className="conteneur">
      <section className="max-w-3xl py-12 sm:py-20">
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">{t.titre}</h1>
        <p className="mt-5 text-xl text-discret">{t.introduction}</p>
        <Link
          href={fiches.length ? "/catalogue" : "/a-propos"}
          className="mt-8 inline-block rounded-sm bg-foret px-6 py-3 font-bold text-white hover:bg-foret-vif"
        >
          {fiches.length ? t.voirCatalogue : t.enSavoirPlus}
        </Link>
      </section>
      <section aria-labelledby="a-la-une" className="border-t border-filet pt-10">
        <h2 id="a-la-une" className="mb-6 text-2xl font-bold">{t.fichesTitre}</h2>
        {fiches.length ? (
          <>
            <GrilleFiches fiches={fiches} />
            <p className="mt-10">
              <Link href="/catalogue" className="inline-block py-2 font-bold text-foret underline underline-offset-4">{t.toutVoir}</Link>
            </p>
          </>
        ) : (
          <>
            <p>{t.fichesVide}</p>
            <p className="text-discret">{t.fichesVideDetail}</p>
          </>
        )}
      </section>
    </div>
  );
}
