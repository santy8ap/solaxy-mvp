"use client";
import { useSyncExternalStore } from "react";

/**
 * La elección sobre las cookies no necesarias: hoy, solo la medición de visitas y de velocidad (Vercel). Se guarda en
 * una cookie propia por 180 días; mientras no hay elección no se mide nada (las casillas empiezan sin marcar).
 */
export type Consent = "acepta" | "rechaza";

export const CONSENT_COOKIE = "xge_consent";
export const CONSENT_MAX_AGE_DAYS = 180;
const CHANGED = "xge:consent";
const REOPEN = "xge:consent-preferences";

/** Lee la elección de una cadena de cookies (`document.cookie`). */
export function parseConsent(cookies: string): Consent | null {
  const match = cookies.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${CONSENT_COOKIE}=`));
  const value = match?.slice(CONSENT_COOKIE.length + 1);
  return value === "acepta" || value === "rechaza" ? value : null;
}

export function readConsent(): Consent | null {
  if (typeof document === "undefined") return null;
  return parseConsent(document.cookie);
}

export function saveConsent(consent: Consent) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${consent}; Max-Age=${CONSENT_MAX_AGE_DAYS * 86_400}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(CHANGED));
}

/** Vuelve a mostrar el aviso para cambiar la elección (el enlace «Preferencias de cookies»). */
export function openConsentPreferences() {
  window.dispatchEvent(new Event(REOPEN));
}

export function onConsentPreferences(listener: () => void) {
  window.addEventListener(REOPEN, listener);
  return () => window.removeEventListener(REOPEN, listener);
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
}

/**
 * La elección actual: «acepta», «rechaza» o null (todavía no elige). En el servidor y antes de hidratar es undefined:
 * así el aviso no parpadea para quien ya eligió.
 */
export function useConsent(): Consent | null | undefined {
  return useSyncExternalStore(subscribe, readConsent, () => undefined);
}
