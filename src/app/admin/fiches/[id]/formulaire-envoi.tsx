"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { Message } from "@/composants/formulaire/message";
import { styleBoutonSecondaire, styleChamp } from "@/composants/formulaire/styles";
import type { Etat } from "@/lib/auth/action";

type Props = {
  id: string;
  accept: string;
  libelleFichier: string;
  fichierRequis: boolean;
  bouton: string;
  succes: string;
  envoyer: (fichier: File | null, champs: Record<string, string>) => Promise<void>;
  children: ReactNode;
};

export function FormulaireEnvoi({
  id, accept, libelleFichier, fichierRequis, bouton, succes, envoyer, children,
}: Props) {
  const routeur = useRouter();
  const [etat, setEtat] = useState<Etat>(null);
  const [enCours, setEnCours] = useState(false);

  async function soumettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const formulaire = evenement.currentTarget;
    const { fichier, ...champs } = Object.fromEntries(new FormData(formulaire));
    setEnCours(true);
    setEtat(null);
    try {
      const choisi = fichier instanceof File && fichier.size > 0 ? fichier : null;
      await envoyer(choisi, champs as Record<string, string>);
      formulaire.reset();
      setEtat({ ok: true, message: succes });
      routeur.refresh();
    } catch (erreur) {
      const horsLigne = erreur instanceof TypeError;
      setEtat({
        ok: false,
        message: horsLigne ? "Connexion interrompue. Réessayez." : (erreur as Error).message,
      });
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form onSubmit={soumettre} className="space-y-4">
      <div>
        <label htmlFor={`${id}-fichier`} className="font-bold">
          {libelleFichier}
          {fichierRequis ? <span className="text-rouge"> (obligatoire)</span> : null}
        </label>
        <input id={`${id}-fichier`} name="fichier" type="file" accept={accept} required={fichierRequis} className={styleChamp} />
      </div>
      {children}
      <button disabled={enCours} className={styleBoutonSecondaire}>
        {enCours ? "Envoi en cours…" : bouton}
      </button>
      <Message etat={etat} />
    </form>
  );
}
