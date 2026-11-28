import { fail, json, requireUser } from "@/lib/suraksha/http";
import { listAuthorityAccounts, updateAuthorityAccount } from "@/lib/suraksha/accounts";
import type { Role } from "@/lib/suraksha/domain";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role !== "admin") throw new Error("Only an admin can manage accounts.");
    return json({ ok: true, accounts: listAuthorityAccounts() });
  } catch (error) {
    return fail(error, 401);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser(request);
    if (user.role !== "admin") throw new Error("Only an admin can manage accounts.");
    const body = (await request.json()) as { id?: string; role?: Role; disabled?: boolean; name?: string };
    if (!body.id) throw new Error("id is required");
    const account = updateAuthorityAccount(user.id, body.id, {
      role: body.role,
      disabled: body.disabled,
      name: body.name,
    });
    return json({ ok: true, account });
  } catch (error) {
    return fail(error, 401);
  }
}
