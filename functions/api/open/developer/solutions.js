// GET /api/open/developer/solutions —— 开发者端：查看全部用户提交的推荐题解
import { json, serverError } from "../../_lib.js";
import { currentDeveloperSession, developerUnauthorized } from "../../developer/_auth.js";

export async function onRequestGet({ request, env }) {
  try {
    if (!(await currentDeveloperSession(request, env))) return developerUnauthorized();

    const rows = await env.DB.prepare(
      "SELECT id, problem_id, language, code, note, ip, status, created_at " +
      "FROM user_solutions ORDER BY (status = 'pending') DESC, id DESC"
    ).all();

    return json({ items: rows.results }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
