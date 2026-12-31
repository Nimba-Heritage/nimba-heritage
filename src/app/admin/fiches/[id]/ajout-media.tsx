"use client";

import { Champ } from "@/composants/formulaire/champs";
import { envoyerAudio, envoyerImage } from "./envoi";
import { FormulaireEnvoi } from "./formulaire-envoi";

const aideAccord = "Qui a donné son accord, quand et comment. Peut être ajouté plus tard, mais avant la publication.";

export function AjoutMedia({ oeuvreId }: { oeuvreId: string }) {
  return (
    <div className="mt-6 grid gap-6 sm:grid-cols-2">
      <section aria-labelledby="ajout-photo" className="border border-filet bg-surface p-5">
        <h3 id="ajout-photo" className="mb-3 text-xl font-bold">Ajouter une photo</h3>
        <FormulaireEnvoi
          id="photo" accept="image/jpeg,image/png,image/webp" libelleFichier="Photo" fichierRequis
          bouton="Envoyer la photo" succes="Photo ajoutée."
          envoyer={(fichier, champs) => envoyerImage(fichier!, { ...champs, oeuvreId })}
        >
          <Champ nom="texteAlt" id="photo-alt" libelle="Texte alternatif" required maxLength={500}
            aide="Décrivez la photo pour une personne qui ne la voit pas." />
          <Champ nom="legende" id="photo-legende" libelle="Légende" maxLength={500} />
          <Champ nom="accord" id="photo-accord" libelle="Autorisation" maxLength={2000} aide={aideAccord} />
        </FormulaireEnvoi>
      </section>
      <section aria-labelledby="ajout-audio" className="border border-filet bg-surface p-5">
        <h3 id="ajout-audio" className="mb-3 text-xl font-bold">Ajouter un enregistrement</h3>
        <FormulaireEnvoi
          id="audio" accept=".mp3,.m4a,audio/mpeg,audio/mp4" libelleFichier="Fichier MP3 ou M4A" fichierRequis
          bouton="Envoyer l’enregistrement" succes="Enregistrement ajouté."
          envoyer={(fichier, champs) => envoyerAudio(fichier!, { ...champs, oeuvreId })}
        >
          <Champ nom="legende" id="audio-legende" libelle="Titre de l’enregistrement" required maxLength={500} />
          <Champ nom="accord" id="audio-accord" libelle="Autorisation" maxLength={2000} aide={aideAccord} />
        </FormulaireEnvoi>
      </section>
    </div>
  );
}
