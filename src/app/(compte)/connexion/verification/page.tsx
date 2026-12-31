import { redirect } from "next/navigation";
import { lireMembre } from "@/lib/auth/membre";
import { Enrolement } from "./enrolement";
import { FormulaireCode } from "./formulaire-code";

export default async function Verification({ searchParams }: PageProps<"/connexion/verification">) {
  const membre = await lireMembre();
  if (!membre) redirect("/connexion");
  const suite = (await searchParams).suite === "mot-de-passe" ? "mot-de-passe" : undefined;
  if (membre.aal2) redirect(suite ? "/auth/mot-de-passe" : "/admin");

  const { data } = await membre.supabase.auth.mfa.listFactors();
  const facteur = data?.totp[0]; // la liste totp ne contient que les facteurs vérifiés

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">
        {facteur ? "Vérification" : "Activer la double authentification"}
      </h1>
      {facteur ? (
        <>
          <p className="mb-5">Ouvrez votre application et saisissez le code affiché pour Nimba Héritage.</p>
          <FormulaireCode facteurId={facteur.id} suite={suite} />
        </>
      ) : (
        <Enrolement suite={suite} />
      )}
    </>
  );
}
