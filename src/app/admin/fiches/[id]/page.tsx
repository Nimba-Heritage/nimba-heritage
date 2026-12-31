import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Choix, enOptions } from "@/composants/formulaire/champs";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { membrePourPage } from "@/lib/auth/membre";
import { blocages } from "@/lib/metier/blocages";
import { ROLES_CONTRIBUTION } from "@/lib/regions";
import { uuid } from "@/lib/validation";
import { declarerContribution, depublier, modifierFiche, publier, supprimerFiche } from "../actions";
import { ChampsFiche } from "../champs-fiche";
import { AjoutMedia } from "./ajout-media";
import { MediaEdition } from "./media-edition";

export const metadata: Metadata = { title: "Fiche" };

export default async function Fiche({ params }: PageProps<"/admin/fiches/[id]">) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const membre = await membrePourPage();
  const { data: fiche, error } = await membre.supabase
    .from("oeuvres")
    .select("*, medias (*, medias_autorisations (id, description, chemin_fichier)), contributions (profil_id, role)")
    .eq("id", id)
    .order("ordre", { referencedTable: "medias" })
    .maybeSingle();
  if (error) throw error;
  if (!fiche) notFound();

  // URL temporaires : le bucket brouillons est privé.
  const { data: urls } = fiche.medias.length
    ? await membre.supabase.storage.from("brouillons").createSignedUrls(fiche.medias.map((m) => m.chemin_brouillon), 3600)
    : { data: [] };
  const estAdmin = membre.role === "admin";
  const modifiable = !fiche.est_publiee || estAdmin;
  const manques = blocages(fiche);
  const mesRoles = fiche.contributions.filter((c) => c.profil_id === membre.id).map((c) => c.role);

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">{fiche.titre_fr}</h1>
      <p className="mt-2">
        {fiche.est_publiee ? "Publiée" : "Brouillon"} ·{" "}
        <Link href={`/admin/fiches/${id}/apercu`} className="underline underline-offset-4">Voir l’aperçu</Link>
      </p>

      <section aria-labelledby="publication" className="mt-6 border border-filet bg-surface p-5">
        <h2 id="publication" className="text-xl font-bold">Publication</h2>
        {fiche.est_publiee ? (
          <Formulaire action={depublier.bind(null, id)} bouton="Dépublier" style="secondaire" className="mt-3 space-y-3"
            confirmation="Retirer cette fiche du site ?" />
        ) : manques.length > 0 ? (
          <>
            <p className="mt-2">Avant de publier, il reste à régler :</p>
            <ul className="list-disc pl-6">{manques.map((m) => <li key={m}>{m}</li>)}</ul>
          </>
        ) : estAdmin ? (
          <Formulaire action={publier.bind(null, id)} bouton="Publier" className="mt-3 space-y-3"
            confirmation="Avez-vous vérifié les sources et relu l’aperçu ?" />
        ) : (
          <p className="mt-2">La fiche est complète. Un administrateur peut la publier.</p>
        )}
        {fiche.est_publiee && !estAdmin ? (
          <p className="mt-3 text-base text-discret">Pour corriger une fiche publiée, contactez l’administrateur.</p>
        ) : null}
      </section>

      <section aria-labelledby="texte" className="mt-10">
        <h2 id="texte" className="mb-4 text-2xl font-bold">Texte</h2>
        <fieldset disabled={!modifiable}>
          <legend className="sr-only">Contenu de la fiche</legend>
          <Formulaire action={modifierFiche.bind(null, id)} bouton="Enregistrer">
            <ChampsFiche supabase={membre.supabase} fiche={fiche} />
          </Formulaire>
        </fieldset>
      </section>

      <section aria-labelledby="medias" className="mt-12">
        <h2 id="medias" className="text-2xl font-bold">Photos et enregistrements</h2>
        <ul className="mt-4 space-y-6">
          {fiche.medias.map((media, i) => (
            <li key={media.id}>
              <MediaEdition media={media} url={urls?.[i]?.signedUrl ?? null} modifiable={modifiable} supprimable={estAdmin} />
            </li>
          ))}
        </ul>
        {fiche.est_publiee ? (
          <p className="mt-4 text-discret">Pour ajouter un média, dépubliez d’abord la fiche.</p>
        ) : (
          <AjoutMedia oeuvreId={id} />
        )}
      </section>

      <section aria-labelledby="contribution" className="mt-12">
        <h2 id="contribution" className="text-2xl font-bold">Ma contribution</h2>
        <p className="mt-2">
          {mesRoles.length ? `Déclarée : ${mesRoles.join(", ")}.` : "Votre nom apparaîtra dans les crédits de la fiche."}
        </p>
        {modifiable ? (
          <Formulaire action={declarerContribution.bind(null, id)} bouton="Déclarer" style="secondaire" className="mt-4 space-y-4">
            <Choix nom="role" libelle="J’ai fait" options={enOptions(ROLES_CONTRIBUTION)} />
          </Formulaire>
        ) : null}
      </section>

      {estAdmin ? (
        <section aria-labelledby="suppression" className="mt-12 border-t border-filet pt-6">
          <h2 id="suppression" className="text-2xl font-bold">Supprimer</h2>
          <Formulaire action={supprimerFiche.bind(null, id)} bouton="Supprimer la fiche" style="danger" className="mt-4 space-y-3"
            confirmation={`Supprimer définitivement « ${fiche.titre_fr} », ses médias et leurs preuves ?`} />
        </section>
      ) : null}
    </div>
  );
}
