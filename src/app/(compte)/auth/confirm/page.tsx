import { UtiliserLien } from "./utiliser-lien";

export default function Confirmation() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-bold">Bienvenue</h1>
      <p className="mb-5">Ce lien personnel ne sert qu’une fois. Continuez pour choisir votre mot de passe.</p>
      <UtiliserLien />
    </>
  );
}
