"use client";

import { useState, useTransition } from "react";
import { styleBouton } from "@/composants/formulaire/styles";
import { commencerEnrolement, type Enrolement as Etat } from "../../actions";
import { FormulaireCode } from "./formulaire-code";

export function Enrolement({ suite }: { suite?: string }) {
  const [etat, setEtat] = useState<Etat>(null);
  const [enCours, demarrer] = useTransition();

  if (etat && "facteurId" in etat) {
    return (
      <div className="space-y-5">
        <ol className="list-decimal space-y-3 pl-6">
          <li>Dans votre application, choisissez « Ajouter un compte », puis scannez ce code :</li>
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element -- image générée, en data: */}
        <img src={etat.qr} alt="QR code à scanner avec l’application" width={220} height={220} className="bg-white p-2" />
        <details className="text-base">
          <summary className="cursor-pointer">Je ne peux pas scanner le code</summary>
          <p className="mt-2">Saisissez cette clé dans l’application :</p>
          <code className="break-all">{etat.secret}</code>
        </details>
        <FormulaireCode facteurId={etat.facteurId} suite={suite} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p>
        La double authentification protège votre compte même si votre mot de passe est volé. Installez une
        application comme Aegis ou Google Authenticator sur votre téléphone, puis continuez.
      </p>
      <button
        type="button"
        className={styleBouton}
        disabled={enCours}
        onClick={() => demarrer(async () => setEtat(await commencerEnrolement()))}
      >
        {enCours ? "En cours…" : "Afficher le QR code"}
      </button>
      <p role="alert">{etat && "erreur" in etat ? etat.erreur : null}</p>
    </div>
  );
}
