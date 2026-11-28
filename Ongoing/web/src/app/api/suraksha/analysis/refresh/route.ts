import { json, fail, requireUser } from "@/lib/suraksha/http";
import { readRefresh, scheduleAnalysis } from "@/lib/suraksha/refresh";

export async function GET(request: Request) {
  try {
    await requireUser(request);
    return json({ ok: true, refresh: readRefresh() });
  } catch (error) {
    return fail(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    if (!["supervisor", "reviewer", "admin"].includes(user.role)) {
      throw new Error("Only authority roles can refresh analysis.");
    }
    const refresh = scheduleAnalysis();
    return json({
      ok: true,
      refresh,
      note:
        refresh.state === "running" || refresh.state === "requested"
          ? "Safety information is updating. Figures on screen stay at the last successful update until this finishes."
          : "Safety information updated.",
    });
  } catch (error) {
    return fail(error, 401);
  }
}
