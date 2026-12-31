import type { ComponentProps, ReactNode } from "react";
import { styleChamp } from "./styles";

type Commun = {
  nom: string;
  libelle: string;
  aide?: ReactNode;
  required?: boolean;
  /** À préciser quand le même champ apparaît plusieurs fois dans la page. */
  id?: string;
};

function Etiquette({ id, libelle, aide, required, children }: Omit<Commun, "nom"> & { children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-bold">
        {libelle}
        {required ? <span className="text-rouge"> (obligatoire)</span> : null}
      </label>
      {aide ? (
        <p id={`${id}-aide`} className="text-base text-discret">
          {aide}
        </p>
      ) : null}
      {children}
    </div>
  );
}

export function Champ({ nom, id = nom, libelle, aide, ...reste }: Commun & Omit<ComponentProps<"input">, "name">) {
  return (
    <Etiquette id={id} libelle={libelle} aide={aide} required={reste.required}>
      <input id={id} name={nom} aria-describedby={aide ? `${id}-aide` : undefined} className={styleChamp} {...reste} />
    </Etiquette>
  );
}

export function Texte({ nom, id = nom, libelle, aide, ...reste }: Commun & Omit<ComponentProps<"textarea">, "name">) {
  return (
    <Etiquette id={id} libelle={libelle} aide={aide} required={reste.required}>
      <textarea id={id} name={nom} rows={5} aria-describedby={aide ? `${id}-aide` : undefined} className={styleChamp} {...reste} />
    </Etiquette>
  );
}

type Option = { valeur: string; libelle: string };

export function Choix({
  nom, id = nom, libelle, aide, options, vide, ...reste
}: Commun & { options: Option[]; vide?: string } & Omit<ComponentProps<"select">, "name">) {
  return (
    <Etiquette id={id} libelle={libelle} aide={aide} required={reste.required}>
      <select id={id} name={nom} aria-describedby={aide ? `${id}-aide` : undefined} className={styleChamp} {...reste}>
        {vide === undefined ? null : <option value="">{vide}</option>}
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.libelle}
          </option>
        ))}
      </select>
    </Etiquette>
  );
}

export const enOptions = (valeurs: readonly string[]): Option[] =>
  valeurs.map((v) => ({ valeur: v, libelle: v }));
