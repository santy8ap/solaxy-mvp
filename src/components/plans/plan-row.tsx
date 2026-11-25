"use client";
import Link from "next/link";
import { planCheckoutHref, renewalCheckoutHref } from "@/lib/navigation";
import { DAY_MS } from "@/lib/time";
import { formatCop, formatDate, formatNumber } from "@/lib/format";
import type { SubscriptionDTO } from "@/lib/portfolio";
import { PLAN_STATE, Status } from "@/components/ui/status";
import { CancelPlanButton } from "./cancel-plan";
/** Qué le pasa al plan y qué puede hacer el usuario, en una frase. */
function nextStep(s: SubscriptionDTO, now: number | null) {
  const next = s.paidMonths + 1;
  if (s.cancelRequestedAt != null && (s.state === "activa" || s.state === "en_pausa"))
    return `Cancelaste este plan el ${formatDate(s.cancelRequestedAt)}. Lo que pagaste sigue generando hasta el ${formatDate(s.paidUntil)}; después se cierra, sin más pagos.`;
  switch (s.state) {
    case "en_revision":
      return "El proveedor reportó una devolución. El período afectado dejó de generar; contacta a soporte para revisar tu cuenta antes de retirar o pagar otra mensualidad.";
    case "activa":
      return s.paidMonths < s.months
        ? `Paga el mes ${next} antes del ${formatDate(s.paidUntil)} para que tu energía no se pause.`
        : `Todos los meses están pagados. El plan termina el ${formatDate(s.paidUntil)}.`;
    case "en_pausa":
      if (now != null) {
        const scheduled = s.periods.find(
          (p) => p.startsAt > now && p.endsAt > p.startsAt,
        );
        if (scheduled)
          return `Tu próximo período ya está pagado y comienza el ${formatDate(scheduled.startsAt)}. La energía se retomará en esa fecha.`;
      }
      return `En pausa desde el ${formatDate(s.paidUntil)}. Paga el mes ${next} antes del ${formatDate(s.graceEndsAt ?? s.paidUntil)} o el plan se cierra.`;
    case "completada":
      return `Terminó el ${formatDate(s.paidUntil)}. Renuévalo para seguir generando energía con los precios vigentes.`;
    default:
      return "Este plan se cerró. Para seguir generando energía, cómpralo de nuevo.";
  }
}

/** Un plan del usuario: estado, meses pagados, energía generada y el pago del mes siguiente. */
export function PlanRow({
  sub,
  now,
}: {
  sub: SubscriptionDTO;
  now: number | null;
}) {
  const cancelled = sub.cancelRequestedAt != null;
  const running = sub.state === "activa" || sub.state === "en_pausa";
  // Cancelado por el titular pero con lo pagado en curso: sigue generando hasta su fin.
  const state =
    cancelled && running
      ? { label: `Termina el ${formatDate(sub.paidUntil)}`, tone: "wait" as const }
      : (PLAN_STATE[sub.state] ?? PLAN_STATE.borrador);
  const canPay = running && !cancelled && sub.paidMonths < sub.months;
  // Cancelar tiene sentido mientras falten meses por pagar; con todos pagados, el plan termina solo.
  const canCancel = canPay;
  // Renovar: un plan terminado o cerrado, o uno con todos sus meses pagados a una semana de terminar.
  const endingSoon =
    sub.state === "activa" &&
    sub.paidMonths >= sub.months &&
    now != null &&
    sub.paidUntil - now <= 7 * DAY_MS;
  const canRenew =
    sub.state === "completada" ||
    sub.state === "vencida" ||
    sub.state === "cancelada" ||
    endingSoon;
  return (
    <li className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-5 border-b border-line py-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] lg:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <h3 className="display text-[2.5rem]">{sub.planName}</h3>
          <Status tone={state.tone}>{state.label}</Status>
        </div>
        <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-fog">
          {nextStep(sub, now)}
        </p>
      </div>

      <div>
        {/* Un tramo por mes: lleno lo ya generado, vacío lo que falta, punteado lo que no se ha pagado. */}
        <div
          className="flex gap-1.5"
          role="img"
          aria-label={`${sub.paidMonths} de ${sub.months} meses pagados`}
        >
          {Array.from({ length: sub.months }, (_, i) => {
            const p = sub.periods.find((x) => x.index === i + 1);
            const done =
              !p || now == null
                ? 0
                : p.endsAt <= p.startsAt
                  ? 1
                  : Math.min(
                      1,
                      Math.max(0, (now - p.startsAt) / (p.endsAt - p.startsAt)),
                    );
            return (
              <span
                key={i}
                className={`relative h-2 flex-1 border ${p ? "border-ink" : "border-dashed border-line-strong"}`}
              >
                {p && (
                  <span
                    className="absolute inset-y-0 left-0 bg-ink"
                    style={{ width: `${done * 100}%` }}
                  />
                )}
              </span>
            );
          })}
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-4 text-sm">
          <div>
            <dt className="cap">Meses pagados</dt>
            <dd className="num mt-1">
              {sub.paidMonths} de {sub.months}
            </dd>
          </div>
          <div>
            <dt className="cap">Cada día</dt>
            <dd className="num mt-1">{formatNumber(sub.dailyKwh)} kWh</dd>
          </div>
          <div>
            <dt className="cap">Precio por kWh</dt>
            <dd className="num mt-1">{formatCop(sub.priceCopPerKwh)}</dd>
          </div>
        </dl>
      </div>

      {(canPay || canRenew || canCancel || sub.state === "en_revision") && (
        <div className="flex flex-wrap gap-3 lg:flex-col lg:items-stretch lg:justify-self-end">
          {canPay && (
            <Link
              href={renewalCheckoutHref(sub.id)}
              className={`btn ${sub.state === "en_pausa" ? "btn-solid" : "btn-ghost"}`}
            >
              Pagar el mes {sub.paidMonths + 1}
            </Link>
          )}
          {canRenew && (
            <Link
              href={planCheckoutHref(sub.planId)}
              className={`btn ${sub.state === "completada" ? "btn-solid" : "btn-ghost"}`}
            >
              {sub.state === "vencida" || sub.state === "cancelada"
                ? `Comprar de nuevo el ${sub.planName}`
                : `Renovar el ${sub.planName}`}
            </Link>
          )}
          {canCancel && <CancelPlanButton sub={sub} now={now} />}
          {sub.state === "en_revision" && (
            <Link href="/ayuda" className="btn btn-ghost">
              Revisar con soporte
            </Link>
          )}
        </div>
      )}
    </li>
  );
}
