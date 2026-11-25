import { createClient } from "@libsql/client";
import { expect, test } from "@playwright/test";

test("cancelar un plan: un paso, con teclado; lo pagado sigue y el plan no admite más pagos", async ({ page }) => {
  // La cuenta de pruebas compra muchas veces en esta corrida (escritorio y celular): se reinicia su límite de
  // compras en la base temporal para que esta prueba no dependa del orden de las demás.
  const db = createClient({ url: process.env.E2E_DATABASE_URL! });
  try {
    await db.execute(
      "DELETE FROM rate_limit WHERE rl_key IN (SELECT 'ordenes:' || id FROM user WHERE email = 'pruebas@xgreenenergy.local')",
    );
  } finally {
    db.close();
  }
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/ingresar");
  await page.getByRole("button", { name: /Entrar con la cuenta de pruebas/i }).click();
  await expect(page).toHaveURL(/\/panel/);

  // Un plan nuevo, pagado con el pago de prueba: es el último de la lista.
  const bought = await page.request.post("/api/payments/test", { data: { planId: "p180" } });
  expect(bought.ok()).toBe(true);
  const { order } = await bought.json();

  await page.goto("/panel/planes");
  const cancelButtons = page.getByRole("button", { name: "Cancelar el plan" });
  await expect(cancelButtons.last()).toBeVisible();

  // Con el teclado: Enter abre la confirmación y Escape la cierra sin cambiar nada.
  await cancelButtons.last().focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Cancelar el Plan 180" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("No hay multas ni costos por cancelar.");
  await expect(dialog).toContainText(/Lo que ya pagaste sigue generando energía hasta el /);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await cancelButtons.last().click();
  await dialog.getByRole("button", { name: "Sí, cancelar el plan" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Cancelaste el Plan 180.")).toBeVisible();

  const portfolio = await (await page.request.get("/api/portfolio")).json();
  const plan = portfolio.subscriptions.find((s: { id: string }) => s.id === order.subscriptionId);
  expect(plan).toMatchObject({ state: "activa" });
  expect(plan.cancelRequestedAt).toEqual(expect.any(Number));
  await expect(page.getByText(/Cancelaste este plan el .*; después se cierra, sin más pagos\./).first()).toBeVisible();

  // Pagar otro mes de ese plan ya no es posible.
  const again = await page.request.post("/api/payments/test", { data: { subscriptionId: order.subscriptionId } });
  expect(again.status()).toBe(409);
  expect((await again.json()).error).toMatch(/Cancelaste este plan/);
  expect(errors).toEqual([]);
});
