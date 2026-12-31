import type { Metadata } from "next";
import Link from "next/link";
import { styleBouton } from "@/composants/formulaire/styles";
import { membrePourPage } from "@/lib/auth/membre";

export const metadata: Metadata = { title: "Fiches" };

export default async function Fiches() {
  const { supabase } = await membrePourPage();
  const { data, error } = await supabase
    .from("oeuvres")
    .select("id, titre_fr, est_publiee, categories (nom_fr)")
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Fiches</h1>
        <Link href="/admin/fiches/nouvelle" className={styleBouton}>Nouvelle fiche</Link>
      </div>
      {data.length === 0 ? <p className="mt-6">Aucune fiche pour l’instant.</p> : null}
      <ul className="mt-6 divide-y divide-filet">
        {data.map((fiche) => (
          <li key={fiche.id} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
            <Link href={`/admin/fiches/${fiche.id}`} className="font-bold text-foret underline underline-offset-4">
              {fiche.titre_fr}
            </Link>
            <span className="text-base text-discret">
              {fiche.categories.nom_fr}, {fiche.est_publiee ? "publiée" : "brouillon"}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
