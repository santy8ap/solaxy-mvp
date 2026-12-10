import { expect, test } from "@playwright/test";
import type { PortfolioDTO } from "../src/lib/portfolio";

test("conectar una wallet conserva el retiro, su foco y el bloqueo del fondo", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const now = Date.now();
  const day = 86_400_000;
  const portfolio: PortfolioDTO = {
    asOf: now,
    solar: { startHour: 6, endHour: 19, peakKw: 8000 },
    subscriptions: [{
      id: "modal-test",
      planId: "p180",
      planName: "Plan 180",
      totalKwh: 180_000,
      months: 3,
      dailyKwh: 2000,
      monthlyKwh: 60_000,
      monthlyCop: 20_880_000,
      priceCopPerKwh: 348,
      saleCopPerKwh: 400,
      state: "activa",
      paidMonths: 1,
      periods: [{ index: 0, startsAt: now - 2 * day, endsAt: now + 28 * day }],
      startedAt: now - 2 * day,
      paidUntil: now + 28 * day,
      graceEndsAt: null,
      cancelRequestedAt: null,
      generatedKwh: 4000,
    }],
    generatedKwh: 4000,
    todayKwh: 0,
    soldCop: 1_600_000,
    costCop: 1_392_000,
    profitCop: 208_000,
    dailyKwh: 2000,
    dailyProfitCop: 104_000,
    withdrawnCop: 0,
    reservedCop: 0,
    balanceCop: 1_600_000,
    transactions: [],
  };
  await page.route("**/api/portfolio", (route) => route.fulfill({ json: portfolio }));
  await page.route("**/api/profile", (route) => route.fulfill({ json: {
    email: "pruebas@inworldenergy.local",
    termsVersion: "2026-11-11",
    profile: {
      fullName: "Persona de prueba",
      docType: "CC",
      docNumber: "1036123456",
      phone: "3001234567",
      city: "Medellín",
      companyName: "",
      nit: "",
      complete: true,
      termsVersion: "2026-11-11",
      termsAcceptedAt: now,
    },
  } }));
  let withdrawalRequests = 0;
  await page.route("**/api/withdrawals", (route) => {
    withdrawalRequests += 1;
    return route.abort();
  });

  await page.goto("/ingresar");
  await page.getByRole("button", { name: "Entrar con la cuenta de pruebas" }).click();
  await expect(page).toHaveURL(/\/panel$/);
  await page.goto("/panel/billetera");
  const withdraw = page.getByRole("button", { name: "Retirar", exact: true });
  await expect(withdraw).toBeEnabled();
  // El último cierre también debe recuperar un valor de overflow ya existente.
  await page.evaluate(() => { document.body.style.overflow = "auto"; });
  await withdraw.click();
  const withdrawalDialog = page.getByRole("dialog", { name: "Retirar", exact: true });
  await withdrawalDialog.getByLabel("Cuánto quieres retirar").fill("100000");
  await withdrawalDialog.getByRole("radio", { name: "Wallet En USDT" }).press("Space");
  const connect = withdrawalDialog.getByRole("button", { name: "Conectar wallet", exact: true });
  await connect.click();

  const walletDialog = page.getByRole("dialog", { name: "Conecta tu wallet", exact: true });
  await expect(walletDialog).toBeVisible();
  await expect(page.locator('[role="dialog"]')).toHaveCount(2);
  await expect(withdrawalDialog).toHaveCount(0);
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  const walletClose = walletDialog.getByRole("button", { name: "Cerrar" });
  await expect(walletClose).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(walletClose).toBeFocused();
  await withdraw.focus();
  await expect(walletClose).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(walletDialog).toHaveCount(0);
  await expect(withdrawalDialog).toBeVisible();
  await expect(connect).toBeFocused();
  await expect(withdrawalDialog.getByLabel("Cuánto quieres retirar")).toHaveValue("100.000");
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");

  // El botón de cierre tiene el mismo comportamiento que Escape.
  await connect.click();
  await walletDialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(withdrawalDialog).toBeVisible();
  await expect(connect).toBeFocused();
  await expect(page.locator("body")).toHaveCSS("overflow", "hidden");
  await page.keyboard.press("Escape");
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  await expect(withdraw).toBeFocused();
  await expect(page.locator("body")).toHaveCSS("overflow", "auto");
  expect(withdrawalRequests).toBe(0);
  expect(errors).toEqual([]);
});
