import type { Metadata } from "next";
import Link from "next/link";
import { Choix } from "@/composants/formulaire/champs";
import { styleBoutonSecondaire } from "@/composants/formulaire/styles";
import { membrePourPage } from "@/lib/auth/membre";
import { uuid } from "@/lib/validation";

export const metadata: Metadata = { title: "Journal" };

const PAR_PAGE = 50;
const ACTIONS: Record<string, string> = {
  publication: "Publication",
  depublication: "Dépublication",
  suppression: "Suppression",
  changement_role: "Changement de rôle",
  invitation: "Invitation",
  generation_lien: "Lien généré",
  bannissement: "Bannissement",
  suppression_2fa: "2FA supprimée",
  echec_suppression_fichier: "Fichier non supprimé",
};

export default async function Journal({ searchParams }: PageProps<"/admin/journal">) {
  const { supabase } = await membrePourPage("admin");
  const parametres = await searchParams;
  const action = typeof parametres.action === "string" && parametres.action in ACTIONS ? parametres.action : "";
  const acteur = uuid.safeParse(parametres.acteur).data ?? "";
  const page = Math.max(1, Math.trunc(Number(parametres.page)) || 1);

  let requete = supabase.from("journal_securite").select("*")
    .order("horodatage", { ascending: false }).order("id", { ascending: false })
    .range((page - 1) * PAR_PAGE, page * PAR_PAGE); // une ligne de plus, pour savoir s'il reste une page
  if (action) requete = requete.eq("action", action);
  if (acteur) requete = requete.eq("acteur", acteur);
  const [{ data, error }, profils] = await Promise.all([
    requete, supabase.from("profils").select("id, nom_complet").order("nom_complet"),
  ]);
  if (error) throw error;
  const noms = new Map(profils.data?.map((p) => [p.id, p.nom_complet || "Sans nom"]));
  const lien = (p: number) => `/admin/journal?${new URLSearchParams({ action, acteur, page: String(p) })}`;

  return (
    <>
      <h1 className="text-3xl font-bold">Journal de sécurité</h1>
      <form className="my-6 grid items-end gap-4 sm:grid-cols-3">
        <Choix nom="action" libelle="Action" vide="Toutes" defaultValue={action}
          options={Object.entries(ACTIONS).map(([valeur, libelle]) => ({ valeur, libelle }))} />
        <Choix nom="acteur" libelle="Membre" vide="Tous" defaultValue={acteur}
          options={[...noms].map(([valeur, libelle]) => ({ valeur, libelle }))} />
        <button className={styleBoutonSecondaire}>Filtrer</button>
      </form>
      {data.length === 0 ? <p>Aucune entrée.</p> : null}
      <ul className="divide-y divide-filet">
        {data.slice(0, PAR_PAGE).map((e) => (
          <li key={e.id} className="py-3">
            <p>
              <strong>{ACTIONS[e.action] ?? e.action}</strong>, par{" "}
              {e.acteur ? (noms.get(e.acteur) ?? "un compte supprimé") : "le dashboard Supabase"}
            </p>
            <p className="break-words text-base text-discret">
              <time dateTime={e.horodatage}>
                {new Date(e.horodatage).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Conakry" })}
              </time>
              {" · "}{e.cible_type}
              {e.cible_type === "profils" && e.cible_id ? ` : ${noms.get(e.cible_id) ?? e.cible_id}` : null}
              {Object.entries((e.details ?? {}) as Record<string, unknown>).map(([cle, valeur]) => ` · ${cle} : ${String(valeur ?? "aucun")}`)}
            </p>
          </li>
        ))}
      </ul>
      <nav aria-label="Pages du journal" className="mt-6 flex gap-6">
        {page > 1 ? <Link href={lien(page - 1)} className="underline underline-offset-4">Plus récent</Link> : null}
        {data.length > PAR_PAGE ? <Link href={lien(page + 1)} className="underline underline-offset-4">Plus ancien</Link> : null}
      </nav>
    </>
  );
}
