import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { membrePourPage } from "@/lib/auth/membre";
import { uuid } from "@/lib/validation";
import { basculerPublication, modifierContenu, supprimerContenu } from "../actions";
import { ChampsContenu } from "../champs-contenu";

export const metadata: Metadata = { title: "Contenu éducatif" };

export default async function Contenu({ params }: PageProps<"/admin/contenus/[id]">) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const membre = await membrePourPage();
  const { data: contenu, error } = await membre.supabase
    .from("contenus_educatifs").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!contenu) notFound();
  const estAdmin = membre.role === "admin";

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">{contenu.titre_fr}</h1>
      <p className="mt-2">{contenu.est_publiee ? "Publié" : "Brouillon"}</p>
      <div className="my-6">
        {contenu.est_publiee ? (
          <Formulaire action={basculerPublication.bind(null, id, false)} bouton="Dépublier" style="secondaire" className="space-y-3"
            confirmation="Retirer ce contenu du site ?" />
        ) : !contenu.source?.trim() ? (
          <p>Avant de publier, indiquez au moins une source.</p>
        ) : estAdmin ? (
          <Formulaire action={basculerPublication.bind(null, id, true)} bouton="Publier" className="space-y-3"
            confirmation="Avez-vous vérifié les sources ?" />
        ) : (
          <p>Un administrateur peut publier ce contenu.</p>
        )}
      </div>
      <fieldset disabled={contenu.est_publiee && !estAdmin}>
        <legend className="sr-only">Contenu</legend>
        <Formulaire action={modifierContenu.bind(null, id)} bouton="Enregistrer">
          <ChampsContenu supabase={membre.supabase} contenu={contenu} />
        </Formulaire>
      </fieldset>
      {estAdmin ? (
        <Formulaire action={supprimerContenu.bind(null, id)} bouton="Supprimer" style="danger" className="mt-12 space-y-3"
          confirmation={`Supprimer définitivement « ${contenu.titre_fr} » ?`} />
      ) : null}
    </div>
  );
}
