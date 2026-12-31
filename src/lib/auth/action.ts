import "server-only";
import { unstable_rethrow } from "next/navigation";
import { messageErreur } from "@/lib/erreurs";
import { exigerRole, lireMembre, type Membre } from "./membre";

export type Etat = { ok: boolean; message: string } | null;

/** Enveloppe commune des actions serveur : vérifie l'accès, puis traduit les erreurs. */
export async function executer(
  role: "equipe" | "admin",
  tache: (membre: Membre) => Promise<string>,
): Promise<Etat> {
  try {
    const membre = await lireMembre();
    exigerRole(membre, role);
    return { ok: true, message: await tache(membre) };
  } catch (erreur) {
    unstable_rethrow(erreur); // redirect() et notFound() passent par des exceptions
    return { ok: false, message: messageErreur(erreur) };
  }
}
