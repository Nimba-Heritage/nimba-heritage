import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageLieu } from "@/composants/page-lieu";
import { lireLieu } from "@/lib/public/requetes";
import { resumerTexte } from "@/lib/public/resume-texte";

export const revalidate = 3600;
export const generateStaticParams = () => [];

type Props = PageProps<"/musees/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lieu = await lireLieu("musee", slug);
  if (!lieu) return {};
  return { title: lieu.nom, description: resumerTexte(lieu.description), alternates: { canonical: `/musees/${slug}` } };
}

export default async function PageMusee({ params }: Props) {
  const lieu = await lireLieu("musee", (await params).slug);
  if (!lieu) notFound();
  return <PageLieu lieu={lieu} />;
}
