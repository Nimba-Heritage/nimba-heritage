import type { ReactNode } from "react";
import { EnTete } from "./en-tete";
import { PiedDePage } from "./pied-de-page";

export function CadrePublic({ children }: { children: ReactNode }) {
  return (
    <>
      <EnTete />
      <main id="contenu" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <PiedDePage />
    </>
  );
}
