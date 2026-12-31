import Image from "next/image";
import type { ReactNode } from "react";
import { textes } from "@/textes/fr";
import { ImageZoom } from "./image-zoom";

const t = textes.fiche;

export type FicheAffichee = {
  titre: string;
  categorie: string;
  description: string | null;
  contexte: string | null;
  epoque: string | null;
  origine: string | null;
  region: string | null;
  lieu: ReactNode;
  source: string | null;
  publieeLe: string | null;
  medias: { id: string; type: string; url: string; alt: string; legende: string | null }[];
  credits: { nom: string; role: string }[];
};

const Paragraphes = ({ texte }: { texte: string }) => (
  <div className="mt-3 max-w-prose whitespace-pre-line">{texte}</div>
);

/** Utilisée par la page publique et par l'aperçu : ce qui est relu est ce qui sera publié. */
export function FichePatrimoine({ fiche, apercu = false }: { fiche: FicheAffichee; apercu?: boolean }) {
  const images = fiche.medias.filter((m) => m.type === "image");
  const sons = fiche.medias.filter((m) => m.type === "audio");
  const reperes = [
    [t.epoque, fiche.epoque],
    [t.origine, fiche.origine],
    [t.region, fiche.region],
    [t.lieu, fiche.lieu],
  ].filter(([, valeur]) => valeur);

  return (
    <article>
      <p className="text-discret">{fiche.categorie}</p>
      <h1 className="mt-1 text-4xl font-bold leading-tight">{fiche.titre}</h1>

      {images.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2">
          {images.map((image, i) => (
            <figure key={image.id} className={i === 0 ? "sm:col-span-2" : undefined}>
              <ImageZoom url={image.url} alt={image.alt}>
                <Image
                  src={image.url} alt={image.alt} width={1200} height={900} unoptimized={apercu}
                  sizes={i === 0 ? "(min-width: 68rem) 65rem, 100vw" : "(min-width: 40rem) 50vw, 100vw"}
                  preload={i === 0} className="aspect-[4/3] w-full bg-surface object-contain"
                />
              </ImageZoom>
              {image.legende ? <figcaption className="mt-2 text-base text-discret">{image.legende}</figcaption> : null}
            </figure>
          ))}
        </div>
      ) : null}

      {reperes.length > 0 ? (
        <dl className="mt-8 grid gap-x-8 gap-y-3 border-y border-filet py-5 sm:grid-cols-2">
          {reperes.map(([libelle, valeur]) => (
            <div key={String(libelle)}>
              <dt className="text-base text-discret">{libelle}</dt>
              <dd>{valeur}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {fiche.description ? <Paragraphes texte={fiche.description} /> : null}
      {fiche.contexte ? (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">{t.contexte}</h2>
          <Paragraphes texte={fiche.contexte} />
        </section>
      ) : null}

      {sons.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">{t.ecouter}</h2>
          {sons.map((son) => (
            <figure key={son.id} className="mt-4">
              <figcaption className="mb-2">{son.legende}</figcaption>
              <audio controls preload="none" src={son.url} className="w-full max-w-prose" />
            </figure>
          ))}
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="text-2xl font-bold">{t.sources}</h2>
        <Paragraphes texte={fiche.source ?? t.sansSource} />
      </section>

      {fiche.credits.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-2xl font-bold">{t.credits}</h2>
          <ul className="mt-3">
            {fiche.credits.map((c) => <li key={`${c.nom}-${c.role}`}>{c.nom}, {c.role}</li>)}
          </ul>
        </section>
      ) : null}
      {fiche.publieeLe ? (
        <p className="mt-8 text-base text-discret">
          {t.publieeLe}{" "}
          <time dateTime={fiche.publieeLe}>
            {new Date(fiche.publieeLe).toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Africa/Conakry" })}
          </time>
        </p>
      ) : null}
    </article>
  );
}
