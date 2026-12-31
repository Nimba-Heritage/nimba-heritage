"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { Message } from "@/composants/formulaire/message";
import { styleBouton } from "@/composants/formulaire/styles";
import { utiliserLien } from "../../actions";

/**
 * Le lien ne sert qu'une fois. Un bouton évite que l'aperçu automatique d'une messagerie ne
 * l'utilise avant son destinataire.
 */
export function UtiliserLien() {
  const [etat, envoyer, enCours] = useActionState(utiliserLien, null);

  function soumettre(evenement: FormEvent) {
    evenement.preventDefault();
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const donnees = new FormData();
    donnees.set("jeton", fragment.get("jeton") ?? "");
    donnees.set("type", fragment.get("type") ?? "");
    window.history.replaceState(null, "", window.location.pathname); // hors de l'historique
    startTransition(() => envoyer(donnees));
  }

  return (
    <form onSubmit={soumettre} className="space-y-5">
      <button className={styleBouton} disabled={enCours}>
        {enCours ? "En cours…" : "Continuer"}
      </button>
      <Message etat={etat} />
    </form>
  );
}
