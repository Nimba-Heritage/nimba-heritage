import { Champ, Choix, enOptions, Texte } from "@/composants/formulaire/champs";
import { NIVEAUX } from "@/lib/regions";
import type { ClientSession } from "@/lib/supabase/serveur";
import type { Tables } from "@/lib/supabase/types";

export async function ChampsContenu({ supabase, contenu }: { supabase: ClientSession; contenu?: Tables<"contenus_educatifs"> }) {
  const { data: fiches } = await supabase.from("oeuvres").select("id, titre_fr").order("titre_fr");
  return (
    <>
      <Champ nom="titre_fr" libelle="Titre" required maxLength={200} defaultValue={contenu?.titre_fr} />
      <Choix nom="niveau" libelle="Niveau" required vide="Choisir…" options={enOptions(NIVEAUX)} defaultValue={contenu?.niveau ?? ""} />
      <Texte nom="corps_fr" libelle="Texte" rows={14} defaultValue={contenu?.corps_fr ?? ""} />
      <Texte nom="source" libelle="Sources" rows={4} defaultValue={contenu?.source ?? ""} aide="Obligatoire pour publier." />
      <Choix nom="oeuvre_id" libelle="Fiche liée" vide="Aucune" defaultValue={contenu?.oeuvre_id ?? ""}
        options={(fiches ?? []).map((f) => ({ valeur: f.id, libelle: f.titre_fr }))} />
    </>
  );
}
