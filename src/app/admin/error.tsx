"use client";

import { styleBouton } from "@/composants/formulaire/styles";

export default function Erreur({ reset }: { reset: () => void }) {
  return (
    <>
      <h1 className="text-3xl font-bold">Cette page n’a pas pu s’afficher</h1>
      <p className="my-4">Vérifiez votre connexion, puis réessayez.</p>
      <button type="button" className={styleBouton} onClick={reset}>Réessayer</button>
    </>
  );
}
