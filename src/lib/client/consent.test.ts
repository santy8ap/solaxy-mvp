import { afterEach, describe, expect, it, vi } from "vitest";
import { CONSENT_COOKIE, parseConsent, readConsent, saveConsent } from "./consent";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("elección sobre las cookies", () => {
  it("sin elegir no hay permiso; solo valen «acepta» y «rechaza»", () => {
    expect(parseConsent("")).toBeNull();
    expect(parseConsent("iwe.session_token=abc")).toBeNull();
    expect(parseConsent(`${CONSENT_COOKIE}=si`)).toBeNull();
    expect(parseConsent(`tema=oscuro; ${CONSENT_COOKIE}=rechaza; otra=1`)).toBe("rechaza");
    expect(parseConsent(`${CONSENT_COOKIE}=acepta`)).toBe("acepta");
  });

  it("guarda la elección 180 días en una cookie propia (segura en https) y avisa del cambio", () => {
    const jar: string[] = [];
    const events: string[] = [];
    vi.stubGlobal("document", {
      get cookie() {
        return jar.map((c) => c.split(";")[0]).join("; ");
      },
      set cookie(v: string) {
        jar.push(v);
      },
    });
    vi.stubGlobal("window", { location: { protocol: "https:" }, dispatchEvent: (e: Event) => events.push(e.type) });
    expect(readConsent()).toBeNull();
    saveConsent("rechaza");
    expect(jar[0]).toBe(`${CONSENT_COOKIE}=rechaza; Max-Age=15552000; Path=/; SameSite=Lax; Secure`);
    expect(readConsent()).toBe("rechaza");
    expect(events).toEqual(["xge:consent"]);
  });
});
