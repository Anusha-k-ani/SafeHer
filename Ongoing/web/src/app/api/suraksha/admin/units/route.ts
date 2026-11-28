import { fail, json, requireUser } from "@/lib/suraksha/http";
import { createUnit, listUnits, updateUnit, type PatrolUnit } from "@/lib/suraksha/store";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role !== "admin" && user.role !== "supervisor") throw new Error("Not allowed.");
    return json({ ok: true, units: await listUnits() });
  } catch (error) {
    return fail(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const body = (await request.json()) as {
      id?: string;
      name?: string;
      district?: string;
      member_user_id?: string;
      last_latitude?: number | null;
      last_longitude?: number | null;
    };
    if (!body.name || !body.district || !body.member_user_id) {
      throw new Error("name, district, and member_user_id are required");
    }
    return json({
      ok: true,
      unit: await createUnit(user, {
        id: body.id,
        name: body.name,
        district: body.district,
        member_user_id: body.member_user_id,
        last_latitude: body.last_latitude,
        last_longitude: body.last_longitude,
      }),
    });
  } catch (error) {
    return fail(error, 401);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser(request);
    const body = (await request.json()) as {
      id?: string;
      name?: string;
      district?: string;
      member_user_id?: string;
      last_latitude?: number | null;
      last_longitude?: number | null;
      availability?: PatrolUnit["availability"];
    };
    if (!body.id) throw new Error("id is required");
    return json({
      ok: true,
      unit: await updateUnit(user, body.id, {
        name: body.name,
        district: body.district,
        member_user_id: body.member_user_id,
        last_latitude: body.last_latitude,
        last_longitude: body.last_longitude,
        availability: body.availability,
      }),
    });
  } catch (error) {
    return fail(error, 401);
  }
}
