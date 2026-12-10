import { expect, test } from "@playwright/test";
import type { AdminClient } from "../src/components/admin/types";

function client(id: string): AdminClient {
  const now = Date.now();
  return {
    id, name: `Cliente ${id}`, email: `${id}@example.test`, createdAt: now,
    profile: { companyName: "", nit: "", fullName: `Cliente ${id}`, docType: "CC", docNumber: "123456789", phone: "3001234567", termsAcceptedAt: now, termsCurrent: true },
    plans: [{ id: `SUB-${id}`, planId: "p180", planName: `Plan ${id}`, totalKwh: 180000, months: 3, dailyKwh: 2000, monthlyKwh: 60000, monthlyCop: 20880000, priceCopPerKwh: 348, saleCopPerKwh: 400, state: "activa", paidMonths: 1, periods: [], startedAt: now, paidUntil: now + 86400000, graceEndsAt: null, cancelRequestedAt: null, generatedKwh: 0 }],
    generatedKwh: 0, soldCop: 0, profitCop: 0, withdrawnCop: 0, reservedCop: 0, balanceCop: 0, openTransfers: 0, lastPaymentAt: now,
    deletionRequest: { id: `REQ-${id}`, createdAt: now, dueAt: now + 86400000, reason: "Solicitud de prueba", blockers: [] },
  };
}

test.beforeEach(async ({ page }) => {
  await page.goto("/ingresar");
  await page.getByRole("button", { name: /Entrar con la cuenta de pruebas/i }).click();
  await expect(page).toHaveURL(/\/panel/);
});

test("admin: cancelar un diálogo descarta los datos del cliente anterior", async ({ page }) => {
  // Clientes ficticios y pago interceptado: no se registra ninguna operación.
  await page.route("**/api/admin/clients*", (route) => route.fulfill({ json: { clients: [client("A"), client("B")] } }));
  await page.route("**/api/admin/manual-payments", (route) => route.fulfill({ status: 400, json: { error: "La referencia necesita revisión." } }));
  await page.goto("/admin/clientes");
  const customer = (id: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: `Cliente ${id}`, exact: true }) });
  const dialog = page.getByRole("dialog");

  await customer("A").getByRole("button", { name: "Registrar un pago", exact: true }).click();
  await dialog.getByLabel("Qué paga").selectOption("sub:SUB-A");
  await dialog.getByLabel("Referencia del pago").fill("REF-CLIENTE-A");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await customer("B").getByRole("button", { name: "Registrar un pago", exact: true }).click();
  await expect(dialog.getByLabel("Qué paga")).toHaveValue("sub:SUB-B");
  await expect(dialog.getByLabel("Referencia del pago")).toHaveValue("");
  await dialog.getByLabel("Referencia del pago").fill("REF-CLIENTE-B");
  const sent = page.waitForRequest((request) => request.url().endsWith("/api/admin/manual-payments") && request.method() === "POST");
  await dialog.getByRole("button", { name: "Registrar y activar", exact: true }).click();
  expect((await sent).postDataJSON()).toEqual({ userId: "B", reference: "REF-CLIENTE-B", subscriptionId: "SUB-B" });
  await expect(dialog.getByRole("alert")).toHaveText("La referencia necesita revisión.");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await customer("B").getByRole("button", { name: "Registrar un pago", exact: true }).click();
  await expect(dialog.getByLabel("Referencia del pago")).toHaveValue("");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();

  await customer("A").getByRole("button", { name: "Cerrar el plan", exact: true }).click();
  await dialog.getByLabel("Motivo", { exact: true }).fill("Motivo solo para el cliente A");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await customer("B").getByRole("button", { name: "Cerrar el plan", exact: true }).click();
  await expect(dialog.getByLabel("Motivo", { exact: true })).toHaveValue("");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await customer("A").getByRole("button", { name: "Responder sin eliminar", exact: true }).click();
  await dialog.getByLabel("Respuesta al titular").fill("Respuesta solo para el cliente A");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await customer("B").getByRole("button", { name: "Responder sin eliminar", exact: true }).click();
  await expect(dialog.getByLabel("Respuesta al titular")).toHaveValue("");
});

test("admin: la bitácora muestra un error de carga y permite reintentar", async ({ page }) => {
  let releaseFirst!: () => void;
  const firstRequest = new Promise<void>((resolve) => { releaseFirst = resolve; });
  let requests = 0;
  await page.route("**/api/admin/audit?**", async (route) => {
    if (++requests === 1) {
      await firstRequest;
      await route.fulfill({ status: 500, json: { error: "Error de auditoría simulado." } });
    } else {
      await route.fulfill({ json: { entries: [{ id: "AUDIT-RECOVERED", actorName: "Administrador de pruebas", action: "pago_manual", summary: "Actividad recuperada correctamente", createdAt: Date.now() }] } });
    }
  });
  await page.goto("/admin/actividad");
  const log = page.getByRole("region", { name: "Bitácora", exact: true });
  await expect(log.getByLabel("Cargando la actividad")).toBeVisible();
  releaseFirst();
  await expect(log.getByRole("alert")).toContainText("No se pudo cargar la actividad.");
  await expect(log.getByLabel("Cargando la actividad")).toHaveCount(0);
  await expect(log.getByText("Todavía no hay actividad registrada.", { exact: true })).toHaveCount(0);
  await log.getByRole("button", { name: "Reintentar", exact: true }).click();
  await expect(log.getByText(/Actividad recuperada correctamente/)).toBeVisible();
  await expect(log.getByRole("alert")).toHaveCount(0);
});
