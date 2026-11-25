import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createUser } from "../../tests/helpers";

process.env.DATABASE_URL = `file:${path.join(mkdtempSync(path.join(tmpdir(), "xge-baja-")), "test.db")}`;
vi.stubEnv("BETTER_AUTH_SECRET", "secreto-de-prueba-suficientemente-largo-123");

let prefs: typeof import("@/lib/email-preferences");

beforeAll(async () => {
  prefs = await import("@/lib/email-preferences");
  await createUser("b1", { name: "Empresa b1" });
  await createUser("b2", { name: "Empresa b2" });
}, 120_000);

describe("enlace para darse de baja", () => {
  it("lleva la cuenta firmada: sirve solo para esa cuenta", () => {
    const token = prefs.unsubscribeToken("b1");
    expect(prefs.verifyUnsubscribeToken(token)).toBe("b1");
    expect(prefs.unsubscribePageUrl("b1")).toMatch(new RegExp(`/baja\\?t=${token.replace(".", "\\.")}$`));
    expect(prefs.unsubscribePostUrl("b1")).toMatch(/\/api\/email\/baja\?t=/);
  });

  it("rechaza un enlace alterado, de otra cuenta o incompleto", () => {
    const [, signature] = prefs.unsubscribeToken("b1").split(".");
    const otherUser = Buffer.from("b2").toString("base64url");
    expect(prefs.verifyUnsubscribeToken(`${otherUser}.${signature}`)).toBeNull();
    expect(prefs.verifyUnsubscribeToken(prefs.unsubscribeToken("b1").slice(0, -2))).toBeNull();
    expect(prefs.verifyUnsubscribeToken(`${prefs.unsubscribeToken("b1")}.extra`)).toBeNull();
    for (const bad of ["", null, undefined, "abc", ".", "x".repeat(500)]) expect(prefs.verifyUnsubscribeToken(bad)).toBeNull();
  });

  it("con otra clave del servidor, el enlace ya no sirve", () => {
    const token = prefs.unsubscribeToken("b1");
    vi.stubEnv("BETTER_AUTH_SECRET", "otra-clave-del-servidor-suficientemente-larga-456");
    expect(prefs.verifyUnsubscribeToken(token)).toBeNull();
    vi.stubEnv("BETTER_AUTH_SECRET", "secreto-de-prueba-suficientemente-largo-123");
    expect(prefs.verifyUnsubscribeToken(token)).toBe("b1");
  });
});

describe("preferencia de recordatorios", () => {
  it("activos por omisión; darse de baja dos veces conserva la primera fecha; se pueden volver a activar", async () => {
    expect(await prefs.remindersEnabled("b2")).toBe(true);
    expect(await prefs.setReminders("b2", false, 1_000)).toBe(true);
    expect(await prefs.setReminders("b2", false, 2_000)).toBe(true);
    expect(await prefs.remindersEnabled("b2")).toBe(false);
    expect([...(await prefs.usersWithoutReminders())]).toEqual(["b2"]);
    const { db } = await import("@/lib/db");
    const { emailPreference } = await import("@/lib/db/schema");
    expect((await db.select().from(emailPreference))[0]).toMatchObject({ userId: "b2", remindersOffAt: 1_000, updatedAt: 2_000 });
    await prefs.setReminders("b2", true, 3_000);
    expect(await prefs.remindersEnabled("b2")).toBe(true);
    expect(await prefs.usersWithoutReminders()).toEqual(new Set());
  });

  it("una cuenta que no existe no se guarda", async () => {
    expect(await prefs.setReminders("nadie", false)).toBe(false);
  });
});
