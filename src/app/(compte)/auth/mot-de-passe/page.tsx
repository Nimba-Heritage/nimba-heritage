import { redirect } from "next/navigation";
import { Champ } from "@/composants/formulaire/champs";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { lireMembre } from "@/lib/auth/membre";
import { choisirMotDePasse } from "../../actions";

export default async function MotDePasse() {
  const membre = await lireMembre();
  if (!membre) redirect("/connexion");
  if (!membre.aal2) {
    // Compte déjà protégé : le second facteur est exigé avant de changer le mot de passe.
    const { data } = await membre.supabase.auth.mfa.listFactors();
    if (data?.totp.length) redirect("/connexion/verification?suite=mot-de-passe");
  }
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Choisir un mot de passe</h1>
      <Formulaire action={choisirMotDePasse} bouton="Enregistrer">
        <Champ
          nom="motDePasse" libelle="Nouveau mot de passe" type="password" autoComplete="new-password"
          minLength={12} maxLength={72} required
          aide="12 caractères au moins. Une phrase de plusieurs mots est solide et facile à retenir."
        />
        <Champ nom="confirmation" libelle="Le même mot de passe" type="password" autoComplete="new-password" required />
      </Formulaire>
    </>
  );
}
