import { handleError } from "@/lib/api";
import { cancelPlan } from "@/lib/plans/cancel";
import { TOO_MANY_PROFILE_CHANGES, profileLimiter } from "@/lib/security/limits";
import { getSessionUser, jsonError, unauthorized } from "@/lib/session";

/** El titular cancela uno de sus planes: lo pagado sigue hasta su fin y el plan no admite más pagos. */
export async function POST(_req: Request, ctx: RouteContext<"/api/subscriptions/[id]/cancel">) {
  try {
    const user = await getSessionUser();
    if (!user) return unauthorized();
    if (!(await profileLimiter.hit(user.id))) return jsonError(TOO_MANY_PROFILE_CHANGES, 429);
    const { id } = await ctx.params;
    return Response.json(await cancelPlan({ id: user.id, name: user.name }, id));
  } catch (e) {
    return handleError(e);
  }
}
