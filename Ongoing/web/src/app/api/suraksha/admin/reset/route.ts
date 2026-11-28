import { fail, json, requireUser } from "@/lib/suraksha/http";
import { overview, platformMode, resetOpsStore } from "@/lib/suraksha/store";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role !== "admin") throw new Error("Only an admin can view platform mode.");
    return json({ ok: true, mode: await platformMode(), overview: await overview() });
  } catch (error) {
    return fail(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const body = (await request.json().catch(() => ({}))) as { confirm?: string };
    if (body.confirm !== "RESET") throw new Error('Type confirm: "RESET" to wipe the operational store.');
    const db = await resetOpsStore(user);
    return json({
      ok: true,
      note: "Operational store reset to demo seed. Analysis files were not deleted.",
      overview: {
        reports: db.reports.length,
        sos: db.sos.length,
        tasks: db.tasks.length,
        units: db.units.length,
      },
    });
  } catch (error) {
    return fail(error, 401);
  }
}
