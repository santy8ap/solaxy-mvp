"use client";
import Link from "next/link";
import { useState } from "react";
import { postJson, refetch } from "@/lib/client/use-json";
import { formatDate } from "@/lib/format";
import type { SubscriptionDTO } from "@/lib/portfolio";
import { ErrorNote } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";

/**
 * Cancelar un plan en un paso, sin llamar ni escribir a nadie: lo pagado sigue generando hasta su fin, el plan no
 * admite más pagos y no hay costos (ver /reembolsos).
 */
export function CancelPlanButton({ sub, now }: { sub: SubscriptionDTO; now: number | null }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runs = now != null && sub.paidUntil > now;

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await postJson(`/api/subscriptions/${encodeURIComponent(sub.id)}/cancel`);
      await refetch("/api/portfolio");
      setOpen(false);
      toast(`Cancelaste el ${sub.planName}.`);
    } catch (err) {
      setError(err instanceof TypeError ? "No se pudo conectar. Revisa tu internet e inténtalo de nuevo." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>
        Cancelar el plan
      </button>
      <Modal open={open} onClose={() => !busy && setOpen(false)} title={`Cancelar el ${sub.planName}`}>
        <div className="space-y-4 text-sm leading-relaxed text-fog">
          <p>
            {runs
              ? `Lo que ya pagaste sigue generando energía hasta el ${formatDate(sub.paidUntil)}, y su venta queda en tu saldo para que la retires.`
              : "El plan se cierra ahora. La energía que ya generó sigue en tu saldo para que la retires."}
          </p>
          <p>El plan no admite más pagos y dejamos de enviarte recordatorios. No hay multas ni costos por cancelar.</p>
          <p className="text-mute">
            Si tienes un pago de este plan que todavía se está verificando y se confirma, te lo devolvemos completo.{" "}
            <Link href="/reembolsos#cancelar" className="link text-fog" target="_blank">
              Cómo funciona
            </Link>
          </p>
        </div>
        {error && <ErrorNote className="mt-5">{error}</ErrorNote>}
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)} disabled={busy}>
            Volver
          </button>
          <button type="button" className="btn btn-solid" onClick={() => void confirm()} disabled={busy}>
            {busy ? "Cancelando…" : "Sí, cancelar el plan"}
          </button>
        </div>
      </Modal>
    </>
  );
}
