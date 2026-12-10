import { describe, expect, it } from "vitest";
import { loginHref, safeReturnTo } from "@/lib/navigation";

describe("retorno al resultado de un pago", () => {
  it("conserva la referencia y el identificador después del ingreso", () => {
    const destination = "/pagos/resultado?ref=XGE-12345678&payment_id=123456789";
    expect(safeReturnTo(destination)).toBe(destination);
    expect(
      new URL(loginHref(destination), "https://app.invalid").searchParams.get("next"),
    ).toBe(destination);
    expect(safeReturnTo("/pagos/resultado")).toBe("/pagos/resultado");
  });

  it.each([
    "/pagos",
    "/pagos/resultado/otro",
    "/pagos/resultado-extra",
    "/pagos/resultado/../../api/config",
    "/pagos/resultado/%2e%2e/%2e%2e/api/config",
    "//evil.invalid/pagos/resultado",
    "https://evil.invalid/pagos/resultado",
    "/\\evil.invalid/pagos/resultado",
    "/pagos/resultado\n",
  ])("rechaza el destino fuera de las rutas permitidas: %s", (destination) => {
    expect(safeReturnTo(destination)).toBeNull();
    expect(
      new URL(loginHref(destination), "https://app.invalid").searchParams.get("next"),
    ).toBe("/panel");
  });
});
