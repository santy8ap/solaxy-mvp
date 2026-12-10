import { expect, test, type Page } from "@playwright/test";

const ACCOUNT_A = "0x1111111111111111111111111111111111111111";
const ACCOUNT_B = "0x2222222222222222222222222222222222222222";
const HASH = `0x${"a".repeat(64)}`;

interface TestWallet {
  sent: { from: string }[];
  switchAccount(address: string, emit?: boolean): void;
  holdSend: boolean;
  finishSend(): void;
}

declare global {
  interface Window {
    testWallet: TestWallet;
  }
}

/** No hay proveedor de red: firma, cotización y envío son ficticios. */
async function prepareCheckout(page: Page) {
  await page.addInitScript(({ account, hash }) => {
    let selected = account;
    const listeners = new Map<string, Set<(value: unknown) => void>>();
    let finishSend: (() => void) | undefined;
    const wallet: TestWallet = {
      sent: [],
      holdSend: false,
      finishSend: () => finishSend?.(),
      switchAccount(address, emit = true) {
        selected = address;
        if (emit) listeners.get("accountsChanged")?.forEach((listener) => listener([address]));
      },
    };
    const provider = {
      isMetaMask: true,
      on(event: string, listener: (value: unknown) => void) {
        if (!listeners.has(event)) listeners.set(event, new Set());
        listeners.get(event)!.add(listener);
      },
      removeListener(event: string, listener: (value: unknown) => void) {
        listeners.get(event)?.delete(listener);
      },
      async request({ method, params }: { method: string; params?: unknown[] }) {
        if (method === "eth_accounts" || method === "eth_requestAccounts") return [selected];
        if (method === "eth_chainId") return "0x61";
        if (method === "eth_getBalance") return "0x0";
        if (method === "personal_sign") return `0x${"1".repeat(130)}`;
        if (method === "eth_sendTransaction") {
          wallet.sent.push(params![0] as { from: string });
          if (wallet.holdSend) await new Promise<void>((resolve) => { finishSend = resolve; });
          return hash;
        }
        throw new Error(`Método no simulado: ${method}`);
      },
    };
    Object.assign(window, { ethereum: provider, testWallet: wallet });
  }, { account: ACCOUNT_A, hash: HASH });

  await page.goto("/ingresar");
  await page.getByRole("button", { name: /Entrar con la cuenta de pruebas/i }).click();
  await expect(page).toHaveURL(/\/panel$/);
  await page.route("**/api/profile", (route) => route.fulfill({ json: {
    email: "auditoria@example.test", termsVersion: "current",
    profile: { fullName: "Auditoría de prueba", docType: "CC", docNumber: "12345678", phone: "3001234567", city: "Bogotá", complete: true, termsAcceptedAt: Date.now() },
  } }));
  await page.route("**/api/config", (route) => route.fulfill({ json: {
    demoMode: false, googleEnabled: false,
    mercadopago: { enabled: false, sandbox: false, cardMaxCop: 50_000_000, pseMaxCop: 340_000_000 },
    crypto: { enabled: true, network: "bsc-testnet", chainId: 97, networkName: "BNB Smart Chain Testnet", confirmations: 5, explorer: "https://testnet.bscscan.com" },
    transfer: { enabled: false },
  } }));
  await page.route("**/api/wallets", (route) => route.fulfill({ json: {} }));

  const quotes: { payer: string; orderId: string }[] = [];
  const submissions: { orderId: string; txHash: string }[] = [];
  let confirmed = false;
  let polls = 0;
  const status = (id: string) => ({
    order: {
      id, method: "crypto", status: confirmed ? "confirmada" : "verificando", chainId: 97,
      amountCop: 100_000, periodIndex: 1, createdAt: Date.now(), txHash: HASH,
    },
    state: confirmed ? "confirmada" : "esperando", confirmations: confirmed ? 5 : 0, needed: 5,
  });
  await page.route("**/api/payments/crypto/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/quote")) {
      const orderId = `AUDIT-${quotes.length + 1}`;
      quotes.push({ payer: route.request().postDataJSON().payer, orderId });
      return route.fulfill({ json: {
        orderId, amountCop: 100_000, asset: "BNB", amount: "0.1", amountBaseUnits: "100000000000000000", priceCop: 1_000_000,
        to: "0x3333333333333333333333333333333333333333", tokenContract: null, chainId: 97,
        networkName: "BNB Smart Chain Testnet", explorer: "https://testnet.bscscan.com", confirmations: 5, expiresAt: Date.now() + 1_200_000,
      } });
    }
    if (url.pathname.endsWith("/submit")) {
      const submission = route.request().postDataJSON();
      submissions.push(submission);
      return route.fulfill({ json: status(submission.orderId) });
    }
    polls++;
    return route.fulfill({ json: status(url.pathname.split("/").pop()!) });
  });
  await page.goto("/comprar?plan=p180");
  await page.getByRole("button", { name: /Continuar al resumen/ }).click();
  await page.getByRole("button", { name: /Elegir medio de pago/ }).click();
  await page.locator("label").filter({ has: page.locator('input[value="BNB"]') }).click();
  await page.getByRole("button", { name: "Conectar wallet", exact: true }).click();
  await page.getByRole("button", { name: /MetaMask Extensión/ }).click();
  await page.getByRole("button", { name: "Cotizar el pago", exact: true }).click();
  await expect(page.getByRole("button", { name: /Enviar 0.1/ })).toBeVisible();
  return { quotes, submissions, confirm: () => { confirmed = true; }, polls: () => polls };
}

test("cambiar de cuenta exige recotizar antes de enviar", async ({ page }) => {
  const flow = await prepareCheckout(page);
  expect(flow.quotes[0].payer).toBe(ACCOUNT_A);
  await page.evaluate((address) => window.testWallet.switchAccount(address), ACCOUNT_B);
  await expect(page.getByText(/Esta cotización corresponde a/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Enviar 0.1/ })).toHaveCount(0);
  expect(await page.evaluate(() => window.testWallet.sent)).toEqual([]);
  await page.getByRole("button", { name: "Cotizar de nuevo", exact: true }).click();
  await page.getByRole("button", { name: /Enviar 0.1/ }).click();
  await expect.poll(() => flow.submissions.length).toBe(1);
  expect(flow.quotes.map((quote) => quote.payer)).toEqual([ACCOUNT_A, ACCOUNT_B]);
  expect(flow.submissions[0]).toEqual({ orderId: flow.quotes[1].orderId, txHash: HASH });
  expect(await page.evaluate(() => window.testWallet.sent.map((tx) => tx.from))).toEqual([ACCOUNT_B]);
});

test("comprueba la cuenta del proveedor aunque todavía no haya emitido accountsChanged", async ({ page }) => {
  const flow = await prepareCheckout(page);
  await page.evaluate((address) => window.testWallet.switchAccount(address, false), ACCOUNT_B);
  await page.getByRole("button", { name: /Enviar 0.1/ }).click();
  await expect(page.getByText("La cuenta de tu wallet cambió. Cotiza de nuevo antes de enviar.")).toBeVisible();
  expect(await page.evaluate(() => window.testWallet.sent)).toEqual([]);
  expect(flow.submissions).toEqual([]);
  await expect(page.getByRole("button", { name: "Cotizar de nuevo", exact: true })).toBeVisible();
});

test("conserva el hash y la confirmación al cambiar la cuenta después de solicitar el envío", async ({ page }) => {
  const flow = await prepareCheckout(page);
  await page.evaluate(() => { window.testWallet.holdSend = true; });
  await page.getByRole("button", { name: /Enviar 0.1/ }).click();
  await expect.poll(() => page.evaluate(() => window.testWallet.sent.length)).toBe(1);
  await page.evaluate((address) => {
    window.testWallet.switchAccount(address);
    window.testWallet.finishSend();
  }, ACCOUNT_B);
  await expect.poll(() => flow.submissions.length).toBe(1);
  expect(flow.submissions[0]).toEqual({ orderId: flow.quotes[0].orderId, txHash: HASH });
  await expect(page.getByText(/Puedes cerrar esta ventana/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Cotizar de nuevo", exact: true })).toHaveCount(0);
  flow.confirm();
  await expect(page.getByRole("heading", { name: "Pago confirmado", exact: true })).toBeVisible();
  await expect(page.getByText(flow.quotes[0].orderId, { exact: true })).toBeVisible();
  expect(flow.polls()).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.testWallet.sent.map((tx) => tx.from))).toEqual([ACCOUNT_A]);
});
