import type { Metadata } from "next";
import Link from "next/link";
import { styleBouton } from "@/composants/formulaire/styles";
import { membrePourPage } from "@/lib/auth/membre";

export const metadata: Metadata = { title: "Contenus éducatifs" };

export default async function Contenus() {
  const { supabase } = await membrePourPage();
  const { data, error } = await supabase
    .from("contenus_educatifs").select("id, titre_fr, niveau, est_publiee").order("updated_at", { ascending: false });
  if (error) throw error;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Contenus éducatifs</h1>
        <Link href="/admin/contenus/nouveau" className={styleBouton}>Nouveau contenu</Link>
      </div>
      {data.length === 0 ? <p className="mt-6">Aucun contenu pour l’instant.</p> : null}
      <ul className="mt-6 divide-y divide-filet">
        {data.map((c) => (
          <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
            <Link href={`/admin/contenus/${c.id}`} className="font-bold text-foret underline underline-offset-4">{c.titre_fr}</Link>
            <span className="text-base text-discret">{c.niveau}, {c.est_publiee ? "publié" : "brouillon"}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
