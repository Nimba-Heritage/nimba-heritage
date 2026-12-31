import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { lireContenu } from "@/lib/public/requetes";
import { resumerTexte } from "@/lib/public/resume-texte";
import { textes } from "@/textes/fr";

const t = textes.education;
export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = PageProps<"/education/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const contenu = await lireContenu(slug);
  if (!contenu) return {};
  return { title: contenu.titre_fr, description: resumerTexte(contenu.corps_fr), alternates: { canonical: `/education/${slug}` } };
}

export default async function PageContenu({ params }: Props) {
  const contenu = await lireContenu((await params).slug);
  if (!contenu) notFound();
  return (
    <article className="conteneur py-10">
      <p className="text-discret">{t.niveaux[contenu.niveau as keyof typeof t.niveaux]}</p>
      <h1 className="mt-1 text-4xl font-bold leading-tight">{contenu.titre_fr}</h1>
      <div className="mt-6 max-w-prose whitespace-pre-line">{contenu.corps_fr}</div>
      {/* La base renvoie null si la fiche liée n'est pas publiée. */}
      {contenu.oeuvres ? (
        <p className="mt-8">
          {t.ficheLiee} :{" "}
          <Link href={`/patrimoine/${contenu.oeuvres.slug}`} className="font-bold text-foret underline underline-offset-4">{contenu.oeuvres.titre_fr}</Link>
        </p>
      ) : null}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">{t.sources}</h2>
        <div className="mt-3 max-w-prose whitespace-pre-line">{contenu.source}</div>
      </section>
    </article>
  );
}
