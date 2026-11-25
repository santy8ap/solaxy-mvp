import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ensureReady } from "@/lib/db/init";
import { writeTransaction } from "@/lib/db/transaction";
import { emailPreference, user } from "@/lib/db/schema";
import { authSecret, baseUrl } from "@/lib/env";

/**
 * Darse de baja de los recordatorios por correo (mensualidad por vencer, plan en pausa o por terminar). Los avisos
 * de los pagos, los retiros y la cuenta no se apagan: son parte del servicio.
 *
 * Cada recordatorio lleva un enlace firmado para darse de baja sin ingresar (y el encabezado List-Unsubscribe para el
 * botón de baja del correo, RFC 8058). La firma solo sirve para apagar los recordatorios de esa cuenta: no da acceso a
 * nada más. Volver a activarlos se hace desde el perfil, con la sesión.
 */

const PURPOSE = "baja-recordatorios";

const sign = (userId: string) => createHmac("sha256", authSecret()).update(`${PURPOSE}:${userId}`).digest("base64url");

/** El token del enlace para darse de baja: la cuenta y su firma. */
export function unsubscribeToken(userId: string) {
  return `${Buffer.from(userId, "utf8").toString("base64url")}.${sign(userId)}`;
}

/** La cuenta de un token válido, o null. */
export function verifyUnsubscribeToken(token: string | null | undefined): string | null {
  if (!token || token.length > 400) return null;
  const [encoded, signature, extra] = token.split(".");
  if (!encoded || !signature || extra !== undefined) return null;
  const userId = Buffer.from(encoded, "base64url").toString("utf8");
  if (!userId || userId.length > 200) return null;
  const expected = Buffer.from(sign(userId));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected) ? userId : null;
}

/** La página para darse de baja (el enlace del pie de cada recordatorio). */
export const unsubscribePageUrl = (userId: string) => `${baseUrl()}/baja?t=${unsubscribeToken(userId)}`;

/** La dirección que usa el botón de baja del propio correo (POST de un clic, RFC 8058). */
export const unsubscribePostUrl = (userId: string) => `${baseUrl()}/api/email/baja?t=${unsubscribeToken(userId)}`;

/** ¿Recibe los recordatorios? Sin preferencia guardada, sí. */
export async function remindersEnabled(userId: string) {
  await ensureReady();
  const [row] = await db.select({ off: emailPreference.remindersOffAt }).from(emailPreference).where(eq(emailPreference.userId, userId));
  return row?.off == null;
}

/** Las cuentas que se dieron de baja, para el envío de los recordatorios. */
export async function usersWithoutReminders(): Promise<Set<string>> {
  await ensureReady();
  const rows = await db.select({ userId: emailPreference.userId }).from(emailPreference).where(isNotNull(emailPreference.remindersOffAt));
  return new Set(rows.map((r) => r.userId));
}

/** Activa o apaga los recordatorios. Devuelve false si la cuenta no existe. */
export async function setReminders(userId: string, enabled: boolean, now = Date.now()) {
  await ensureReady();
  const [exists] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId));
  if (!exists) return false;
  await writeTransaction((tx) =>
    tx
      .insert(emailPreference)
      .values({ userId, remindersOffAt: enabled ? null : now, updatedAt: now })
      .onConflictDoUpdate({
        target: emailPreference.userId,
        // Darse de baja dos veces conserva la fecha de la primera.
        set: { remindersOffAt: enabled ? null : sql`coalesce(${emailPreference.remindersOffAt}, ${now})`, updatedAt: now },
      }),
  );
  return true;
}
