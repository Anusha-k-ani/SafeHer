import { fail, json, requireUser } from "@/lib/suraksha/http";
import {
  listAudit,
  listNotices,
  markAllNoticesRead,
  markNoticeRead,
  overview,
  unreadNoticeCount,
} from "@/lib/suraksha/store";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const notices = await listNotices(user.id);
    return json({
      ok: true,
      notices,
      unread_count: await unreadNoticeCount(user.id),
      audit: await listAudit(user.role),
      overview: user.role === "public" || user.role === "patrol" ? null : await overview(),
    });
  } catch (error) {
    return fail(error, 401);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser(request);
    const body = (await request.json()) as { action?: string; id?: string };
    if (body.action === "mark_all_read") {
      return json({ ok: true, ...(await markAllNoticesRead(user.id)), unread_count: 0 });
    }
    if (body.action === "mark_read" || body.id) {
      if (!body.id) throw new Error("id is required");
      const notice = await markNoticeRead(user.id, body.id);
      return json({ ok: true, notice, unread_count: await unreadNoticeCount(user.id) });
    }
    throw new Error("action must be mark_read or mark_all_read");
  } catch (error) {
    return fail(error, 400);
  }
}
