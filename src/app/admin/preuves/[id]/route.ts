import { redirect } from "next/navigation";
import { exigerRole, lireMembre } from "@/lib/auth/membre";
import { uuid } from "@/lib/validation";

/** Télécharge un accord signé. Jamais affiché dans le navigateur. */
export async function GET(_: Request, { params }: RouteContext<"/admin/preuves/[id]">) {
  const introuvable = new Response("Document introuvable", { status: 404 });
  const { id } = await params;
  const membre = await lireMembre();
  try {
    exigerRole(membre, "equipe");
  } catch {
    return introuvable;
  }
  if (!uuid.safeParse(id).success) return introuvable;
  const { data } = await membre.supabase
    .from("medias_autorisations").select("chemin_fichier").eq("id", id).maybeSingle();
  if (!data?.chemin_fichier) return introuvable;
  const { data: lien } = await membre.supabase.storage
    .from("autorisations").createSignedUrl(data.chemin_fichier, 60, { download: true });
  if (!lien) return introuvable;
  redirect(lien.signedUrl);
}
