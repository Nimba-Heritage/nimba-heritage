import type { lireLieu } from "@/lib/public/requetes";
import { textes } from "@/textes/fr";
import { GrilleFiches } from "./grille-fiches";

const t = textes.lieux;

export function PageLieu({ lieu }: { lieu: NonNullable<Awaited<ReturnType<typeof lireLieu>>> }) {
  const { latitude, longitude } = lieu;
  return (
    <div className="conteneur py-10">
      <p className="text-discret">{lieu.precision}, {lieu.region}</p>
      <h1 className="mt-1 text-4xl font-bold leading-tight">{lieu.nom}</h1>
      {lieu.description ? <div className="mt-6 max-w-prose whitespace-pre-line">{lieu.description}</div> : null}
      {latitude !== null && longitude !== null ? (
        <p className="mt-6">
          <a href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=13/${latitude}/${longitude}`}
            className="inline-block py-2 font-bold text-foret underline underline-offset-4">
            {t.ouvrirCarte}
          </a>
        </p>
      ) : null}
      {lieu.source ? (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">{t.sources}</h2>
          <div className="mt-3 max-w-prose whitespace-pre-line">{lieu.source}</div>
        </section>
      ) : null}
      <section className="mt-12 border-t border-filet pt-8">
        <h2 className="mb-6 text-2xl font-bold">{t.fiches}</h2>
        {lieu.fiches.length ? <GrilleFiches fiches={lieu.fiches} /> : <p>{t.aucuneFiche}</p>}
      </section>
    </div>
  );
}
