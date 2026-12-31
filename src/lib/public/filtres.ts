import { z } from "zod";
import { REGIONS } from "@/lib/regions";

export type Filtres = {
  q: string;
  categorie: string;
  region: string;
  epoque: string;
  lieu: { type: "musee" | "site"; id: string } | null;
  page: number;
};

type Parametres = Record<string, string | string[] | undefined>;

/** Lit l'adresse du catalogue. Une valeur invalide est ignorée : jamais d'erreur pour le visiteur. */
export function lireFiltres(parametres: Parametres): Filtres {
  const texte = (cle: string, max: number) => {
    const valeur = parametres[cle];
    return typeof valeur === "string" ? valeur.trim().slice(0, max) : "";
  };
  const region = texte("region", 40);
  const [type, id] = texte("lieu", 60).split(":");
  const page = Number(texte("page", 5));
  return {
    q: texte("q", 100),
    categorie: texte("categorie", 100),
    region: (REGIONS as readonly string[]).includes(region) ? region : "",
    epoque: texte("epoque", 200),
    lieu: (type === "musee" || type === "site") && z.uuid().safeParse(id).success ? { type, id: id! } : null,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** Adresse du catalogue avec les filtres actifs, pour la pagination. */
export function adresseCatalogue(filtres: Filtres, page: number): string {
  const { q, categorie, region, epoque, lieu } = filtres;
  const p = new URLSearchParams();
  for (const [cle, valeur] of Object.entries({ q, categorie, region, epoque })) if (valeur) p.set(cle, valeur);
  if (lieu) p.set("lieu", `${lieu.type}:${lieu.id}`);
  if (page > 1) p.set("page", String(page));
  const suite = p.toString();
  return suite ? `/catalogue?${suite}` : "/catalogue";
}
