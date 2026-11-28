import { fail, json, requireUser } from "@/lib/suraksha/http";
import { listMessages, markMessagesRead, postMessage } from "@/lib/suraksha/store";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    const reportId = new URL(request.url).searchParams.get("report_id");
    if (!reportId) throw new Error("report_id is required");
    await markMessagesRead(user, reportId);
    return json({ ok: true, messages: await listMessages(user, reportId) });
  } catch (error) {
    return fail(error, 400);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request);
    const body = (await request.json()) as { report_id?: string; body?: string };
    if (!body.report_id) throw new Error("report_id is required");
    const message = await postMessage(user, body.report_id, body.body || "");
    return json({ ok: true, message });
  } catch (error) {
    return fail(error, 400);
  }
}
