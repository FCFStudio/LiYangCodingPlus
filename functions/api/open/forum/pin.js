// GET  /api/open/forum/pin —— 查询当前会话是否可以置顶帖子（管理员或开发者）
// POST /api/open/forum/pin —— 置顶或取消置顶帖子 { id, pinned }
import { json, badRequest, notFound, serverError } from "../../_lib.js";
import { currentSession } from "../../admin/_auth.js";
import { parsePostId } from "./_utils.js";

export async function onRequestGet({ request, env }) {
  try {
    const session = await currentSession(request, env);
    return json({ canPin: !!session }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const session = await currentSession(request, env);
    if (!session) {
      return json({ error: "需要管理员或开发者权限" }, 403, "no-store");
    }

    let data;
    try {
      data = await request.json();
    } catch (e) {
      return badRequest("请求内容必须是 JSON");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return badRequest("请求内容必须是 JSON 对象");
    }

    const id = parsePostId(data.id);
    if (!id) return badRequest("帖子编号不合法");
    const pinned = (data.pinned === true || data.pinned === 1 || data.pinned === "1" || data.pinned === "true") ? 1 : 0;

    const exists = await env.DB.prepare("SELECT id FROM forum_posts WHERE id = ?").bind(id).first();
    if (!exists) return notFound("帖子不存在");

    await env.DB.prepare(
      "UPDATE forum_posts SET pinned = ?, pinned_at = CASE WHEN ? = 1 THEN datetime('now', 'localtime') ELSE '' END WHERE id = ?"
    ).bind(pinned, pinned, id).run();

    return json({ ok: true, id, pinned: !!pinned }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
