import { textes } from "@/textes/fr";

export function PiedDePage() {
  return (
    <footer className="mt-16 bg-foret text-white">
      <div className="conteneur flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 py-8">
        <p>
          <strong>{textes.site.nom}</strong>
          <br />
          {textes.site.devise}
        </p>
        <a href={`mailto:${textes.site.contact}`} className="py-2 underline underline-offset-4 focus-visible:outline-white">
          {textes.site.contact}
        </a>
      </div>
    </footer>
  );
}
