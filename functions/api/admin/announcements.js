// GET  /api/admin/announcements —— 公告列表（管理用，含 id）
// POST /api/admin/announcements —— 新增公告
import { json, badRequest, serverError } from "../_lib.js";
import { ANNOUNCEMENT_DATE_SQL } from "../_announcement-date.js";
import { currentSession, unauthorized } from "./_auth.js";
import { normalizeAnnouncement, readJson } from "./_announcement.js";

export async function onRequestGet({ request, env }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();

    const rows = await env.DB.prepare(
      `SELECT id, content, ${ANNOUNCEMENT_DATE_SQL} AS normalized_date
       FROM announcements
       ORDER BY normalized_date DESC, id DESC`
    ).all();

    return json({
      items: rows.results.map((row) => ({
        id: row.id,
        content: row.content,
        date: row.normalized_date,
      })),
    }, 200, "no-store");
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
      value = normalizeAnnouncement(data);
    } catch (err) {
      return badRequest(err.message || "提交内容格式不正确");
    }

    await env.DB.prepare(
      "INSERT INTO announcements (content, date) VALUES (?, ?)"
    ).bind(value.content, value.date).run();

    let id = null;
    const inserted = await env.DB.prepare("SELECT last_insert_rowid() AS id").first();
    if (inserted && inserted.id != null) id = Number(inserted.id);
    if (!Number.isInteger(id) || id <= 0) {
      const latest = await env.DB.prepare("SELECT id FROM announcements ORDER BY id DESC LIMIT 1").first();
      id = latest ? Number(latest.id) : null;
    }

    return json({ ok: true, id }, 201, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
