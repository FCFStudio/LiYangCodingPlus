// GET  /api/admin/lessons —— 课程列表（管理用，含标签数组）
// POST /api/admin/lessons —— 新增课程
import { json, badRequest, serverError } from "../_lib.js";
import { currentSession, unauthorized } from "./_auth.js";
import { normalizeLesson, lessonInsertStatements, parseTags, readJson } from "./_lesson.js";

export async function onRequestGet({ request, env }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();

    const rows = await env.DB.prepare(
      "SELECT id, title, name, status, tags, sort_order, updated_at FROM lessons ORDER BY CAST(id AS INTEGER), id"
    ).all();

    const items = rows.results.map((l) => ({
      id: l.id,
      title: l.title,
      name: l.name,
      status: l.status,
      tags: parseTags(l.tags),
      sortOrder: l.sort_order,
      updatedAt: l.updated_at,
    }));

    return json({ items }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();

    const data = await readJson(request);
    if (!data) return badRequest("请求内容必须是 JSON");

    let value;
    try {
      value = normalizeLesson(data);
    } catch (err) {
      return badRequest(err.message || "提交内容格式不正确");
    }

    const exists = await env.DB.prepare("SELECT id FROM lessons WHERE id = ?").bind(value.id).first();
    if (exists) return badRequest("课程编号已存在，请换一个编号");

    await env.DB.batch(lessonInsertStatements(env.DB, value));
    return json({ ok: true, id: value.id }, 201, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
