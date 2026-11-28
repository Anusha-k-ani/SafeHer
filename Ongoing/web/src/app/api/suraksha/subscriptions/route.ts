import { fail, json, requireUser } from "@/lib/suraksha/http";
import { listRiskSubscriptions, removeRiskSubscription, upsertRiskSubscription } from "@/lib/suraksha/store";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role !== "public" && user.role !== "admin") {
      throw new Error("Risk Alert subscriptions are for citizen accounts.");
    }
    return json({ ok: true, subscriptions: await listRiskSubscriptions(user.id) });
  } catch (error) {
    return fail(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role !== "public" && user.role !== "admin") {
      throw new Error("Risk Alert subscriptions are for citizen accounts.");
    }
    const body = (await request.json()) as { area?: string };
    if (!body.area) throw new Error("area is required");
    return json({ ok: true, subscription: await upsertRiskSubscription(user.id, body.area) });
  } catch (error) {
    return fail(error, 400);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser(request);
    const id = new URL(request.url).searchParams.get("id");
    if (!id) throw new Error("id is required");
    return json(await removeRiskSubscription(user.id, id));
  } catch (error) {
    return fail(error, 400);
  }
}
