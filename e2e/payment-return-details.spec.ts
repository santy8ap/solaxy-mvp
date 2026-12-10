import { expect, test } from "@playwright/test";
import type { TxDTO } from "@/lib/portfolio";

for (const identifier of ["payment_id", "collection_id"]) {
  test(`el retorno de pago conserva ${identifier} al ingresar`, async ({ page }) => {
    const order: TxDTO = {
      id: "XGE-RETURN-P2",
      kind: "pago",
      status: "confirmada",
      amountCop: 20_880_000,
      asset: null,
      assetAmount: null,
      network: null,
      walletAddress: null,
      walletName: null,
      txHash: null,
      note: null,
      createdAt: Date.now(),
      confirmedAt: Date.now(),
      method: "mercadopago",
      providerStatus: "approved",
      chainId: null,
      subscriptionId: "PLN-RETURN",
      periodIndex: 2,
      kwh: 60_000,
      bankName: null,
      bankAccountType: null,
      bankAccountLast4: null,
    };
    // Solo se simula la respuesta de la pasarela; el ingreso usa el servidor y la base local aislada.
    await page.route("**/api/payments/mercadopago/sync", (route) =>
      route.fulfill({ json: { order, outcome: "aprobada" } }),
    );
    await page.goto(`/pagos/resultado?ref=${order.id}&${identifier}=123456789`);
    await expect(page).toHaveURL((url) => url.pathname === "/ingresar");
    const destination = `/pagos/resultado?ref=${order.id}&payment_id=123456789`;
    expect(new URL(page.url()).searchParams.get("next")).toBe(destination);

    const sync = page.waitForRequest((request) =>
      request.url().endsWith("/api/payments/mercadopago/sync"),
    );
    await page.getByRole("button", { name: /Entrar con la cuenta de pruebas/i }).click();
    await expect(page).toHaveURL((url) => `${url.pathname}${url.search}` === destination);
    expect((await sync).postDataJSON()).toEqual({
      ref: order.id,
      paymentId: "123456789",
    });
    await expect(page.getByRole("heading", { name: "Pago confirmado", exact: true })).toBeVisible();
    await expect(page.getByText(/Registramos el pago del mes 2/)).toBeVisible();
    await expect(page.getByText(/el nuevo periodo empieza al terminar el anterior/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver mi energía" })).toHaveAttribute("href", "/panel");
  });
}
