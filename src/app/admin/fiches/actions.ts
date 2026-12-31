"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { executer, type Etat } from "@/lib/auth/action";
import { ErreurUtilisateur } from "@/lib/erreurs";
import { fichiersEncoreEnLigne } from "@/lib/metier/incidents";
import * as publication from "@/lib/metier/publication";
import { ROLES_CONTRIBUTION } from "@/lib/regions";
import { creerSlug } from "@/lib/slug";
import { clientAdmin } from "@/lib/supabase/admin";
import { lireFormulaire, schemaFiche, uuid } from "@/lib/validation";

// Invalide tout le site : lister les pages concernées une à une finirait par en oublier une.
const actualiserSite = () => revalidatePath("/", "layout");

const EN_LIGNE =
  " Attention : des fichiers sont encore en ligne. L’administrateur est alerté sur le tableau de bord.";

export async function creerFiche(_: Etat, donnees: FormData): Promise<Etat> {
  return executer("equipe", async ({ supabase }) => {
    const fiche = lireFormulaire(schemaFiche, donnees);
    const base = creerSlug(fiche.titre_fr);
    let resultat = await supabase.from("oeuvres").insert({ ...fiche, slug: base }).select("id").single();
    if (resultat.error?.code === "23505") {
      const slug = `${base}-${crypto.randomUUID().slice(0, 6)}`;
      resultat = await supabase.from("oeuvres").insert({ ...fiche, slug }).select("id").single();
    }
    if (resultat.error) throw resultat.error;
    redirect(`/admin/fiches/${resultat.data.id}`);
  });
}

export async function modifierFiche(id: string, _: Etat, donnees: FormData): Promise<Etat> {
  return executer("equipe", async ({ supabase }) => {
    const { data, error } = await supabase
      .from("oeuvres").update(lireFormulaire(schemaFiche, donnees)).eq("id", uuid.parse(id)).select("id");
    if (error) throw error;
    if (!data.length) throw new ErreurUtilisateur("Fiche introuvable.");
    actualiserSite();
    return "Fiche enregistrée.";
  });
}

export async function publier(id: string): Promise<Etat> {
  return executer("admin", async (membre) => {
    try {
      await publication.publierFiche(membre, clientAdmin(), uuid.parse(id));
    } finally {
      actualiserSite(); // même après un échec : la fiche a pu être visible un instant
    }
    return "Fiche publiée.";
  });
}

export async function depublier(id: string): Promise<Etat> {
  return executer("equipe", async (membre) => {
    const complet = await publication.depublierFiche(membre, clientAdmin(), uuid.parse(id));
    actualiserSite();
    return `Fiche dépubliée.${complet ? "" : EN_LIGNE}`;
  });
}

export async function supprimerFiche(id: string): Promise<Etat> {
  return executer("admin", async (membre) => {
    await publication.supprimerFiche(membre, clientAdmin(), uuid.parse(id));
    actualiserSite();
    redirect("/admin/fiches");
  });
}

export async function supprimerMedia(id: string): Promise<Etat> {
  return executer("admin", async (membre) => {
    const complet = await publication.supprimerMedia(membre, clientAdmin(), uuid.parse(id));
    actualiserSite();
    return `Média supprimé.${complet ? "" : EN_LIGNE}`;
  });
}

const schemaMedia = z.object({
  legende_fr: z.string().trim().max(500).transform((v) => v || null),
  texte_alt: z.string().trim().max(500).optional(),
  ordre: z.coerce.number().int().min(0).max(999),
});

export async function modifierMedia(id: string, _: Etat, donnees: FormData): Promise<Etat> {
  return executer("equipe", async ({ supabase }) => {
    const { data, error } = await supabase
      .from("medias").update(lireFormulaire(schemaMedia, donnees)).eq("id", uuid.parse(id)).select("id");
    if (error) throw error;
    if (!data.length) throw new ErreurUtilisateur("Vous n’avez pas le droit de modifier ce média.");
    actualiserSite();
    return "Média enregistré.";
  });
}

export async function declarerContribution(id: string, _: Etat, donnees: FormData): Promise<Etat> {
  return executer("equipe", async (membre) => {
    const { role } = lireFormulaire(z.object({ role: z.enum(ROLES_CONTRIBUTION) }), donnees);
    const { error } = await membre.supabase
      .from("contributions").insert({ oeuvre_id: uuid.parse(id), profil_id: membre.id, role });
    if (error?.code === "23505") throw new ErreurUtilisateur("Vous avez déjà déclaré cette contribution.");
    if (error) throw error;
    actualiserSite();
    return "Contribution enregistrée.";
  });
}

export async function retirerFichiersRestants(): Promise<Etat> {
  return executer("admin", async (membre) => {
    const admin = clientAdmin();
    for (const { oeuvreId, chemin } of await fichiersEncoreEnLigne(membre, admin)) {
      if (!(await publication.retirerFichiersPublics(membre, admin, oeuvreId, [chemin]))) {
        throw new ErreurUtilisateur("La suppression échoue encore. Supprimez le fichier dans Supabase > Storage > publics.");
      }
    }
    actualiserSite();
    return "Fichiers supprimés.";
  });
}
