import { connection } from "next/server";
import { z } from "zod";
import { handleError, readJson } from "@/lib/api";
import { customerEmailConfig } from "@/lib/customer-email";
import { remindersEnabled, setReminders } from "@/lib/email-preferences";
import { TOO_MANY_PROFILE_CHANGES, profileLimiter } from "@/lib/security/limits";
import { getSessionUser, jsonError, unauthorized } from "@/lib/session";

const Body = z.object({ reminders: z.boolean() });

const view = async (userId: string) => ({ reminders: await remindersEnabled(userId), sending: customerEmailConfig().enabled });

/** Qué correos recibe el titular: los recordatorios se pueden apagar; los avisos de pagos y retiros no. */
export async function GET() {
  try {
    await connection();
    const user = await getSessionUser();
    if (!user) return unauthorized();
    return Response.json(await view(user.id));
  } catch (e) {
    return handleError(e);
  }
}

export async function PUT(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const b = Body.parse(await readJson(req));
    if (!(await profileLimiter.hit(user.id))) return jsonError(TOO_MANY_PROFILE_CHANGES, 429);
    await setReminders(user.id, b.reminders);
    return Response.json(await view(user.id));
  } catch (e) {
    return handleError(e);
  }
}
