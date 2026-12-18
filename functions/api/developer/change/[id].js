// POST /api/developer/change/:id —— 确认或拒绝管理员移交的改动
//   { action: "apply" }  → 以开发者身份重放原请求，成功后标记为 applied
//   { action: "reject" } → 标记为 rejected
import { json, badRequest, notFound, serverError } from "../../_lib.js";
import { currentDeveloperSession, developerUnauthorized } from "../_auth.js";

export async function onRequestPost({ request, env, params }) {
  try {
    if (!(await currentDeveloperSession(request, env))) return developerUnauthorized();

    const id = Number(String(params.id == null ? "" : params.id));
    if (!Number.isInteger(id) || id <= 0) return badRequest("变更编号不合法");

    let data;
    try { data = await request.json(); } catch (e) { return badRequest("请求内容必须是 JSON"); }
    if (!data || typeof data !== "object") return badRequest("请求内容必须是 JSON 对象");

    const action = String(data.action == null ? "" : data.action).trim();
    if (action !== "apply" && action !== "reject") return badRequest("操作不支持");

    const row = await env.DB.prepare(
      "SELECT id, method, path, body, status FROM admin_changes WHERE id = ?"
    ).bind(id).first();
    if (!row) return notFound("变更不存在");
    if (row.status !== "pending") return badRequest("该变更已处理");

    if (action === "reject") {
      await env.DB.prepare("UPDATE admin_changes SET status = 'rejected' WHERE id = ?").bind(id).run();
      return json({ ok: true, status: "rejected" }, 200, "no-store");
    }

    const method = String(row.method || "POST").toUpperCase();
    const target = new URL(String(row.path), request.url);
    const headers = { "x-liyang-role": "developer" };
    const cookie = request.headers.get("cookie");
    if (cookie) headers.cookie = cookie;
    if (["POST", "PUT", "PATCH"].indexOf(method) !== -1) headers["content-type"] = "application/json";

    const replay = await fetch(target.toString(), {
      method: method,
      headers: headers,
      body: ["POST", "PUT", "PATCH"].indexOf(method) !== -1 ? String(row.body || "{}") : undefined,
      redirect: "manual",
    });

    if (!replay.ok) {
      const detail = await replay.text().catch(function () { return ""; });
      return json({ error: "应用失败：" + detail.slice(0, 200) }, 500, "no-store");
    }

    await env.DB.prepare(
      "UPDATE admin_changes SET status = 'applied', applied_at = datetime('now','localtime') WHERE id = ?"
    ).bind(id).run();

    return json({ ok: true, status: "applied" }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
