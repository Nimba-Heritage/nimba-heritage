import Link from "next/link";
import { textes } from "@/textes/fr";

export default function Accueil() {
  const t = textes.accueil;
  return (
    <div className="conteneur">
      <section className="max-w-3xl py-12 sm:py-20">
        <h1 className="text-4xl font-bold leading-tight sm:text-5xl">{t.titre}</h1>
        <p className="mt-5 text-xl text-discret">{t.introduction}</p>
        <Link
          href="/a-propos"
          className="mt-8 inline-block rounded-sm bg-foret px-6 py-3 font-bold text-white hover:bg-foret-vif"
        >
          {t.enSavoirPlus}
        </Link>
      </section>
      <section aria-labelledby="a-la-une" className="border-t border-filet pt-10">
        <h2 id="a-la-une" className="text-2xl font-bold">
          {t.fichesTitre}
        </h2>
        <p className="mt-4">{t.fichesVide}</p>
        <p className="text-discret">{t.fichesVideDetail}</p>
      </section>
    </div>
  );
}
