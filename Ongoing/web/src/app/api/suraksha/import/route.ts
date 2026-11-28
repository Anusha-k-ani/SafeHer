import { fail, json, requireUser } from "@/lib/suraksha/http";
import { importLegacyJsonIfNeeded, pgOpsEnabled } from "@/lib/suraksha/persist";

/** One-shot: import local/legacy JSON into Postgres when ops tables are empty. Admin only. */
export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role !== "admin") throw new Error("Admin only.");
    if (!pgOpsEnabled()) {
      return json({ ok: false, error: "SUPABASE_SERVICE_ROLE_KEY not configured." }, 400);
    }
    const result = await importLegacyJsonIfNeeded();
    return json({ ok: true, ...result });
  } catch (error) {
    return fail(error, 403);
  }
}
