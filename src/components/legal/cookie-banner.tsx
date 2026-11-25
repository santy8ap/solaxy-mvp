"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { onConsentPreferences, openConsentPreferences, readConsent, saveConsent, useConsent, type Consent } from "@/lib/client/consent";

/**
 * Aviso de cookies. Aparece hasta que eliges, y otra vez con «Preferencias de cookies». «Rechazar» y «Aceptar» se ven
 * igual: ninguna opción está destacada ni preseleccionada. Sin elegir, no se mide nada.
 */
export function CookieBanner() {
  const consent = useConsent();
  const [reopened, setReopened] = useState(false);
  useEffect(() => onConsentPreferences(() => setReopened(true)), []);
  if (consent === undefined || (consent !== null && !reopened)) return null;

  const choose = (next: Consent) => {
    const before = readConsent();
    saveConsent(next);
    setReopened(false);
    // Si retira el permiso, se recarga para descargar de inmediato el script de medición.
    if (before === "acepta" && next === "rechaza") window.location.reload();
  };

  return (
    <section
      aria-label="Aviso de cookies"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line-strong bg-void/97 px-4 py-4 backdrop-blur-md sm:px-8"
    >
      <div className="mx-auto flex max-w-[1240px] flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-10">
        <p className="max-w-[78ch] text-sm leading-relaxed text-fog">
          Usamos cookies necesarias para que puedas ingresar y para recordar tus preferencias. Si aceptas, también medimos las visitas y la velocidad de la página con Vercel, sin
          publicidad y sin identificarte.{" "}
          <Link href="/cookies" className="link text-ink">
            Qué guardamos
          </Link>
          {consent && <span className="text-mute"> Ahora: {consent === "acepta" ? "aceptaste la medición" : "rechazaste la medición"}.</span>}
        </p>
        <div className="flex shrink-0 gap-3">
          <button type="button" className="btn btn-ghost flex-1 md:flex-none" onClick={() => choose("rechaza")}>
            Rechazar
          </button>
          <button type="button" className="btn btn-ghost flex-1 md:flex-none" onClick={() => choose("acepta")}>
            Aceptar
          </button>
        </div>
      </div>
    </section>
  );
}

/** El enlace del pie para volver a elegir. */
export function CookiePreferencesButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      className={`text-left hover:text-ink ${className}`}
      onClick={openConsentPreferences}
    >
      Preferencias de cookies
    </button>
  );
}
