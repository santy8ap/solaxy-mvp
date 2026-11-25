import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createUser, fundUser } from "../../../tests/helpers";

process.env.DATABASE_URL = `file:${path.join(mkdtempSync(path.join(tmpdir(), "xge-cancelar-")), "test.db")}`;
vi.stubEnv("BETTER_AUTH_SECRET", "secreto-de-prueba-suficientemente-largo-123");

let cancel: typeof import("@/lib/plans/cancel");
let plans: typeof import("@/lib/plans/service");
let orders: typeof import("@/lib/orders");
let dbMod: typeof import("@/lib/db");
let schema: typeof import("@/lib/db/schema");
let drizzle: typeof import("drizzle-orm");
const DAY = 86_400_000;
const holder = (id: string) => ({ id, name: `Empresa ${id}` });

beforeAll(async () => {
  cancel = await import("@/lib/plans/cancel");
  plans = await import("@/lib/plans/service");
  orders = await import("@/lib/orders");
  dbMod = await import("@/lib/db");
  schema = await import("@/lib/db/schema");
  drizzle = await import("drizzle-orm");
  for (const id of ["c1", "c2", "c3", "c4", "c5"]) await createUser(id, { name: `Empresa ${id}` });
}, 120_000);

describe("el titular cancela su plan", () => {
  it("lo pagado sigue generando hasta su fin; después queda cancelado, sin días de gracia ni cupo apartado", async () => {
    const id = await fundUser("c1", { planId: "p180", days: 10 });
    const before = (await plans.getSubscription(id))!;
    const paidUntil = Math.max(...before.periods.map((p) => p.endsAt));
    // Sin cancelar, al terminar el mes queda en pausa y conserva su cupo durante la gracia.
    expect(plans.stateOf(before, paidUntil + DAY)).toBe("en_pausa");
    const reservedInGrace = await plans.contractedDailyKwh(paidUntil + DAY);
    expect(reservedInGrace).toBeGreaterThanOrEqual(before.dailyKwh);

    const now = Date.now();
    const r = await cancel.cancelPlan(holder("c1"), id, now);
    expect(r.alreadyCancelled).toBe(false);
    expect(r.plan).toMatchObject({ state: "activa", cancelRequestedAt: now, paidUntil });
    const after = (await plans.getSubscription(id))!;
    expect(plans.stateOf(after, paidUntil - 1)).toBe("activa");
    expect(plans.stateOf(after, paidUntil)).toBe("cancelada");
    // Mientras genera ocupa cupo; al terminar lo pagado, lo libera de una vez.
    expect(await plans.contractedDailyKwh(paidUntil - DAY)).toBeGreaterThanOrEqual(after.dailyKwh);
    expect(await plans.contractedDailyKwh(paidUntil + DAY)).toBe(reservedInGrace - after.dailyKwh);

    // Queda en la bitácora del admin.
    const [log] = await dbMod.db.select().from(schema.adminAudit).where(drizzle.eq(schema.adminAudit.action, "cancelar_plan"));
    expect(log).toMatchObject({ actorUserId: "c1", targetUserId: "c1" });
    expect(log.summary).toMatch(/Canceló su Plan 180 .* con 1 de 3 meses pagados\. Lo pagado sigue generando hasta el /);
  });

  it("ya no admite más pagos", async () => {
    const [sub] = await plans.listSubscriptions("c1");
    await expect(plans.resolvePlanPayment("c1", { subscriptionId: sub.id })).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/Cancelaste este plan/) });
  });

  it("repetirlo no cambia nada; nadie cancela un plan ajeno", async () => {
    const [sub] = await plans.listSubscriptions("c1");
    const first = sub.cancelRequestedAt;
    const again = await cancel.cancelPlan(holder("c1"), sub.id, Date.now() + 1000);
    expect(again.alreadyCancelled).toBe(true);
    expect((await plans.getSubscription(sub.id))!.cancelRequestedAt).toBe(first);
    await expect(cancel.cancelPlan(holder("c2"), sub.id)).rejects.toMatchObject({ status: 404 });
  });

  it("un pago de ese plan que se confirma después de cancelarlo queda «Por devolver»", async () => {
    const id = await fundUser("c3", { planId: "p180", days: 10 });
    const now = Date.now();
    // Pagó el mes 2 por Mercado Pago y el pago quedó en proceso antes de cancelar.
    await dbMod.db.insert(schema.ledgerTx).values({
      id: "XGE-MES2-C3",
      userId: "c3",
      kind: "plan_mes",
      status: "pendiente",
      amountCop: 20_880_000,
      method: "mercadopago",
      providerId: "mp-555",
      subscriptionId: id,
      periodIndex: 2,
      kwh: 60_000,
      createdAt: now - 60_000,
    });
    await cancel.cancelPlan(holder("c3"), id, now);
    const { outcome, order } = await orders.fulfillOrder("XGE-MES2-C3", {}, { now: now + 1000 });
    expect(outcome).toBe("no_activada");
    expect(order.status).toBe("por_reembolsar");
    expect(order.note).toMatch(/El plan ya estaba cerrado cuando se confirmó el pago\. Hay que devolver el pago\./);
    expect((await plans.getSubscription(id))!.periods).toHaveLength(1);
  });

  it("con todos los meses pagados, o con una devolución en revisión, no se cancela desde el panel", async () => {
    const { payWithTestPayment } = await import("@/lib/payments/test-payment");
    const id = await fundUser("c4", { planId: "p180", days: 1 });
    await payWithTestPayment({ userId: "c4", subscriptionId: id });
    await payWithTestPayment({ userId: "c4", subscriptionId: id });
    await expect(cancel.cancelPlan(holder("c4"), id)).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/todos sus meses pagados/) });

    const reviewed = await fundUser("c5", { planId: "p180", days: 5 });
    const [paid] = await dbMod.db.select().from(schema.ledgerTx).where(drizzle.eq(schema.ledgerTx.userId, "c5"));
    await dbMod.db.insert(schema.paymentReview).values({ paymentId: paid.id, userId: "c5", subscriptionId: reviewed, occurredAt: Date.now(), reason: "Contracargo" });
    await expect(cancel.cancelPlan(holder("c5"), reviewed)).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/devolución en revisión/) });
  });
});
