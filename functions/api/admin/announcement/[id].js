// PUT    /api/admin/announcement/:id —— 修改公告
// DELETE /api/admin/announcement/:id —— 删除公告
import { json, badRequest, notFound, serverError } from "../../_lib.js";
import { currentSession, unauthorized } from "../_auth.js";
import { normalizeAnnouncement, readJson } from "../_announcement.js";

function parseId(value) {
  let decoded;
  try {
    decoded = decodeURIComponent(String(value || ""));
  } catch (e) {
    throw new Error("公告编号不合法");
  }
  const id = Number(decoded);
  if (!Number.isInteger(id) || id <= 0) throw new Error("公告编号不合法");
  return id;
}

export async function onRequestPut({ request, env, params }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();
    const id = parseId(params.id);

    const data = await readJson(request);
    if (!data) return badRequest("请求内容必须是 JSON");

    let value;
    try {
      value = normalizeAnnouncement(data);
    } catch (err) {
      return badRequest(err.message || "提交内容格式不正确");
    }

    const result = await env.DB.prepare(
      "UPDATE announcements SET content = ?, date = ? WHERE id = ?"
    ).bind(value.content, value.date, id).run();

    if (!result.meta || result.meta.changes === 0) return notFound("公告不存在");
    return json({ ok: true, id }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}

export async function onRequestDelete({ request, env, params }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();
    const id = parseId(params.id);

    const result = await env.DB.prepare("DELETE FROM announcements WHERE id = ?").bind(id).run();
    if (!result.meta || result.meta.changes === 0) return notFound("公告不存在");

    return json({ ok: true, id }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
