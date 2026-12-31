import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FichePatrimoine } from "@/composants/fiche-patrimoine";
import { membrePourPage } from "@/lib/auth/membre";
import { uuid } from "@/lib/validation";

export const metadata: Metadata = { title: "Aperçu" };

export default async function Apercu({ params }: PageProps<"/admin/fiches/[id]/apercu">) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const { supabase } = await membrePourPage();
  const { data: f, error } = await supabase
    .from("oeuvres")
    .select("*, categories (nom_fr), musees (nom), sites (nom), medias (*)")
    .eq("id", id)
    .order("ordre", { referencedTable: "medias" })
    .maybeSingle();
  if (error) throw error;
  if (!f) notFound();
  const { data: urls } = f.medias.length
    ? await supabase.storage.from("brouillons").createSignedUrls(f.medias.map((m) => m.chemin_brouillon), 3600)
    : { data: [] };
  return (
    <>
      <p className="mb-8 border-l-4 border-jaune bg-surface p-3 text-base">
        Aperçu réservé à l’équipe. Les crédits s’affichent après la publication.{" "}
        <Link href={`/admin/fiches/${id}`} className="font-bold underline underline-offset-4">Retour à la fiche</Link>
      </p>
      <FichePatrimoine
        apercu
        fiche={{
          titre: f.titre_fr, categorie: f.categories.nom_fr, description: f.description_fr,
          contexte: f.contexte_fr, epoque: f.epoque, origine: f.origine, region: f.region,
          lieu: f.musees?.nom ?? f.sites?.nom ?? null, source: f.source, publieeLe: f.publiee_le, credits: [],
          medias: f.medias.flatMap((m, i) => {
            const url = urls?.[i]?.signedUrl;
            return url ? [{ id: m.id, type: m.type, url, alt: m.texte_alt ?? "", legende: m.legende_fr }] : [];
          }),
        }}
      />
    </>
  );
}
