import type { Metadata } from "next";
import { Champ, Choix } from "@/composants/formulaire/champs";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { membrePourPage } from "@/lib/auth/membre";
import { listerComptes, type Compte } from "@/lib/metier/equipe";
import { clientAdmin } from "@/lib/supabase/admin";
import { attribuerRole, bannir, inviter, nouveauLien, retirerRole, supprimer2fa } from "./actions";
import { FormulaireLien } from "./formulaire-lien";

export const metadata: Metadata = { title: "Équipe" };

function Case({ children }: { children: string }) {
  return (
    <label className="flex items-start gap-3 text-base">
      <input type="checkbox" name="confirme" required className="mt-1 size-5 shrink-0 accent-foret" />
      {children}
    </label>
  );
}

function etatDuCompte(c: Compte): string {
  if (c.banni) return "Banni";
  if (!c.confirme) return "Invitation pas encore utilisée";
  if (!c.doubleAuthentification) return "Double authentification à activer";
  if (!c.role) return "En attente de l’appel de confirmation";
  return c.role === "admin" ? "Administrateur" : "Contributeur";
}

function Gestion({ compte }: { compte: Compte }) {
  return (
    <details className="mt-3">
      <summary className="cursor-pointer font-bold text-foret">Gérer ce compte</summary>
      <div className="mt-4 space-y-8">
        {compte.doubleAuthentification && !compte.role ? (
          <Formulaire action={attribuerRole.bind(null, compte.id)} bouton="Attribuer le rôle" className="space-y-4">
            <Choix nom="role" id={`role-${compte.id}`} libelle="Rôle" options={[
              { valeur: "contributeur", libelle: "Contributeur" },
              { valeur: "admin", libelle: "Administrateur" },
            ]} />
            <Case>Appel de confirmation effectué : la personne a elle-même choisi son mot de passe et activé sa double authentification.</Case>
          </Formulaire>
        ) : null}
        {compte.role ? (
          <Formulaire action={retirerRole.bind(null, compte.id)} bouton="Retirer le rôle" style="secondaire" className="space-y-3"
            confirmation="Retirer tous les droits de ce compte ?" />
        ) : null}
        <FormulaireLien action={nouveauLien.bind(null, compte.id)}
          bouton={compte.confirme ? "Créer un lien de réinitialisation" : "Créer un nouveau lien d’invitation"}>
          <Case>J’ai vérifié l’identité de la personne par un autre canal.</Case>
        </FormulaireLien>
        {compte.doubleAuthentification ? (
          <Formulaire action={supprimer2fa.bind(null, compte.id)} bouton="Supprimer la double authentification" style="danger" className="space-y-4"
            confirmation="Supprimer la double authentification ? Le rôle sera aussi retiré.">
            <Case>Téléphone perdu : j’ai vérifié l’identité de la personne en appel vidéo.</Case>
          </Formulaire>
        ) : null}
        <Formulaire action={bannir.bind(null, compte.id)} bouton="Bannir le compte" style="danger" className="space-y-3"
          confirmation={`Bannir ${compte.nom || compte.email} ? La personne ne pourra plus se connecter.`} />
      </div>
    </details>
  );
}

export default async function Equipe() {
  const membre = await membrePourPage("admin");
  const comptes = await listerComptes(membre, clientAdmin());
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Équipe</h1>
      <ul className="mt-6 space-y-4">
        {comptes.map((compte) => (
          <li key={compte.id} className="border border-filet bg-surface p-5">
            <p className="font-bold">{compte.nom || "Sans nom"}</p>
            <p className="break-all text-base text-discret">{compte.email}</p>
            <p>{etatDuCompte(compte)}{compte.id === membre.id ? " (vous)" : ""}</p>
            {compte.id === membre.id || compte.banni ? null : <Gestion compte={compte} />}
          </li>
        ))}
      </ul>
      <section aria-labelledby="inviter" className="mt-12">
        <h2 id="inviter" className="text-2xl font-bold">Inviter un membre</h2>
        <p className="mb-4 mt-2 text-discret">Le compte est créé sans aucun droit. Vous attribuez le rôle après un appel.</p>
        <FormulaireLien action={inviter} bouton="Créer l’invitation">
          <Champ nom="nom" libelle="Nom complet" required maxLength={120} autoComplete="off" aide="Affiché dans les crédits des fiches." />
          <Champ nom="email" libelle="Adresse e-mail" type="email" required maxLength={254} autoComplete="off" />
        </FormulaireLien>
      </section>
    </div>
  );
}
