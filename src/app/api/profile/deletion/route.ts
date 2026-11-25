import { headers } from "next/headers";
import { connection } from "next/server";
import { z } from "zod";
import { handleError, readJson } from "@/lib/api";
import { auth } from "@/lib/auth";
import { deleteOwnAccount, holderDeletionBlockers, lastDeletionRequest } from "@/lib/privacy";
import { TOO_MANY_ORDERS, orderLimiter } from "@/lib/security/limits";
import { getSessionUser, jsonError, unauthorized } from "@/lib/session";

const Body = z.object({ reason: z.string().max(600).optional() });

const view = (r: Awaited<ReturnType<typeof lastDeletionRequest>>) =>
  r && { id: r.id, status: r.status, reason: r.reason, createdAt: r.createdAt, dueAt: r.dueAt, resolvedAt: r.resolvedAt, resolution: r.resolution };

/** Cómo va la última solicitud de eliminación y qué impide hoy eliminar la cuenta al instante. */
export async function GET() {
  try {
    await connection();
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const [request, blockers] = await Promise.all([lastDeletionRequest(user.id), holderDeletionBlockers(user.id)]);
    return Response.json({ request: view(request), blockers });
  } catch (e) {
    return handleError(e);
  }
}

/**
 * El titular elimina su cuenta. Si nada lo impide, se elimina ya y se cierra la sesión en este navegador; si algo lo
 * impide (un plan vigente, saldo, operaciones en curso), queda la solicitud y el equipo responde dentro del plazo.
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    const b = Body.parse(await readJson(req));
    if (!(await orderLimiter.hit(user.id))) return jsonError(TOO_MANY_ORDERS, 429);
    const r = await deleteOwnAccount({ id: user.id, name: user.name }, b.reason);
    if (!r.deleted) return Response.json({ deleted: false, request: view(r.request), blockers: r.blockers }, { status: r.created ? 201 : 200 });
    // Las sesiones ya se borraron de la base; esto además borra las cookies de este navegador.
    const out = new Headers({ "content-type": "application/json" });
    const signedOut = await auth.api.signOut({ headers: await headers(), asResponse: true }).catch(() => null);
    for (const cookie of signedOut?.headers.getSetCookie() ?? []) out.append("set-cookie", cookie);
    return new Response(JSON.stringify({ deleted: true, keepsAccounting: r.keepsAccounting }), { status: 200, headers: out });
  } catch (e) {
    return handleError(e);
  }
}
