// GET /api/open/admin/solutions —— 管理端：用户提交的推荐题解列表（pending 优先）
import { json, serverError } from "../../_lib.js";
import { currentAdminSession, unauthorized } from "../../admin/_auth.js";

export async function onRequestGet({ request, env }) {
  try {
    if (!(await currentAdminSession(request, env))) return unauthorized();

    const rows = await env.DB.prepare(
      "SELECT id, problem_id, language, code, note, ip, status, created_at " +
      "FROM user_solutions ORDER BY (status = 'pending') DESC, id DESC"
    ).all();

    return json({ items: rows.results }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
