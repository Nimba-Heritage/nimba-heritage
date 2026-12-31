import "server-only";
import { z } from "zod";
import { ErreurUtilisateur, messageErreur } from "@/lib/erreurs";
import { exigerRole, lireMembre, type Membre } from "./membre";

/** Enveloppe des routes API de l'équipe : origine, session, rôle, erreurs. */
export function routeEquipe(traiter: (membre: Membre, requete: Request) => Promise<object>) {
  return async (requete: Request): Promise<Response> => {
    try {
      // Next.js protège les actions serveur contre le CSRF, pas les routes.
      const origine = requete.headers.get("origin");
      const hote = requete.headers.get("x-forwarded-host") ?? requete.headers.get("host");
      if (!origine || new URL(origine).host !== hote) {
        throw new ErreurUtilisateur("Requête refusée.", 403);
      }
      const membre = await lireMembre();
      exigerRole(membre, "equipe");
      return Response.json(await traiter(membre, requete));
    } catch (erreur) {
      if (erreur instanceof z.ZodError || erreur instanceof SyntaxError) {
        return Response.json({ message: "Formulaire incomplet ou invalide." }, { status: 400 });
      }
      const statut = erreur instanceof ErreurUtilisateur ? erreur.statut : 400;
      return Response.json({ message: messageErreur(erreur) }, { status: statut });
    }
  };
}
