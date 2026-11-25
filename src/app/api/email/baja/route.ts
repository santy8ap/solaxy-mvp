import { connection } from "next/server";
import { handleError } from "@/lib/api";
import { setReminders, verifyUnsubscribeToken } from "@/lib/email-preferences";
import { jsonError } from "@/lib/session";

/**
 * Baja de los recordatorios con el enlace firmado de un correo, sin ingresar. Lo usan el botón «Cancelar
 * suscripción» del propio correo (POST de un clic, RFC 8058) y la página /baja. Un GET no da de baja a nadie: los
 * filtros de correo abren los enlaces por su cuenta.
 */
export async function POST(req: Request) {
  try {
    await connection();
    const userId = verifyUnsubscribeToken(new URL(req.url).searchParams.get("t"));
    if (!userId || !(await setReminders(userId, false))) return jsonError("Este enlace para darte de baja no es válido.", 400);
    return Response.json({ reminders: false });
  } catch (e) {
    return handleError(e);
  }
}
