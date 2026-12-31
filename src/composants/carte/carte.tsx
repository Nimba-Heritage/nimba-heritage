"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { textes } from "@/textes/fr";

export type Point = { nom: string; href: string; latitude: number; longitude: number };

/** Chargé uniquement quand le visiteur demande la carte (voir afficher-carte.tsx). */
export default function Carte({ points }: { points: Point[] }) {
  const conteneur = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const carte = L.map(conteneur.current!, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(carte);
    for (const point of points) {
      // Un élément du DOM et non du HTML : un nom de lieu ne peut pas injecter de code.
      const lien = document.createElement("a");
      lien.href = point.href;
      lien.textContent = point.nom;
      L.marker([point.latitude, point.longitude], {
        title: point.nom, alt: point.nom,
        icon: L.divIcon({ className: "repere-carte", iconSize: [22, 22] }),
      }).bindPopup(lien).addTo(carte);
    }
    carte.fitBounds(L.latLngBounds(points.map((p) => [p.latitude, p.longitude])), { padding: [40, 40], maxZoom: 11 });
    return () => { carte.remove(); };
  }, [points]);

  return <div ref={conteneur} role="region" aria-label={textes.lieux.carte} className="isolate h-[28rem] max-h-[70vh] w-full" />;
}
