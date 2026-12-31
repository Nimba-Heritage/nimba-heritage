"use client";

import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import { styleBoutonSecondaire, styleChamp } from "@/composants/formulaire/styles";
import type { EtatLien } from "./actions";

type Props = {
  action: (etat: EtatLien, donnees: FormData) => Promise<EtatLien>;
  bouton: string;
  children: ReactNode;
};

export function FormulaireLien({ action, bouton, children }: Props) {
  const [etat, envoyer, enCours] = useActionState(action, null);
  const [copie, setCopie] = useState(false);

  function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const donnees = new FormData(evenement.currentTarget);
    setCopie(false);
    startTransition(() => envoyer(donnees));
  }

  return (
    <form onSubmit={soumettre} className="space-y-4">
      {children}
      <button disabled={enCours} className={styleBoutonSecondaire}>{enCours ? "En cours…" : bouton}</button>
      <div aria-live="polite">
        {etat && "erreur" in etat ? <p className="border-l-4 border-rouge px-3 py-2 text-base">{etat.erreur}</p> : null}
        {etat && "lien" in etat ? (
          <div className="space-y-3 border-l-4 border-jaune bg-fond p-4 text-base">
            <p>
              <strong>Ce lien ne s’affichera qu’une fois.</strong> Il vaut un mot de passe pendant une heure.
              Message privé direct uniquement, à supprimer après usage.
            </p>
            <input readOnly value={etat.lien} aria-label="Lien à transmettre" className={styleChamp} onFocus={(e) => e.target.select()} />
            <button type="button" className={styleBoutonSecondaire}
              onClick={() => navigator.clipboard.writeText(etat.lien).then(() => setCopie(true))}>
              {copie ? "Copié" : "Copier le lien"}
            </button>
          </div>
        ) : null}
      </div>
    </form>
  );
}
