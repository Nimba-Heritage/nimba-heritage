"use client";

import { styleBouton } from "@/composants/formulaire/styles";
import { textes } from "@/textes/fr";

const t = textes.erreur;

export default function Erreur({ reset }: { reset: () => void }) {
  return (
    <div className="conteneur py-20">
      <h1 className="text-4xl font-bold">{t.titre}</h1>
      <p className="my-4">{t.texte}</p>
      <button type="button" className={styleBouton} onClick={reset}>{t.reessayer}</button>
    </div>
  );
}
