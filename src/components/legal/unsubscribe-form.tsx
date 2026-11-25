"use client";
import Link from "next/link";
import { useState } from "react";
import { ErrorNote } from "@/components/ui/field";

/** Darse de baja de los recordatorios con el enlace de un correo: un botón, sin ingresar. */
export function UnsubscribeForm({ token, alreadyOff }: { token: string; alreadyOff: boolean }) {
  const [done, setDone] = useState(alreadyOff);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/email/baja?t=${encodeURIComponent(token)}`, { method: "POST" });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "No pudimos darte de baja. Inténtalo de nuevo.");
      setDone(true);
    } catch (err) {
      setError(err instanceof TypeError ? "No se pudo conectar. Revisa tu internet e inténtalo de nuevo." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div role="status">
        <h1 className="display text-[2.5rem] leading-tight sm:text-[3.25rem]">Listo: no te enviaremos más recordatorios</h1>
        <p className="mt-5 max-w-[60ch] leading-relaxed text-fog">
          Ya no recibirás los recordatorios de mensualidades ni de planes por terminar. Los correos de tus pagos, tus retiros y tu cuenta siguen llegando, porque son parte del servicio.
        </p>
        <p className="mt-4 max-w-[60ch] text-sm leading-relaxed text-mute">
          Puedes volver a activarlos cuando quieras desde{" "}
          <Link href="/panel/perfil#correos" className="link text-fog">
            tu perfil
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="display text-[2.5rem] leading-tight sm:text-[3.25rem]">¿Dejar de recibir los recordatorios?</h1>
      <p className="mt-5 max-w-[60ch] leading-relaxed text-fog">
        Son los correos que te avisan que se acerca una mensualidad, que un plan quedó en pausa o que está por terminar. Los correos de tus pagos, tus retiros y tu cuenta seguirán llegando.
      </p>
      {error && <ErrorNote className="mt-6">{error}</ErrorNote>}
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="btn btn-solid" onClick={() => void confirm()} disabled={busy}>
          {busy ? "Un momento…" : "Darme de baja"}
        </button>
        <Link href="/" className="btn btn-ghost">
          No, seguir recibiéndolos
        </Link>
      </div>
    </div>
  );
}
