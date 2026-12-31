import "server-only";
import { cache } from "react";
import type { FicheAffichee } from "@/composants/fiche-patrimoine";
import { clientPublic, urlMedia } from "@/lib/supabase/public";
import type { Filtres } from "./filtres";

/** Lectures des pages publiques. La base ne renvoie que ce qui est publié (policies RLS). */

export const PAR_PAGE = 24;

/** Une adresse mal formée est écartée sans interroger la base. */
const slugValide = (slug: string) => slug.length <= 200 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);

const RESUME =
  "id, slug, titre_fr, region, publiee_le, categories!inner (nom_fr, slug), medias (type, chemin_public, texte_alt, ordre)" as const;

type LigneResume = {
  slug: string;
  titre_fr: string;
  region: string | null;
  categories: { nom_fr: string };
  medias: { type: string; chemin_public: string | null; texte_alt: string | null; ordre: number }[];
};

export type Resume = {
  slug: string; titre: string; categorie: string; region: string | null;
  image: { url: string; alt: string } | null;
};

function resumer(ligne: LigneResume): Resume {
  const image = ligne.medias
    .filter((m) => m.type === "image" && m.chemin_public)
    .sort((a, b) => a.ordre - b.ordre)[0];
  return {
    slug: ligne.slug,
    titre: ligne.titre_fr,
    categorie: ligne.categories.nom_fr,
    region: ligne.region,
    image: image?.chemin_public ? { url: urlMedia(image.chemin_public), alt: image.texte_alt ?? "" } : null,
  };
}

/** Fiches mises à la une par l'équipe, complétées par les plus récentes. */
export async function fichesAccueil(nombre = 6): Promise<Resume[]> {
  const { data, error } = await clientPublic()
    .from("oeuvres").select(RESUME).eq("est_publiee", true)
    .order("a_la_une", { ascending: false }).order("publiee_le", { ascending: false }).limit(nombre);
  if (error) throw error;
  return data.map(resumer);
}

export async function chercherFiches(filtres: Filtres) {
  let requete = clientPublic()
    .from("oeuvres").select(`${RESUME}, musees (slug), sites (slug)`, { count: "exact" }).eq("est_publiee", true);
  if (filtres.q) requete = requete.textSearch("recherche", filtres.q, { type: "websearch", config: "francais" });
  if (filtres.categorie) requete = requete.eq("categories.slug", filtres.categorie);
  if (filtres.region) requete = requete.eq("region", filtres.region);
  if (filtres.epoque) requete = requete.eq("epoque", filtres.epoque);
  if (filtres.lieu) requete = requete.eq(filtres.lieu.type === "musee" ? "musee_id" : "site_id", filtres.lieu.id);

  const debut = (filtres.page - 1) * PAR_PAGE;
  const { data, count, error } = await requete
    .order("publiee_le", { ascending: false }).order("id").range(debut, debut + PAR_PAGE - 1);
  // PGRST103 : page demandée au-delà de la dernière.
  if (error?.code === "PGRST103") return { fiches: [], total: 0 };
  if (error) throw error;
  return { fiches: data.map(resumer), total: count ?? 0 };
}

export async function optionsFiltres() {
  const supabase = clientPublic();
  const [categories, epoques, musees, sites] = await Promise.all([
    supabase.from("categories").select("slug, nom_fr").order("nom_fr"),
    supabase.from("oeuvres").select("epoque").eq("est_publiee", true).not("epoque", "is", null).order("epoque"),
    supabase.from("musees").select("id, nom").order("nom"),
    supabase.from("sites").select("id, nom").order("nom"),
  ]);
  for (const { error } of [categories, epoques, musees, sites]) if (error) throw error;
  return {
    categories: categories.data!.map((c) => ({ valeur: c.slug, libelle: c.nom_fr })),
    epoques: [...new Set(epoques.data!.map((e) => e.epoque!))].map((e) => ({ valeur: e, libelle: e })),
    lieux: [
      ...musees.data!.map((m) => ({ valeur: `musee:${m.id}`, libelle: m.nom })),
      ...sites.data!.map((s) => ({ valeur: `site:${s.id}`, libelle: s.nom })),
    ],
  };
}

type FichePublique = Omit<FicheAffichee, "lieu"> & { lieu: { nom: string; href: string } | null };

// cache() : la page et ses métadonnées partagent la même lecture.
export const lireFiche = cache(async (slug: string): Promise<FichePublique | null> => {
  if (!slugValide(slug)) return null;
  const supabase = clientPublic();
  const { data: f, error } = await supabase
    .from("oeuvres")
    .select("*, categories (nom_fr), musees (nom, slug), sites (nom, slug), medias (id, type, chemin_public, texte_alt, legende_fr, ordre)")
    .eq("slug", slug).eq("est_publiee", true)
    .order("ordre", { referencedTable: "medias" })
    .maybeSingle();
  if (error) throw error;
  if (!f) return null;
  const { data: credits, error: erreurCredits } = await supabase
    .from("credits").select("nom_complet, role").eq("oeuvre_id", f.id).order("nom_complet");
  if (erreurCredits) throw erreurCredits;

  return {
    titre: f.titre_fr, categorie: f.categories.nom_fr, description: f.description_fr, contexte: f.contexte_fr,
    epoque: f.epoque, origine: f.origine, region: f.region, source: f.source, publieeLe: f.publiee_le,
    lieu: f.musees
      ? { nom: f.musees.nom, href: `/musees/${f.musees.slug}` }
      : f.sites ? { nom: f.sites.nom, href: `/sites/${f.sites.slug}` } : null,
    medias: f.medias.flatMap((m) =>
      m.chemin_public
        ? [{ id: m.id, type: m.type, url: urlMedia(m.chemin_public), alt: m.texte_alt ?? "", legende: m.legende_fr }]
        : []),
    credits: credits.map((c) => ({ nom: c.nom_complet ?? "", role: c.role ?? "" })),
  };
});

export async function listerLieux() {
  const supabase = clientPublic();
  const [musees, sites] = await Promise.all([
    supabase.from("musees").select("slug, nom, ville, region, latitude, longitude").order("nom"),
    supabase.from("sites").select("slug, nom, type, region, latitude, longitude").order("nom"),
  ]);
  if (musees.error) throw musees.error;
  if (sites.error) throw sites.error;
  return {
    musees: musees.data.map((m) => ({ ...m, precision: m.ville, href: `/musees/${m.slug}` })),
    sites: sites.data.map((s) => ({ ...s, precision: s.type, href: `/sites/${s.slug}` })),
  };
}

export const lireLieu = cache(async (type: "musee" | "site", slug: string) => {
  if (!slugValide(slug)) return null;
  const supabase = clientPublic();
  const { data, error } = type === "musee"
    ? await supabase.from("musees").select("*").eq("slug", slug).maybeSingle()
    : await supabase.from("sites").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { data: fiches, error: erreurFiches } = await supabase
    .from("oeuvres").select(RESUME).eq("est_publiee", true)
    .eq(type === "musee" ? "musee_id" : "site_id", data.id).order("titre_fr");
  if (erreurFiches) throw erreurFiches;
  return {
    nom: data.nom, region: data.region, precision: "ville" in data ? data.ville : data.type,
    description: data.description_fr, source: data.source,
    latitude: data.latitude, longitude: data.longitude, fiches: fiches.map(resumer),
  };
});

export async function listerContenus() {
  const { data, error } = await clientPublic()
    .from("contenus_educatifs").select("slug, titre_fr, niveau").eq("est_publiee", true).order("titre_fr");
  if (error) throw error;
  return data;
}

export const lireContenu = cache(async (slug: string) => {
  if (!slugValide(slug)) return null;
  const { data, error } = await clientPublic()
    .from("contenus_educatifs").select("titre_fr, corps_fr, niveau, source, oeuvres (slug, titre_fr)")
    .eq("slug", slug).eq("est_publiee", true).maybeSingle();
  if (error) throw error;
  return data;
});

/** Adresses et dates pour le plan du site. */
export async function toutesLesAdresses() {
  const supabase = clientPublic();
  const [fiches, contenus, musees, sites] = await Promise.all([
    supabase.from("oeuvres").select("slug, updated_at").eq("est_publiee", true),
    supabase.from("contenus_educatifs").select("slug, updated_at").eq("est_publiee", true),
    supabase.from("musees").select("slug"),
    supabase.from("sites").select("slug"),
  ]);
  for (const { error } of [fiches, contenus, musees, sites]) if (error) throw error;
  return [
    ...fiches.data!.map((f) => ({ chemin: `/patrimoine/${f.slug}`, modifiee: f.updated_at })),
    ...contenus.data!.map((c) => ({ chemin: `/education/${c.slug}`, modifiee: c.updated_at })),
    ...musees.data!.map((m) => ({ chemin: `/musees/${m.slug}`, modifiee: undefined })),
    ...sites.data!.map((s) => ({ chemin: `/sites/${s.slug}`, modifiee: undefined })),
  ];
}
