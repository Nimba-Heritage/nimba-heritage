import { redirect } from "next/navigation";
import { styleBoutonSecondaire } from "@/composants/formulaire/styles";
import { lireMembre } from "@/lib/auth/membre";
import { seDeconnecter } from "../../actions";

export default async function Attente() {
  const membre = await lireMembre();
  if (!membre) redirect("/connexion");
  if (membre.role) redirect("/admin");
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Compte en attente</h1>
      <p className="mb-6">
        Votre compte est protégé. Il reste une étape : l’administrateur vous appelle pour confirmer votre
        identité, puis vous donne accès.
      </p>
      <form action={seDeconnecter}>
        <button className={styleBoutonSecondaire}>Se déconnecter</button>
      </form>
    </>
  );
}
