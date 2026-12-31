import { z } from "zod";
import { ErreurUtilisateur } from "./erreurs";
import { NIVEAUX, REGIONS } from "./regions";

const requis = (nom: string, max = 200) =>
  z.string().trim().min(1, `Le champ « ${nom} » est obligatoire.`).max(max, `« ${nom} » est trop long.`);
const libre = (max = 20_000) => z.string().trim().max(max).transform((v) => v || null);
const choix = z.union([z.literal("").transform(() => null), z.uuid()]);
const region = z.enum(REGIONS, "Choisissez une région.");
const coordonnee = (max: number) =>
  z.string().trim().transform((v) => (v ? Number(v.replace(",", ".")) : null))
    .refine((v) => v === null || (Number.isFinite(v) && Math.abs(v) <= max), "Coordonnée invalide.");

export const uuid = z.uuid();

export const schemaFiche = z.object({
  titre_fr: requis("Titre"),
  categorie_id: z.uuid("Choisissez une catégorie."),
  description_fr: libre(),
  contexte_fr: libre(),
  epoque: libre(200),
  origine: libre(200),
  region: z.union([z.literal("").transform(() => null), region]),
  source: libre(5000),
  musee_id: choix,
  site_id: choix,
  a_la_une: z.literal("on").optional().transform(Boolean),
});

export const schemaContenu = z.object({
  titre_fr: requis("Titre"),
  niveau: z.enum(NIVEAUX, "Choisissez un niveau."),
  corps_fr: libre(50_000),
  source: libre(5000),
  oeuvre_id: choix,
});

export const schemaCategorie = z.object({ nom_fr: requis("Nom"), description_fr: libre() });

const lieu = {
  nom: requis("Nom"),
  region,
  description_fr: libre(),
  source: libre(5000),
  latitude: coordonnee(90),
  longitude: coordonnee(180),
};
const coordonneesCompletes = (l: { latitude: number | null; longitude: number | null }) =>
  (l.latitude === null) === (l.longitude === null);
const MESSAGE_COORDONNEES = "Indiquez la latitude et la longitude, ou aucune des deux.";

export const schemaMusee = z
  .object({ ...lieu, ville: requis("Ville") })
  .refine(coordonneesCompletes, MESSAGE_COORDONNEES);
export const schemaSite = z
  .object({ ...lieu, type: requis("Type") })
  .refine(coordonneesCompletes, MESSAGE_COORDONNEES);

export const schemaInvitation = z.object({
  nom: requis("Nom complet", 120),
  email: z.email("Adresse e-mail invalide.").max(254),
});

export const schemaMotDePasse = z
  .object({
    motDePasse: z.string().min(12, "Choisissez au moins 12 caractères.").max(72, "72 caractères au plus."),
    confirmation: z.string(),
  })
  .refine((v) => v.motDePasse === v.confirmation, "Les deux mots de passe sont différents.");

/** Lit un formulaire. La première erreur devient un message clair. */
export function lireFormulaire<T extends z.ZodType>(schema: T, donnees: FormData): z.output<T> {
  const resultat = schema.safeParse(Object.fromEntries(donnees));
  if (!resultat.success) {
    throw new ErreurUtilisateur(resultat.error.issues[0]?.message ?? "Formulaire invalide.");
  }
  return resultat.data;
}
