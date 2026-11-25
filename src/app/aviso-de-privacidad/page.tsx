import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { LEGAL } from "@/config/legal";
import { LegalPage, Ph, type LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Aviso de privacidad" };

/**
 * El aviso corto que exige el Decreto 1377 de 2013 (art. 14 y 15): quién trata los datos, para qué, qué derechos
 * tienes y dónde está la política completa. Lo largo está en /privacidad; este texto no debe contradecirla.
 */
const SECTIONS: LegalSection[] = [
  {
    id: "responsable",
    title: "Quién trata tus datos",
    body: (
      <p>
        {LEGAL.company}, NIT <Ph>{LEGAL.nit}</Ph>, con domicilio en <Ph>{LEGAL.address}</Ph>, <Ph>{LEGAL.city}</Ph>. Contacto para datos personales: <Ph>{LEGAL.email}</Ph>, teléfono{" "}
        <Ph>{LEGAL.phone}</Ph>.
      </p>
    ),
  },
  {
    id: "que-pedimos",
    title: "Qué pedimos y para qué",
    body: (
      <>
        <p>Solo pedimos lo que usamos:</p>
        <ul>
          <li>
            <strong>Nombre y documento:</strong> para identificarte como titular de tus planes y pagarte los retiros a una cuenta a tu nombre.
          </li>
          <li>
            <strong>Celular:</strong> para contactarte sobre tus pagos y retiros.
          </li>
          <li>
            <strong>Correo, nombre y foto de tu cuenta de Google:</strong> para que ingreses sin contraseña y para enviarte los avisos de tus pagos y tus planes.
          </li>
          <li>
            <strong>Tus operaciones:</strong> planes, pagos, retiros y la cuenta o wallet donde recibes el dinero, para calcular tu energía y tu saldo y cumplir las normas contables, tributarias y
            de prevención de lavado de activos.
          </li>
        </ul>
        <p>No pedimos datos sensibles ni datos de menores de edad, y no vendemos ni cedemos tus datos para publicidad.</p>
      </>
    ),
  },
  {
    id: "derechos",
    title: "Tus derechos",
    body: (
      <p>
        Según la Ley 1581 de 2012 puedes conocer, actualizar, rectificar y descargar tus datos, pedir prueba de tu autorización, revocarla o pedir que los borremos (salvo lo que la ley obliga a
        conservar) y presentar quejas ante la Superintendencia de Industria y Comercio.
      </p>
    ),
  },
  {
    id: "como",
    title: "Cómo ejercerlos",
    body: (
      <p>
        Desde <strong>Tu panel › Comercializador</strong> puedes corregir tus datos, descargarlos y eliminar tu cuenta. También puedes escribirnos a <Ph>{LEGAL.email}</Ph> o desde el{" "}
        <Link href="/ayuda" className="link text-ink">
          Centro de ayuda
        </Link>
        .
      </p>
    ),
  },
  {
    id: "politica",
    title: "Política completa",
    body: (
      <p>
        El detalle de cómo tratamos tus datos, con quién los compartimos, cuánto tiempo los conservamos y los plazos para responderte está en la{" "}
        <Link href="/privacidad" className="link text-ink">
          Política de Tratamiento de Datos
        </Link>
        . Lo que guardamos en tu navegador está en{" "}
        <Link href="/cookies" className="link text-ink">
          Cookies
        </Link>
        .
      </p>
    ),
  },
];

export default function AvisoPrivacidadPage() {
  return (
    <LegalPage
      title="Aviso de privacidad"
      intro={<p>En corto: quién trata tus datos personales en {BRAND.name}, para qué, y cómo ejercer tus derechos.</p>}
      sections={SECTIONS}
    />
  );
}
