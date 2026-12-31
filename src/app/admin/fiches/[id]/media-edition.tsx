import Image from "next/image";
import { Champ } from "@/composants/formulaire/champs";
import { Formulaire } from "@/composants/formulaire/formulaire";
import type { Tables } from "@/lib/supabase/types";
import { modifierMedia, supprimerMedia } from "../actions";
import { Preuve } from "./preuve";

type Media = Tables<"medias"> & {
  medias_autorisations: { id: string; description: string; chemin_fichier: string | null } | null;
};

type Props = { media: Media; url: string | null; modifiable: boolean; supprimable: boolean };

export function MediaEdition({ media, url, modifiable, supprimable }: Props) {
  const preuve = media.medias_autorisations;
  const champ = (nom: string) => `${nom}-${media.id}`;
  return (
    <article className="border border-filet bg-surface p-5">
      {url && media.type === "image" ? (
        <Image src={url} alt={media.texte_alt ?? ""} width={320} height={240} unoptimized
          className="mb-4 max-h-60 w-auto object-contain" />
      ) : null}
      {url && media.type === "audio" ? <audio controls preload="none" src={url} className="mb-4 w-full" /> : null}

      {modifiable ? (
        <Formulaire action={modifierMedia.bind(null, media.id)} bouton="Enregistrer" style="secondaire" className="space-y-4">
          {media.type === "image" ? (
            <Champ nom="texte_alt" id={champ("alt")} libelle="Texte alternatif" required maxLength={500} defaultValue={media.texte_alt ?? ""} />
          ) : null}
          <Champ nom="legende_fr" id={champ("legende")} libelle="Légende" maxLength={500} defaultValue={media.legende_fr ?? ""} />
          <Champ nom="ordre" id={champ("ordre")} libelle="Position" type="number" min={0} max={999} defaultValue={media.ordre} />
        </Formulaire>
      ) : (
        <p>{media.legende_fr}</p>
      )}

      <div className="mt-6 border-t border-filet pt-4">
        <p>
          <strong>Autorisation : </strong>
          {preuve ? preuve.description : <span className="font-bold text-rouge">manquante</span>}
          {preuve?.chemin_fichier ? (
            <>
              {" "}
              <a href={`/admin/preuves/${preuve.id}`} className="underline underline-offset-4">Télécharger le document</a>
            </>
          ) : null}
        </p>
        {modifiable ? <Preuve mediaId={media.id} description={preuve?.description} /> : null}
      </div>

      {supprimable ? (
        <Formulaire action={supprimerMedia.bind(null, media.id)} bouton="Supprimer ce média" style="danger"
          className="mt-6 space-y-3" confirmation="Supprimer définitivement ce média et sa preuve ?" />
      ) : null}
    </article>
  );
}
