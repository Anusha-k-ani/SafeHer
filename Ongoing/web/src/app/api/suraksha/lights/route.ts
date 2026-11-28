import { fail, json, requireUser } from "@/lib/suraksha/http";
import { advanceLight, createLight, listLights, reportLightToPolice, type StreetlightReport } from "@/lib/suraksha/store";
import { enforceCitizenIpLimit } from "@/lib/suraksha/rate-limit";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    return json({ ok: true, lights: await listLights(user.role, user.id) });
  } catch (error) {
    return fail(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role !== "public" && user.role !== "admin") throw new Error("Public login is required to report a streetlight.");
    await enforceCitizenIpLimit(request, "light", 10, 3600);
    const body = (await request.json()) as { fault?: string; description?: string; lat?: number | null; lon?: number | null };
    if (!body.fault) throw new Error("Choose a fault type.");
    return json({
      ok: true,
      light: await createLight(user.id, { fault: body.fault, description: body.description, lat: body.lat ?? null, lon: body.lon ?? null }),
    });
  } catch (error) {
    return fail(error, 401);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser(request);
    const body = (await request.json()) as { id?: string; status?: StreetlightReport["status"]; reason?: string; action?: string };
    if (!body.id) throw new Error("id is required");
    if (body.action === "report_to_police") return json({ ok: true, light: await reportLightToPolice(user, body.id) });
    if (!body.status) throw new Error("id and status are required");
    return json({ ok: true, light: await advanceLight(user, body.id, body.status, body.reason) });
  } catch (error) {
    return fail(error, 401);
  }
}
