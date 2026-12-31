import type { Metadata } from "next";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { membrePourPage } from "@/lib/auth/membre";
import { creerFiche } from "../actions";
import { ChampsFiche } from "../champs-fiche";

export const metadata: Metadata = { title: "Nouvelle fiche" };

export default async function NouvelleFiche() {
  const { supabase } = await membrePourPage();
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Nouvelle fiche</h1>
      <p className="mb-6 mt-2 text-discret">
        Seuls le titre et la catégorie sont nécessaires pour commencer. Vous ajouterez les photos à l’étape suivante.
      </p>
      <Formulaire action={creerFiche} bouton="Créer le brouillon">
        <ChampsFiche supabase={supabase} />
      </Formulaire>
    </div>
  );
}
