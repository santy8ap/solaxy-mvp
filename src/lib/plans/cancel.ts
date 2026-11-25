import "server-only";
import { and, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import { audit } from "@/lib/admin/audit";
import { alertAdmin } from "@/lib/alerts";
import { customerMessages, emailCustomer } from "@/lib/customer-email";
import { db } from "@/lib/db";
import { writeTransaction } from "@/lib/db/transaction";
import { ledgerTx, planSubscription } from "@/lib/db/schema";
import { MarketError } from "@/lib/errors";
import { formatDate } from "@/lib/format";
import { getSubscription, stateOf } from "@/lib/plans/service";
import { toSubscriptionDTO } from "@/lib/portfolio";
import { readConfig } from "@/lib/settings";

/**
 * El titular cancela un plan desde su panel, en un paso y sin costo (ver /reembolsos):
 * - lo que ya pagó sigue generando hasta su último día, y su venta queda en el saldo;
 * - el plan deja de admitir pagos y de enviar recordatorios; al terminar lo pagado queda cancelado, sin la pausa de
 *   gracia ni el cupo apartado;
 * - un pago de ese plan que todavía se verifica y se confirma después se devuelve completo (el flujo de siempre de
 *   «plan cerrado»: queda «Por devolver»).
 * Repetirlo no hace nada nuevo. Un plan con una devolución en revisión se cierra con soporte, porque hay que
 * conciliarla primero.
 */
export async function cancelPlan(holder: { id: string; name: string }, subscriptionId: string, now = Date.now()) {
  const sub = await getSubscription(subscriptionId);
  if (!sub || sub.userId !== holder.id) throw new MarketError("No encontramos ese plan en tu cuenta", 404);
  const { solar } = await readConfig();
  if (sub.cancelRequestedAt != null) return { plan: toSubscriptionDTO(sub, solar, now), alreadyCancelled: true };

  const state = stateOf(sub, now);
  if (state === "en_revision")
    throw new MarketError("Este plan tiene una devolución en revisión. Escríbenos desde el Centro de ayuda y lo cerramos contigo.", 409);
  if (state !== "activa" && state !== "en_pausa") throw new MarketError("Este plan ya terminó: no hay nada que cancelar.", 409);
  if (sub.periods.length >= sub.months)
    throw new MarketError("Este plan ya tiene todos sus meses pagados: termina solo, sin más pagos ni cobros.", 409);

  const [updated] = await writeTransaction((tx) =>
    tx
      .update(planSubscription)
      .set({ cancelRequestedAt: now })
      .where(
        and(
          eq(planSubscription.id, sub.id),
          eq(planSubscription.userId, holder.id),
          isNull(planSubscription.cancelledAt),
          isNull(planSubscription.cancelRequestedAt),
        ),
      )
      .returning({ id: planSubscription.id }),
  );
  const fresh = await getSubscription(sub.id);
  if (!fresh) throw new MarketError("No encontramos ese plan en tu cuenta", 404);
  const plan = toSubscriptionDTO(fresh, solar, now);
  // Otra pestaña lo canceló al mismo tiempo: queda igual.
  if (!updated) {
    if (fresh.cancelRequestedAt != null) return { plan, alreadyCancelled: true };
    throw new MarketError("Este plan ya se cerró.", 409);
  }

  // Pagos de este plan en verificación (una transferencia reportada, un pago que el proveedor tiene en proceso).
  const [inFlight] = await db
    .select({ n: sql<number>`count(*)` })
    .from(ledgerTx)
    .where(
      and(
        eq(ledgerTx.subscriptionId, sub.id),
        eq(ledgerTx.kind, "plan_mes"),
        or(eq(ledgerTx.status, "verificando"), and(eq(ledgerTx.status, "pendiente"), isNotNull(ledgerTx.providerId))),
      ),
    );
  const refundsPending = Number(inFlight?.n ?? 0) > 0;
  const runsUntil = plan.paidUntil > now ? `Lo pagado sigue generando hasta el ${formatDate(plan.paidUntil)}.` : "No tenía meses en curso.";

  await audit(
    holder,
    "cancelar_plan",
    `Canceló su ${sub.planName} (${sub.id}) desde el panel, con ${sub.periods.length} de ${sub.months} meses pagados. ${runsUntil}`,
    { subscriptionId: sub.id, paidMonths: sub.periods.length, paidUntil: plan.paidUntil, refundsPending },
    holder.id,
  );
  alertAdmin(() => ({
    kind: "plan",
    subject: `${holder.name} canceló su ${sub.planName}`,
    lines: [
      `Canceló el plan ${sub.id} desde su panel, con ${sub.periods.length} de ${sub.months} meses pagados. ${runsUntil} El cupo se libera al terminar.`,
      ...(refundsPending ? ["Tiene un pago de este plan en verificación: si se confirma, queda «Por devolver» y hay que devolverlo."] : []),
    ],
    path: `/admin/clientes/${encodeURIComponent(holder.id)}`,
  }));
  emailCustomer(holder.id, () => customerMessages.planCancelled(plan, now, { refundsPending }));
  return { plan, alreadyCancelled: false };
}
