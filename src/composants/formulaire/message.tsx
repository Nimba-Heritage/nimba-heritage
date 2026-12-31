import type { Etat } from "@/lib/auth/action";

export function Message({ etat }: { etat: Etat }) {
  return (
    <div aria-live="polite">
      {etat?.message ? (
        <p className={`border-l-4 bg-surface px-3 py-2 text-base ${etat.ok ? "border-vert" : "border-rouge"}`}>
          {etat.message}
        </p>
      ) : null}
    </div>
  );
}
