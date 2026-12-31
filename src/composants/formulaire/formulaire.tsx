"use client";

import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import type { Etat } from "@/lib/auth/action";
import { Message } from "./message";
import { styleBouton, styleBoutonDanger, styleBoutonSecondaire } from "./styles";

const STYLES = { principal: styleBouton, secondaire: styleBoutonSecondaire, danger: styleBoutonDanger };

type Props = {
  action: (etat: Etat, donnees: FormData) => Promise<Etat>;
  bouton: string;
  style?: keyof typeof STYLES;
  /** Question posée avant une action difficile à annuler. */
  confirmation?: string;
  children?: ReactNode;
  className?: string;
};

export function Formulaire({
  action, bouton, style = "principal", confirmation, children, className = "space-y-5",
}: Props) {
  const [etat, envoyer, enCours] = useActionState(action, null);

  // React vide les champs après l'action d'un formulaire, même en cas d'erreur.
  // L'envoi manuel garde la saisie.
  function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    if (confirmation && !window.confirm(confirmation)) return;
    const donnees = new FormData(evenement.currentTarget);
    startTransition(() => envoyer(donnees));
  }

  return (
    <form action={envoyer} onSubmit={soumettre} className={className}>
      {children}
      <button type="submit" disabled={enCours} className={STYLES[style]}>
        {enCours ? "En cours…" : bouton}
      </button>
      <Message etat={etat} />
    </form>
  );
}
