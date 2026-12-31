import type { Metadata } from "next";
import Link from "next/link";
import { Champ, Choix, enOptions } from "@/composants/formulaire/champs";
import { styleBouton } from "@/composants/formulaire/styles";
import { GrilleFiches } from "@/composants/grille-fiches";
import { adresseCatalogue, lireFiltres } from "@/lib/public/filtres";
import { chercherFiches, optionsFiltres, PAR_PAGE } from "@/lib/public/requetes";
import { REGIONS } from "@/lib/regions";
import { textes } from "@/textes/fr";

const t = textes.catalogue;

export const metadata: Metadata = {
  title: t.titre, description: t.description,
  alternates: { canonical: "/catalogue" }, // les combinaisons de filtres sont une même page
};

export default async function Catalogue({ searchParams }: PageProps<"/catalogue">) {
  const filtres = lireFiltres(await searchParams);
  const [{ fiches, total }, options] = await Promise.all([chercherFiches(filtres), optionsFiltres()]);
  const filtre = adresseCatalogue(filtres, 1) !== "/catalogue";
  const dernierePage = Math.ceil(total / PAR_PAGE);

  return (
    <div className="conteneur py-10">
      <h1 className="text-4xl font-bold">{t.titre}</h1>
      <form role="search" className="mt-6 grid gap-4 border-y border-filet py-6 sm:grid-cols-2 lg:grid-cols-3">
        <Champ nom="q" libelle={t.recherche} type="search" maxLength={100} defaultValue={filtres.q} />
        <Choix nom="categorie" libelle={t.categorie} vide={t.toutes} options={options.categories} defaultValue={filtres.categorie} />
        <Choix nom="region" libelle={t.region} vide={t.toutes} options={enOptions(REGIONS)} defaultValue={filtres.region} />
        <Choix nom="epoque" libelle={t.epoque} vide={t.toutes} options={options.epoques} defaultValue={filtres.epoque} />
        <Choix nom="lieu" libelle={t.lieu} vide={t.tous} options={options.lieux}
          defaultValue={filtres.lieu ? `${filtres.lieu.type}:${filtres.lieu.id}` : ""} />
        <div className="flex flex-wrap items-end gap-4">
          <button className={styleBouton}>{t.filtrer}</button>
          {filtre ? <Link href="/catalogue" className="py-2 text-base underline underline-offset-4">{t.effacer}</Link> : null}
        </div>
      </form>

      {fiches.length ? (
        <>
          <p className="my-6">{t.resultats(total)}</p>
          <GrilleFiches fiches={fiches} niveauTitre="h2" premiereImmediate />
        </>
      ) : (
        <p className="my-8">{filtre || filtres.page > 1 ? t.aucun : textes.accueil.fichesVide}</p>
      )}

      {dernierePage > 1 ? (
        <nav aria-label={t.pages} className="mt-10 flex justify-between gap-6">
          {filtres.page > 1 ? <Link rel="prev" href={adresseCatalogue(filtres, filtres.page - 1)} className="py-2 underline underline-offset-4">{t.precedent}</Link> : <span />}
          {filtres.page < dernierePage ? <Link rel="next" href={adresseCatalogue(filtres, filtres.page + 1)} className="py-2 underline underline-offset-4">{t.suivant}</Link> : null}
        </nav>
      ) : null}
    </div>
  );
}
