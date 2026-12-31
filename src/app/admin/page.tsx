import Link from "next/link";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { membrePourPage } from "@/lib/auth/membre";
import { blocages } from "@/lib/metier/blocages";
import { fichiersEncoreEnLigne } from "@/lib/metier/incidents";
import { clientAdmin } from "@/lib/supabase/admin";
import { retirerFichiersRestants } from "./fiches/actions";

export default async function TableauDeBord() {
  const membre = await membrePourPage();
  const [brouillons, publiees, contributions, restes] = await Promise.all([
    membre.supabase
      .from("oeuvres")
      .select("id, titre_fr, source, description_fr, medias (type, texte_alt, medias_autorisations (id))")
      .eq("est_publiee", false)
      .order("updated_at", { ascending: false }),
    membre.supabase.from("oeuvres").select("id", { count: "exact", head: true }).eq("est_publiee", true),
    membre.supabase.from("contributions").select("oeuvre_id").eq("profil_id", membre.id),
    membre.role === "admin" ? fichiersEncoreEnLigne(membre, clientAdmin()) : [],
  ]);
  if (brouillons.error) throw brouillons.error;
  const miennes = new Set(contributions.data?.map((c) => c.oeuvre_id));
  // Les fiches auxquelles le membre a contribué passent en premier.
  const fiches = brouillons.data.toSorted((a, b) => Number(miennes.has(b.id)) - Number(miennes.has(a.id)));

  return (
    <>
      <h1 className="text-3xl font-bold">Bonjour{membre.nom ? ` ${membre.nom}` : ""}</h1>
      {restes.length > 0 ? (
        <section role="alert" className="mt-6 border-l-4 border-rouge bg-surface p-4">
          <h2 className="text-xl font-bold">Des fichiers retirés sont encore en ligne</h2>
          <p className="my-3">
            {restes.length} fichier(s) d’une fiche dépubliée n’ont pas pu être supprimés. Réessayez maintenant.
          </p>
          <Formulaire action={retirerFichiersRestants} bouton="Supprimer ces fichiers" style="danger" />
        </section>
      ) : null}
      <p className="mt-4">
        {publiees.count ?? 0} fiche(s) publiée(s), {fiches.length} brouillon(s).
      </p>
      <h2 className="mt-8 text-2xl font-bold">Brouillons</h2>
      {fiches.length === 0 ? <p className="mt-3">Aucun brouillon.</p> : null}
      <ul className="mt-3 divide-y divide-filet">
        {fiches.map((fiche) => {
          const manques = blocages(fiche);
          return (
            <li key={fiche.id} className="py-3">
              <Link href={`/admin/fiches/${fiche.id}`} className="font-bold text-foret underline underline-offset-4">
                {fiche.titre_fr}
              </Link>
              {miennes.has(fiche.id) ? <span className="ml-2 text-base text-discret">ma contribution</span> : null}
              <p className="text-base text-discret">
                {manques.length ? `À compléter : ${manques.join(", ")}.` : "Prête à être publiée."}
              </p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
