"use client";

import { Champ } from "@/composants/formulaire/champs";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { verifierCode } from "../../actions";

export function FormulaireCode({ facteurId, suite }: { facteurId: string; suite?: string }) {
  return (
    <Formulaire action={verifierCode} bouton="Valider">
      <input type="hidden" name="facteurId" value={facteurId} />
      {suite ? <input type="hidden" name="suite" value={suite} /> : null}
      <Champ nom="code" libelle="Code à 6 chiffres" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
    </Formulaire>
  );
}
