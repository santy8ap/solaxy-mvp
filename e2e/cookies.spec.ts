import { expect, test } from "@playwright/test";

// Sin la elección guardada: así llega alguien por primera vez.
test.use({ storageState: { cookies: [], origins: [] } });

test("aviso de cookies: Rechazar y Aceptar iguales, la elección se guarda y se puede cambiar", async ({ page, context }) => {
  await page.goto("/");
  const banner = page.getByRole("region", { name: "Aviso de cookies" });
  await expect(banner).toBeVisible();
  const reject = banner.getByRole("button", { name: "Rechazar" });
  const accept = banner.getByRole("button", { name: "Aceptar" });
  // Ninguna opción destacada: mismo estilo y mismo tamaño.
  expect(await reject.getAttribute("class")).toBe(await accept.getAttribute("class"));
  const [r, a] = [await reject.boundingBox(), await accept.boundingBox()];
  expect(Math.abs((r?.height ?? 0) - (a?.height ?? 0))).toBeLessThan(1);

  // Con el teclado se llega a los botones.
  await reject.focus();
  await page.keyboard.press("Enter");
  await expect(banner).toBeHidden();
  expect((await context.cookies()).find((c) => c.name === "xge_consent")?.value).toBe("rechaza");
  await page.reload();
  await expect(page.getByRole("region", { name: "Aviso de cookies" })).toBeHidden();

  // Cambiar la elección desde la página de cookies.
  await page.goto("/cookies");
  await page.getByRole("button", { name: "Preferencias de cookies" }).first().click();
  await expect(banner).toContainText("rechazaste la medición");
  await banner.getByRole("button", { name: "Aceptar" }).click();
  await expect(banner).toBeHidden();
  expect((await context.cookies()).find((c) => c.name === "xge_consent")?.value).toBe("acepta");
});
