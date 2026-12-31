"use client";

import { Champ } from "@/composants/formulaire/champs";
import { envoyerPreuve } from "./envoi";
import { FormulaireEnvoi } from "./formulaire-envoi";

export function Preuve({ mediaId, description }: { mediaId: string; description?: string }) {
  const id = `preuve-${mediaId}`;
  return (
    <details className="mt-3">
      <summary className="cursor-pointer font-bold text-foret">
        {description ? "Modifier l’autorisation" : "Ajouter l’autorisation"}
      </summary>
      <div className="mt-4">
        <FormulaireEnvoi
          id={id} accept="application/pdf,image/jpeg,image/png" libelleFichier="Accord signé (PDF, JPEG ou PNG)"
          fichierRequis={false} bouton="Enregistrer l’autorisation" succes="Autorisation enregistrée."
          envoyer={(fichier, champs) => envoyerPreuve(fichier, { ...champs, mediaId })}
        >
          <Champ nom="description" id={`${id}-description`} libelle="Description de l’accord" required maxLength={2000}
            defaultValue={description} aide="Qui a donné son accord, quand et comment." />
        </FormulaireEnvoi>
      </div>
    </details>
  );
}
