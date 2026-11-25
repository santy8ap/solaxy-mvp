import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { CookiePreferencesButton } from "@/components/legal/cookie-banner";
import { LegalPage, type LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Cookies" };

/** Una fila de la tabla: qué es, para qué sirve y cuánto dura. */
function Item({ name, purpose, duration }: { name: string; purpose: string; duration: string }) {
  return (
    <li className="grid gap-1 border-b border-line py-3 sm:grid-cols-[13rem_minmax(0,1fr)_8rem] sm:gap-6">
      <span className="num break-all text-ink">{name}</span>
      <span>{purpose}</span>
      <span className="text-mute sm:text-right">{duration}</span>
    </li>
  );
}

const SECTIONS: LegalSection[] = [
  {
    id: "necesarias",
    title: "Necesarias (siempre activas)",
    body: (
      <>
        <p>Sin ellas no podrías ingresar ni usar tu panel. Son propias de {BRAND.name}: no las comparte ningún tercero.</p>
        <ul className="border-t border-line text-base">
          <Item name="iwe.session_token" purpose="Mantiene tu sesión abierta después de ingresar con Google." duration="30 días" />
          <Item name="iwe.session_data" purpose="Una copia firmada de tu sesión para que las páginas respondan más rápido." duration="5 minutos" />
          <Item name="Ingreso con Google" purpose="Cookies temporales que protegen el paso por Google al ingresar." duration="Minutos" />
          <Item name="xge_consent" purpose="Recuerda lo que elegiste en el aviso de cookies." duration="180 días" />
        </ul>
      </>
    ),
  },
  {
    id: "navegador",
    title: "Preferencias en tu navegador",
    body: (
      <>
        <p>No son cookies: se guardan en el almacenamiento de tu navegador, no se envían a nuestros servidores y puedes borrarlas cuando quieras.</p>
        <ul className="border-t border-line text-base">
          <Item name="xge:theme" purpose="El tema de colores que elegiste." duration="Hasta que lo borres" />
          <Item name="xge:avisos:…" purpose="Los avisos de tu panel que ya leíste." duration="Hasta que lo borres" />
          <Item name="iwe:wallet-ultima" purpose="La última wallet que conectaste, para ofrecértela primero." duration="Hasta que lo borres" />
          <Item name="iwe:pagos-cripto" purpose="Los pagos con cripto que tienes en curso, para retomarlos si cierras la página." duration="Hasta que termine el pago" />
          <Item
            name="wc@2:…"
            purpose="Solo si conectas Trust Wallet por QR: la conexión con WalletConnect (Reown), el servicio que comunica la página con la wallet de tu celular."
            duration="Hasta que desconectes"
          />
        </ul>
      </>
    ),
  },
  {
    id: "medicion",
    title: "Medición de visitas (solo con tu permiso)",
    body: (
      <>
        <p>
          Si aceptas en el aviso, usamos Vercel Web Analytics y Speed Insights para saber qué páginas se visitan y qué tan rápido cargan. No usan cookies y no te identifican: envían a Vercel la
          página visitada (sin los datos que van después del signo «?»), la página de la que vienes, el tipo de navegador y de dispositivo, el país aproximado y el tiempo de carga. No medimos la
          administración.
        </p>
        <p>Si rechazas o no eliges, no se carga ninguno de los dos.</p>
      </>
    ),
  },
  {
    id: "no-usamos",
    title: "Lo que no usamos",
    body: (
      <ul>
        <li>Cookies de publicidad ni de redes sociales.</li>
        <li>Seguimiento entre sitios ni huellas digitales del navegador.</li>
        <li>Venta o cesión de tus datos a terceros para publicidad.</li>
      </ul>
    ),
  },
  {
    id: "cambiar",
    title: "Cómo cambiar tu elección",
    body: (
      <>
        <p>Puedes cambiarla en cualquier momento, también desde el pie de cada página:</p>
        <p>
          <CookiePreferencesButton className="link text-ink" />
        </p>
        <p>
          También puedes borrar las cookies desde la configuración de tu navegador; si borras las necesarias, se cerrará tu sesión. Para el resto de tus datos, consulta la{" "}
          <Link href="/privacidad" className="link text-ink">
            Política de Tratamiento de Datos
          </Link>
          .
        </p>
      </>
    ),
  },
];

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookies"
      intro={<p>Qué guarda {BRAND.name} en tu navegador, para qué sirve y cuánto dura. Solo la medición de visitas necesita tu permiso, y sin él no se carga.</p>}
      sections={SECTIONS}
    />
  );
}
