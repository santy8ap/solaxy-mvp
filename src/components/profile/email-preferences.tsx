"use client";
import { useState } from "react";
import { goToLoginIfSignedOut, refetch, SESSION_CLOSED, useJson } from "@/lib/client/use-json";
import { ErrorNote } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";

const URL = "/api/profile/emails";

/** Qué correos recibe el titular. Los recordatorios se pueden apagar; los avisos de pagos, retiros y la cuenta, no. */
export function EmailPreferences() {
  const { data } = useJson<{ reminders: boolean; sending: boolean }>(URL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = async (reminders: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(URL, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ reminders }) });
      if (goToLoginIfSignedOut(res)) throw new Error(SESSION_CLOSED);
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "No se pudo guardar tu elección.");
      await refetch(URL);
      toast(reminders ? "Volverás a recibir los recordatorios." : "Listo: ya no te enviaremos recordatorios.");
    } catch (err) {
      setError(err instanceof TypeError ? "No se pudo conectar. Revisa tu internet e inténtalo de nuevo." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="correos" className="mt-16 scroll-mt-24 border-t border-line-strong pt-8" aria-labelledby="emails-title">
      <h2 id="emails-title" className="text-xl font-medium">
        Correos
      </h2>
      <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-mute">
        Te escribimos al correo de tu cuenta de Google. No enviamos publicidad.
        {data && !data.sending && " Por ahora no estamos enviando correos: tu elección se aplicará cuando empecemos."}
      </p>
      <div className="mt-7 grid gap-x-16 gap-y-10 lg:grid-cols-2">
        <div>
          <h3 className="font-medium">Recordatorios</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-mute">Cuando se acerca una mensualidad, cuando un plan queda en pausa y cuando está por terminar.</p>
          <p className="mt-3 text-sm text-fog" aria-live="polite">
            {data ? (data.reminders ? "Los estás recibiendo." : "Te diste de baja: no te los enviamos.") : "Cargando tu elección…"}
          </p>
          {error && <ErrorNote className="mt-3">{error}</ErrorNote>}
          <button type="button" className="btn btn-ghost mt-4" onClick={() => void change(!data?.reminders)} disabled={!data || busy}>
            {data && !data.reminders ? "Volver a recibirlos" : "Darme de baja de los recordatorios"}
          </button>
        </div>
        <div>
          <h3 className="font-medium">Avisos de tus pagos, retiros y tu cuenta</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-mute">
            Te confirman un pago, un retiro o una devolución, y te responden lo que nos pides. Son parte del servicio, así que no se pueden apagar; también los ves en los avisos de tu panel.
          </p>
        </div>
      </div>
    </section>
  );
}
