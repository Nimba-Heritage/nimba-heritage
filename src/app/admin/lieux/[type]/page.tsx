import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Champ, Choix, enOptions, Texte } from "@/composants/formulaire/champs";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { membrePourPage } from "@/lib/auth/membre";
import { REGIONS } from "@/lib/regions";
import type { Tables } from "@/lib/supabase/types";
import { enregistrer } from "./actions";

const TITRES = { musees: "Musées", sites: "Sites", categories: "Catégories" } as const;
type Type = keyof typeof TITRES;
type Ligne = Partial<Tables<"musees"> & Tables<"sites"> & Tables<"categories">> & { id: string };

export const metadata: Metadata = { title: "Lieux et catégories" };

export default async function Lieux({ params, searchParams }: PageProps<"/admin/lieux/[type]">) {
  const { type } = await params;
  if (!(type in TITRES)) notFound();
  const table = type as Type;
  const { supabase } = await membrePourPage("admin");
  const { data, error } = await supabase.from(table).select("*").order(table === "categories" ? "nom_fr" : "nom");
  if (error) throw error;
  const lignes = data as Ligne[];
  const { id } = await searchParams;
  const choisie = lignes.find((l) => l.id === id);

  return (
    <div className="grid gap-10 md:grid-cols-2">
      <section>
        <h1 className="text-3xl font-bold">{TITRES[table]}</h1>
        {lignes.length === 0 ? <p className="mt-4">Rien pour l’instant.</p> : null}
        <ul className="mt-4 divide-y divide-filet">
          {lignes.map((l) => (
            <li key={l.id}>
              <Link href={`/admin/lieux/${table}?id=${l.id}`} aria-current={l.id === choisie?.id ? "true" : undefined}
                className="block py-2 underline-offset-4 hover:underline aria-[current]:font-bold">
                {l.nom ?? l.nom_fr}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-4 text-2xl font-bold">{choisie ? "Modifier" : "Ajouter"}</h2>
        {/* La clé recrée le formulaire quand on change d'élément. */}
        <Formulaire key={choisie?.id ?? "nouveau"} action={enregistrer.bind(null, table, choisie?.id ?? null)} bouton="Enregistrer">
          {table === "categories" ? (
            <Champ nom="nom_fr" libelle="Nom" required maxLength={200} defaultValue={choisie?.nom_fr} />
          ) : (
            <>
              <Champ nom="nom" libelle="Nom" required maxLength={200} defaultValue={choisie?.nom} />
              {table === "musees" ? (
                <Champ nom="ville" libelle="Ville" required maxLength={200} defaultValue={choisie?.ville} />
              ) : (
                <Champ nom="type" libelle="Type" required maxLength={200} defaultValue={choisie?.type}
                  aide="Par exemple : monument, site naturel, architecture." />
              )}
              <Choix nom="region" libelle="Région" required vide="Choisir…" options={enOptions(REGIONS)} defaultValue={choisie?.region ?? ""} />
            </>
          )}
          <Texte nom="description_fr" libelle="Description" defaultValue={choisie?.description_fr ?? ""} />
          {table === "categories" ? null : (
            <>
              <Texte nom="source" libelle="Sources" rows={3} defaultValue={choisie?.source ?? ""} />
              <div className="grid gap-5 sm:grid-cols-2">
                <Champ nom="latitude" libelle="Latitude" inputMode="text" defaultValue={choisie?.latitude ?? ""} aide="Exemple : 9.5092" />
                <Champ nom="longitude" libelle="Longitude" inputMode="text" defaultValue={choisie?.longitude ?? ""} aide="Exemple : -13.7122" />
              </div>
            </>
          )}
        </Formulaire>
        {choisie ? (
          <p className="mt-6"><Link href={`/admin/lieux/${table}`} className="underline underline-offset-4">Ajouter un autre élément</Link></p>
        ) : null}
      </section>
    </div>
  );
}
