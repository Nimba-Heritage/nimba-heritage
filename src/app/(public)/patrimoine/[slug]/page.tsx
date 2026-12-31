import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FichePatrimoine } from "@/composants/fiche-patrimoine";
import { lireFiche } from "@/lib/public/requetes";
import { resumerTexte } from "@/lib/public/resume-texte";

export const revalidate = 3600;
// Aucune fiche n'est générée au build : chacune l'est à sa première visite, puis reste en cache.
export const generateStaticParams = () => [];

type Props = PageProps<"/patrimoine/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const fiche = await lireFiche(slug);
  if (!fiche) return {};
  const description = resumerTexte(fiche.description);
  const image = fiche.medias.find((m) => m.type === "image");
  return {
    title: fiche.titre, description, alternates: { canonical: `/patrimoine/${slug}` },
    ...(image && { openGraph: { title: fiche.titre, description, type: "article", images: [{ url: image.url, alt: image.alt }] } }),
  };
}

export default async function PageFiche({ params }: Props) {
  const fiche = await lireFiche((await params).slug);
  if (!fiche) notFound();
  const lieu = fiche.lieu ? <Link href={fiche.lieu.href} className="underline underline-offset-4">{fiche.lieu.nom}</Link> : null;
  return <div className="conteneur py-10"><FichePatrimoine fiche={{ ...fiche, lieu }} /></div>;
}
