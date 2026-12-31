import Image from "next/image";
import Link from "next/link";
import type { Resume } from "@/lib/public/requetes";

type Props = { fiches: Resume[]; niveauTitre?: "h2" | "h3"; premiereImmediate?: boolean };

export function GrilleFiches({ fiches, niveauTitre: Titre = "h3", premiereImmediate = false }: Props) {
  return (
    <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {fiches.map((fiche, i) => (
        <li key={fiche.slug} className="relative">
          {fiche.image ? (
            <Image
              src={fiche.image.url} alt={fiche.image.alt} width={640} height={480}
              // 55vw et non 100vw sur téléphone : photo un peu moins fine, mais bien plus légère en 3G.
              sizes="(min-width: 64rem) 21rem, (min-width: 40rem) 50vw, 55vw"
              loading={premiereImmediate && i === 0 ? "eager" : "lazy"}
              className="mb-3 aspect-[4/3] w-full bg-filet object-cover"
            />
          ) : (
            <div className="mb-3 h-1 w-16 bg-foret" aria-hidden="true" />
          )}
          <Titre className="text-xl font-bold leading-snug">
            {/* Le lien couvre toute la carte, avec un seul arrêt au clavier. */}
            <Link href={`/patrimoine/${fiche.slug}`} className="underline-offset-4 after:absolute after:inset-0 hover:underline">
              {fiche.titre}
            </Link>
          </Titre>
          <p className="text-base text-discret">
            {fiche.categorie}{fiche.region ? `, ${fiche.region}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}
