import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { LEGAL } from "@/config/legal";
import { DAYS_PER_MONTH, GRACE_DAYS } from "@/lib/energy/plan-math";
import { LegalPage, Ph, type LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = { title: "Reembolsos y cancelación" };

const SECTIONS: LegalSection[] = [
  {
    id: "sin-cobros-automaticos",
    title: "Sin cobros automáticos",
    body: (
      <ul>
        <li>Cada mes de un plan se paga por separado, cuando tú decides pagarlo. No guardamos tu tarjeta ni hacemos débitos automáticos.</li>
        <li>Un plan no se renueva solo. No hay multas, penalidades ni costos por dejar de pagar o por cancelar.</li>
        <li>El precio que ves al pagar es el total: {BRAND.name} no suma comisiones ni cargos adicionales.</li>
      </ul>
    ),
  },
  {
    id: "cancelar",
    title: "Cancelar un plan",
    body: (
      <>
        <p>
          Puedes cancelar un plan cuando quieras desde <strong>Tu panel › Planes › Cancelar el plan</strong>, con un solo paso de confirmación. No tienes que llamar ni escribir a nadie.
        </p>
        <ul>
          <li>El mes que ya pagaste sigue generando energía hasta su último día, y su venta queda en tu saldo para retirarla.</li>
          <li>Desde ese momento el plan no admite más pagos y dejamos de enviarte recordatorios de ese plan.</li>
          <li>
            Si prefieres no cancelar y solo dejas de pagar, el plan queda en pausa al terminar el mes pagado y se cierra solo a los {GRACE_DAYS} días, también sin costo.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "pagos-que-no-activan",
    title: "Pagos que se devuelven",
    body: (
      <>
        <p>Te devolvemos el valor completo, por el mismo medio de pago cuando sea posible, si un pago:</p>
        <ul>
          <li>se confirma cuando la planta ya no tiene cupo para tu plan,</li>
          <li>paga un mes que ya estaba pagado,</li>
          <li>se confirma después de que cancelaste el plan, o</li>
          <li>llega dos veces por error.</li>
        </ul>
        <p>
          En tus movimientos lo verás como «Por devolver» y luego como «Devuelto». Lo hacemos en un plazo de <Ph>[número]</Ph> días hábiles desde que confirmamos el pago.
        </p>
      </>
    ),
  },
  {
    id: "mes-pagado",
    title: "Un mes que ya empezó",
    body: (
      <>
        <p>
          La energía de un mes pagado empieza a generarse al confirmar el pago (o al terminar el mes en curso, si pagaste por adelantado) y su venta se abona a tu saldo cada día durante sus{" "}
          {DAYS_PER_MONTH} días. Hoy la plataforma no devuelve en dinero un mes que ya empezó: la energía que generó queda en tu saldo y puedes retirarla.
        </p>
        <p>
          <Ph>
            [El asesor legal debe confirmar si aplica el derecho de retracto del artículo 47 de la Ley 1480 de 2011 (5 días hábiles en ventas a distancia) a los planes de energía, y en qué
            casos; si aplica, cómo se calcula la devolución de un mes que ya empezó a generar energía.]
          </Ph>
        </p>
      </>
    ),
  },
  {
    id: "reversion",
    title: "Reversión del pago",
    body: (
      <>
        <p>
          Si pagaste con tarjeta, PSE u otro medio electrónico y fuiste víctima de fraude, la operación no fue solicitada por ti, o no recibiste lo que pagaste, puedes pedir la reversión del pago
          según el artículo 51 de la Ley 1480 de 2011 y el Decreto 587 de 2016. Escríbenos dentro de los 5 días hábiles siguientes a que te enteres y avisa también a tu banco o a Mercado Pago.
        </p>
        <p>Mientras se resuelve una reversión, el mes de ese pago deja de generar energía y la cuenta no puede retirar, como explican los Términos.</p>
      </>
    ),
  },
  {
    id: "cripto",
    title: "Pagos con cripto",
    body: (
      <p>
        Las transacciones en blockchain no se pueden reversar. Si te devolvemos un pago con USDT o BNB, lo hacemos{" "}
        <Ph>[definir: en la misma moneda a la wallet desde la que pagaste, o en pesos a una cuenta a tu nombre]</Ph>. La comisión de red de tu envío la cobra la red, no {BRAND.name}.
      </p>
    ),
  },
  {
    id: "retiros",
    title: "Retiros rechazados",
    body: <p>Si nuestro equipo rechaza un retiro, el valor completo vuelve a tu saldo de inmediato, sin costo, y te indicamos el motivo.</p>,
  },
  {
    id: "como-pedir",
    title: "Cómo pedir una devolución o presentar un reclamo",
    body: (
      <p>
        Escríbenos desde el{" "}
        <Link href="/ayuda" className="link text-ink">
          Centro de ayuda
        </Link>{" "}
        o a <Ph>{LEGAL.email}</Ph>, con el código de la orden (empieza por {BRAND.shortName}-). Te respondemos en un plazo de <Ph>[número]</Ph> días hábiles. Si no quedas conforme, puedes acudir
        a la Superintendencia de Industria y Comercio.
      </p>
    ),
  },
];

export default function ReembolsosPage() {
  return (
    <LegalPage
      title="Reembolsos y cancelación"
      intro={
        <p>
          Cómo cancelar un plan, qué pagos se devuelven y cómo pedir una devolución. Sin letra pequeña: no hay cobros automáticos ni costos por cancelar. Completa los{" "}
          <Link href="/terminos" className="link text-ink">
            Términos y Condiciones
          </Link>
          .
        </p>
      }
      sections={SECTIONS}
    />
  );
}
