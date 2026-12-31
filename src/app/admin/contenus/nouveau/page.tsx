import type { Metadata } from "next";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { membrePourPage } from "@/lib/auth/membre";
import { creerContenu } from "../actions";
import { ChampsContenu } from "../champs-contenu";

export const metadata: Metadata = { title: "Nouveau contenu" };

export default async function NouveauContenu() {
  const { supabase } = await membrePourPage();
  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 text-3xl font-bold">Nouveau contenu éducatif</h1>
      <Formulaire action={creerContenu} bouton="Créer le brouillon">
        <ChampsContenu supabase={supabase} />
      </Formulaire>
    </div>
  );
}
