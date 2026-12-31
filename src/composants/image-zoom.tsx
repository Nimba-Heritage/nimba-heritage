"use client";

import { useRef, useState, type ReactNode } from "react";
import { textes } from "@/textes/fr";

const t = textes.fiche;
const styleBouton = "cursor-pointer rounded-sm bg-white px-4 py-2 text-base font-bold text-foret";

/** Agrandit une image avec la balise <dialog> du navigateur. Sans JavaScript, le lien ouvre l'image. */
export function ImageZoom({ url, alt, children }: { url: string; alt: string; children: ReactNode }) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const [ouvert, setOuvert] = useState(false);
  const [reelle, setReelle] = useState(false);

  return (
    <>
      <a
        href={url} aria-label={`${t.agrandir} : ${alt}`} className="block cursor-zoom-in"
        onClick={(e) => {
          e.preventDefault();
          setOuvert(true);
          setReelle(false);
          dialogue.current?.showModal();
        }}
      >
        {children}
      </a>
      <dialog
        ref={dialogue} aria-label={alt} onClose={() => setOuvert(false)}
        className="m-0 h-dvh max-h-none w-dvw max-w-none bg-black/95 p-0"
      >
        <div className="fixed right-3 top-3 z-10 flex gap-2">
          <button type="button" className={styleBouton} onClick={() => setReelle(!reelle)}>
            {reelle ? t.ajuster : t.taille}
          </button>
          <button type="button" autoFocus className={styleBouton} onClick={() => dialogue.current?.close()}>
            {t.fermer}
          </button>
        </div>
        <div className="flex size-full overflow-auto">
          {/* La grande image n'est téléchargée qu'à l'ouverture. */}
          {ouvert ? (
            // eslint-disable-next-line @next/next/no-img-element -- fichier d'origine voulu, sans conversion
            <img src={url} alt={alt} className={`m-auto ${reelle ? "max-w-none" : "max-h-full max-w-full object-contain"}`} />
          ) : null}
        </div>
      </dialog>
    </>
  );
}
