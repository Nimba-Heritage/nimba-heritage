import { Champ } from "@/composants/formulaire/champs";
import { Formulaire } from "@/composants/formulaire/formulaire";
import { seConnecter } from "../actions";

export default function Connexion() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Connexion</h1>
      <Formulaire action={seConnecter} bouton="Se connecter">
        <Champ nom="email" libelle="Adresse e-mail" type="email" autoComplete="username" required />
        <Champ nom="motDePasse" libelle="Mot de passe" type="password" autoComplete="current-password" required />
      </Formulaire>
      <p className="mt-6 text-base text-discret">
        Mot de passe oublié ou téléphone perdu : contactez l’administrateur, qui vérifiera votre identité.
      </p>
    </>
  );
}
