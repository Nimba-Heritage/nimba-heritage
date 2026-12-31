"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { executer, type Etat } from "@/lib/auth/action";
import { creerSlug } from "@/lib/slug";
import { lireFormulaire, schemaCategorie, schemaMusee, schemaSite, uuid } from "@/lib/validation";

const type = z.enum(["musees", "sites", "categories"]);

/** Crée ou modifie un musée, un site ou une catégorie. L'adresse (slug) ne change jamais. */
export async function enregistrer(typeRecu: string, id: string | null, _: Etat, donnees: FormData): Promise<Etat> {
  return executer("admin", async ({ supabase }) => {
    const table = type.parse(typeRecu);
    const cible = id === null ? null : uuid.parse(id);
    let resultat;
    if (table === "musees") {
      const v = lireFormulaire(schemaMusee, donnees);
      resultat = cible
        ? await supabase.from(table).update(v).eq("id", cible).select("id").single()
        : await supabase.from(table).insert({ ...v, slug: creerSlug(v.nom) }).select("id").single();
    } else if (table === "sites") {
      const v = lireFormulaire(schemaSite, donnees);
      resultat = cible
        ? await supabase.from(table).update(v).eq("id", cible).select("id").single()
        : await supabase.from(table).insert({ ...v, slug: creerSlug(v.nom) }).select("id").single();
    } else {
      const v = lireFormulaire(schemaCategorie, donnees);
      resultat = cible
        ? await supabase.from(table).update(v).eq("id", cible).select("id").single()
        : await supabase.from(table).insert({ ...v, slug: creerSlug(v.nom_fr) }).select("id").single();
    }
    if (resultat.error) throw resultat.error;
    revalidatePath("/", "layout");
    if (!cible) redirect(`/admin/lieux/${table}?id=${resultat.data.id}`);
    return "Enregistré.";
  });
}
