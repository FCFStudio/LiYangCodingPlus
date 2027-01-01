// GET  /api/open/admin/feedbacks —— 管理端：反馈列表（pending 优先）
// POST /api/open/admin/feedbacks —— 管理端：标记反馈处理状态（resolve / pending）
import { json, badRequest, notFound, serverError } from "../../_lib.js";
import { currentAdminSession, unauthorized } from "../../admin/_auth.js";

export async function onRequestGet({ request, env }) {
  try {
    if (!(await currentAdminSession(request, env))) return unauthorized();

    let rows;
    try {
      rows = await env.DB.prepare(
        "SELECT id, content, contact, ip, status, site, created_at " +
        "FROM feedbacks ORDER BY (status = 'pending') DESC, id DESC"
      ).all();
    } catch (err) {
      // 数据库尚未执行 site 字段迁移时回退为旧查询
      if (!/(no such column|no column named)/i.test(String(err && err.message ? err.message : err))) throw err;
      rows = await env.DB.prepare(
        "SELECT id, content, contact, ip, status, created_at " +
        "FROM feedbacks ORDER BY (status = 'pending') DESC, id DESC"
      ).all();
      rows.results = rows.results.map((r) => ({ ...r, site: "main" }));
    }

    return json({ items: rows.results }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!(await currentAdminSession(request, env))) return unauthorized();

    let data;
    try {
      data = await request.json();
    } catch (e) {
      return badRequest("请求内容必须是 JSON");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return badRequest("请求内容必须是 JSON 对象");
    }

    const id = Number(data.id);
    if (!Number.isInteger(id) || id <= 0) return badRequest("反馈编号不合法");

    const action = String(data.action == null ? "" : data.action).trim();
    let status;
    if (action === "resolve" || action === "handled") status = "handled";
    else if (action === "pending" || action === "reopen") status = "pending";
    else return badRequest("操作不支持");

    const info = await env.DB.prepare("UPDATE feedbacks SET status = ? WHERE id = ?")
      .bind(status, id).run();
    if (!info.meta || !info.meta.changes) return notFound("反馈不存在");

    return json({ ok: true, status }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
