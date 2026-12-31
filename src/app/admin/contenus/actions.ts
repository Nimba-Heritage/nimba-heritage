"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { executer, type Etat } from "@/lib/auth/action";
import { ErreurUtilisateur } from "@/lib/erreurs";
import { creerSlug } from "@/lib/slug";
import { lireFormulaire, schemaContenu, uuid } from "@/lib/validation";

const actualiserSite = () => revalidatePath("/", "layout");

export async function creerContenu(_: Etat, donnees: FormData): Promise<Etat> {
  return executer("equipe", async ({ supabase }) => {
    const contenu = lireFormulaire(schemaContenu, donnees);
    const base = creerSlug(contenu.titre_fr);
    let resultat = await supabase.from("contenus_educatifs").insert({ ...contenu, slug: base }).select("id").single();
    if (resultat.error?.code === "23505") {
      const slug = `${base}-${crypto.randomUUID().slice(0, 6)}`;
      resultat = await supabase.from("contenus_educatifs").insert({ ...contenu, slug }).select("id").single();
    }
    if (resultat.error) throw resultat.error;
    redirect(`/admin/contenus/${resultat.data.id}`);
  });
}

export async function modifierContenu(id: string, _: Etat, donnees: FormData): Promise<Etat> {
  return executer("equipe", async ({ supabase }) => {
    const { data, error } = await supabase
      .from("contenus_educatifs").update(lireFormulaire(schemaContenu, donnees)).eq("id", uuid.parse(id)).select("id");
    if (error) throw error;
    if (!data.length) throw new ErreurUtilisateur("Contenu introuvable.");
    actualiserSite();
    return "Contenu enregistré.";
  });
}

export async function basculerPublication(id: string, publier: boolean): Promise<Etat> {
  return executer(publier ? "admin" : "equipe", async ({ supabase }) => {
    const { data, error } = await supabase
      .from("contenus_educatifs").update({ est_publiee: publier }).eq("id", uuid.parse(id)).select("id");
    if (error) throw error;
    if (!data.length) throw new ErreurUtilisateur("Contenu introuvable.");
    actualiserSite();
    return publier ? "Contenu publié." : "Contenu dépublié.";
  });
}

export async function supprimerContenu(id: string): Promise<Etat> {
  return executer("admin", async ({ supabase }) => {
    const { error } = await supabase.from("contenus_educatifs").delete().eq("id", uuid.parse(id));
    if (error) throw error;
    actualiserSite();
    redirect("/admin/contenus");
  });
}
