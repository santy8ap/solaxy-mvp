import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { LegalPage, Ph, type LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Créditos y licencias" };

const SECTIONS: LegalSection[] = [
  {
    id: "imagenes",
    title: "Imágenes",
    body: (
      <ul>
        <li>
          <strong>Foto de la portada</strong> (planta solar al amanecer): imagen ilustrativa, no es la planta de {BRAND.name}. Origen y licencia:{" "}
          <Ph>[confirmar: si se generó con una herramienta de IA, cuál y sus condiciones de uso comercial; si es de un banco de imágenes, cuál y su licencia]</Ph>.
        </li>
        <li>
          <strong>Logo, íconos de la aplicación e imagen para compartir:</strong> diseño propio de {BRAND.name}.
        </li>
        <li>
          <strong>Íconos de la interfaz:</strong> Lucide, licencia ISC.
        </li>
      </ul>
    ),
  },
  {
    id: "tipografias",
    title: "Tipografías",
    body: (
      <ul>
        <li>Archivo e IBM Plex Mono, licencia SIL Open Font License 1.1. Se sirven desde esta misma página: tu navegador no se conecta a Google Fonts.</li>
        <li>DejaVu Sans en los comprobantes en PDF, licencia Bitstream Vera (los cambios de DejaVu son de dominio público).</li>
      </ul>
    ),
  },
  {
    id: "software",
    title: "Software de código abierto",
    body: (
      <p>
        {BRAND.name} está construida con Next.js y React (MIT), Better Auth (MIT), Drizzle ORM (Apache 2.0), el cliente de libSQL (MIT), viem (MIT), zod (MIT), pdf-lib (MIT), qrcode.react (ISC),
        Vercel Web Analytics (MIT) y Speed Insights (Apache 2.0). Gracias a sus autores.
      </p>
    ),
  },
  {
    id: "walletconnect",
    title: "WalletConnect (Reown)",
    body: (
      <>
        <p>
          Para conectar Trust Wallet desde el celular por QR usamos el kit de WalletConnect bajo la{" "}
          <a href="/licencias/walletconnect-community-license.md" className="link text-ink">
            WalletConnect Community License
          </a>
          .
        </p>
        <p className="text-ink">Portions © 2025 Reown, Inc. All Rights Reserved.</p>
      </>
    ),
  },
];

export default function CreditosPage() {
  return <LegalPage title="Créditos y licencias" intro={<p>Las imágenes, tipografías y el software que usa {BRAND.name}, con sus licencias.</p>} sections={SECTIONS} />;
}
