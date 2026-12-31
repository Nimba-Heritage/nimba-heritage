"use client";

import { useState, type ComponentType } from "react";
import { textes } from "@/textes/fr";
import type { Point } from "./carte";

const t = textes.lieux;

export function AfficherCarte({ points }: { points: Point[] }) {
  const [etat, setEtat] = useState<"attente" | "chargement" | "erreur">("attente");
  const [Carte, setCarte] = useState<ComponentType<{ points: Point[] }> | null>(null);

  if (Carte) return <Carte points={points} />;

  async function charger() {
    setEtat("chargement");
    try {
      const { default: composant } = await import("./carte");
      setCarte(() => composant);
    } catch {
      setEtat("erreur");
    }
  }

  return (
    <div className="border border-filet bg-surface p-6">
      <button
        type="button" onClick={charger} disabled={etat === "chargement"}
        className="cursor-pointer rounded-sm bg-foret px-5 py-2.5 font-bold text-white hover:bg-foret-vif disabled:cursor-wait"
      >
        {etat === "chargement" ? t.chargementCarte : t.afficherCarte}
      </button>
      <p className="mt-3 text-base text-discret" role={etat === "erreur" ? "alert" : undefined}>
        {etat === "erreur" ? t.erreurCarte : t.noteCarte}
      </p>
    </div>
  );
}
