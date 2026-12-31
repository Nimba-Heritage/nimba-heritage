import { Champ, Choix, enOptions, Texte } from "@/composants/formulaire/champs";
import { REGIONS } from "@/lib/regions";
import type { ClientSession } from "@/lib/supabase/serveur";
import type { Tables } from "@/lib/supabase/types";

export async function ChampsFiche({ supabase, fiche }: { supabase: ClientSession; fiche?: Tables<"oeuvres"> }) {
  const [categories, musees, sites] = await Promise.all([
    supabase.from("categories").select("id, nom_fr").order("nom_fr"),
    supabase.from("musees").select("id, nom").order("nom"),
    supabase.from("sites").select("id, nom").order("nom"),
  ]);
  const lieux = (liste: { id: string; nom: string }[] | null) =>
    (liste ?? []).map((l) => ({ valeur: l.id, libelle: l.nom }));

  return (
    <>
      <Champ nom="titre_fr" libelle="Titre" required maxLength={200} defaultValue={fiche?.titre_fr} />
      <Choix
        nom="categorie_id" libelle="Catégorie" required vide="Choisir…" defaultValue={fiche?.categorie_id ?? ""}
        options={(categories.data ?? []).map((c) => ({ valeur: c.id, libelle: c.nom_fr }))}
      />
      <Texte nom="description_fr" libelle="Description" rows={8} defaultValue={fiche?.description_fr ?? ""}
        aide="Ce que c’est, à quoi cela sert, ce que cela signifie." />
      <Texte nom="contexte_fr" libelle="Contexte historique" rows={6} defaultValue={fiche?.contexte_fr ?? ""} />
      <Texte nom="source" libelle="Sources" rows={4} defaultValue={fiche?.source ?? ""}
        aide="Obligatoire pour publier. Une source par ligne : auteur, titre, année ; ou personne interrogée, lieu et date." />
      <div className="grid gap-5 sm:grid-cols-2">
        <Champ nom="epoque" libelle="Époque" maxLength={200} defaultValue={fiche?.epoque ?? ""} />
        <Champ nom="origine" libelle="Origine" maxLength={200} defaultValue={fiche?.origine ?? ""} />
        <Choix nom="region" libelle="Région" vide="Non précisée" options={enOptions(REGIONS)} defaultValue={fiche?.region ?? ""} />
        <Choix nom="musee_id" libelle="Musée" vide="Aucun" options={lieux(musees.data)} defaultValue={fiche?.musee_id ?? ""} />
        <Choix nom="site_id" libelle="Site" vide="Aucun" options={lieux(sites.data)} defaultValue={fiche?.site_id ?? ""} />
      </div>
      <label className="flex items-center gap-3">
        <input type="checkbox" name="a_la_une" defaultChecked={fiche?.a_la_une} className="size-5 accent-foret" />
        Afficher à la une de l’accueil
      </label>
    </>
  );
}
