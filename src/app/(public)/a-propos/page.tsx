import type { Metadata } from "next";
import { textes } from "@/textes/fr";

const t = textes.aPropos;

export const metadata: Metadata = { title: t.titre, description: t.description };

export default function APropos() {
  return (
    <div className="conteneur py-12">
      <div className="max-w-prose">
        <h1 className="text-4xl font-bold">{t.titre}</h1>
        {t.sections.map((section) => (
          <section key={section.titre} className="mt-10">
            <h2 className="text-2xl font-bold">{section.titre}</h2>
            {section.paragraphes.map((paragraphe) => (
              <p key={paragraphe} className="mt-3">
                {paragraphe}
              </p>
            ))}
          </section>
        ))}
        <section className="mt-10">
          <h2 className="text-2xl font-bold">{t.contactTitre}</h2>
          <p className="mt-3">
            {t.contactTexte}{" "}
            <a href={`mailto:${textes.site.contact}`} className="font-bold text-foret underline underline-offset-4">
              {textes.site.contact}
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
