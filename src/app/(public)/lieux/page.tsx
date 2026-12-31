import type { Metadata } from "next";
import Link from "next/link";
import { AfficherCarte } from "@/composants/carte/afficher-carte";
import { listerLieux } from "@/lib/public/requetes";
import { textes } from "@/textes/fr";

const t = textes.lieux;
export const revalidate = 3600;
export const metadata: Metadata = { title: t.titre, description: t.description, alternates: { canonical: "/lieux" } };

type Lieu = Awaited<ReturnType<typeof listerLieux>>["musees" | "sites"][number];

function Liste({ titre, lieux }: { titre: string; lieux: Lieu[] }) {
  if (lieux.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold">{titre}</h2>
      <ul className="mt-4 divide-y divide-filet">
        {lieux.map((lieu) => (
          <li key={lieu.href} className="py-3">
            <Link href={lieu.href} className="font-bold text-foret underline underline-offset-4">{lieu.nom}</Link>
            <p className="text-base text-discret">{lieu.precision}, {lieu.region}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function Lieux() {
  const { musees, sites } = await listerLieux();
  const points = [...musees, ...sites].flatMap(({ nom, href, latitude, longitude }) =>
    latitude !== null && longitude !== null ? [{ nom, href, latitude, longitude }] : []);
  return (
    <div className="conteneur py-10">
      <h1 className="mb-6 text-4xl font-bold">{t.titre}</h1>
      {musees.length + sites.length === 0 ? <p>{t.vide}</p> : null}
      {points.length ? <AfficherCarte points={points} /> : null}
      <Liste titre={t.musees} lieux={musees} />
      <Liste titre={t.sites} lieux={sites} />
    </div>
  );
}
