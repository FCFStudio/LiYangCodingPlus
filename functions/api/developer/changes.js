// GET /api/developer/changes —— 开发者查看管理员移交的待确认改动
import { json, serverError } from "../_lib.js";
import { currentDeveloperSession, developerUnauthorized } from "./_auth.js";

export async function onRequestGet({ request, env }) {
  try {
    if (!(await currentDeveloperSession(request, env))) return developerUnauthorized();

    const rows = await env.DB.prepare(
      "SELECT id, method, path, body, before_body, status, created_at, applied_at " +
      "FROM admin_changes ORDER BY (status = 'pending') DESC, id DESC"
    ).all();

    return json({ items: rows.results }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
