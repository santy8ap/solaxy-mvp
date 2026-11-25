import Link from "next/link";
import { BRAND } from "@/config/brand";
import { LEGAL, legalFilled } from "@/config/legal";
import { CookiePreferencesButton } from "./cookie-banner";

const LINKS = [
  { href: "/terminos", label: "Términos y Condiciones" },
  { href: "/privacidad", label: "Política de Tratamiento de Datos" },
  { href: "/aviso-de-privacidad", label: "Aviso de privacidad" },
  { href: "/reembolsos", label: "Reembolsos y cancelación" },
  { href: "/cookies", label: "Cookies" },
  { href: "/creditos", label: "Créditos y licencias" },
] as const;

/**
 * Lo legal de cada página pública: quién opera la plataforma, cómo contactarla y las políticas. Los datos de la
 * empresa que siguen pendientes (entre corchetes en config/legal.ts) no se muestran aquí.
 */
export function LegalFooter() {
  const identity = [
    LEGAL.company,
    legalFilled(LEGAL.nit) ? `NIT ${LEGAL.nit}` : null,
    legalFilled(LEGAL.address) ? `${LEGAL.address}${legalFilled(LEGAL.city) ? `, ${LEGAL.city}` : ""}` : null,
  ].filter(Boolean);
  return (
    <div className="grid gap-8 border-t border-line pt-8 text-sm text-mute md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="space-y-2 leading-relaxed">
        <p className="text-fog">{identity.join(" · ")}</p>
        <p>
          Contacto:{" "}
          <Link href="/ayuda" className="link text-fog">
            Centro de ayuda
          </Link>
          {legalFilled(LEGAL.email) && (
            <>
              {" · "}
              <a href={`mailto:${LEGAL.email}`} className="link text-fog">
                {LEGAL.email}
              </a>
            </>
          )}
          {legalFilled(LEGAL.phone) && ` · ${LEGAL.phone}`}
        </p>
        <p>
          {BRAND.name} · Hecho en {BRAND.country}
        </p>
      </div>
      <nav aria-label="Legal" className="flex flex-col gap-2 md:items-end">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-ink">
            {l.label}
          </Link>
        ))}
        <CookiePreferencesButton />
      </nav>
    </div>
  );
}
