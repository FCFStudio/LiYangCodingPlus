// GET  /api/open/forum —— 帖子列表（最新在前，含评论数）
// POST /api/open/forum —— 发布 Markdown 帖子 { title, content, author? }
import { json, badRequest, serverError } from "../../_lib.js";

// Cloudflare 边缘节点提供 CF-Connecting-IP；本地/其它环境回退到 X-Forwarded-For
function clientIP(request) {
  const cf = request.headers.get("CF-Connecting-IP");
  if (cf) return cf.split(",")[0].trim();
  const xff = request.headers.get("X-Forwarded-For");
  if (xff) return xff.split(",")[0].trim();
  return "";
}

export async function onRequestGet({ env }) {
  try {
    const rows = await env.DB.prepare(
      "SELECT p.id, p.title, p.author, p.created_at, substr(p.content, 1, 200) AS excerpt, " +
      "(SELECT COUNT(*) FROM forum_comments c WHERE c.post_id = p.id) AS comment_count " +
      "FROM forum_posts p ORDER BY p.id DESC LIMIT 200"
    ).all();

    const items = rows.results.map((row) => ({
      id: row.id,
      title: row.title,
      author: row.author || "",
      createdAt: row.created_at,
      excerpt: row.excerpt || "",
      commentCount: row.comment_count || 0,
    }));

    return json({ items }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    let data;
    try {
      data = await request.json();
    } catch (e) {
      return badRequest("请求内容必须是 JSON");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return badRequest("请求内容必须是 JSON 对象");
    }

    const title = String(data.title == null ? "" : data.title).trim();
    if (!title) return badRequest("帖子标题不能为空");
    if (title.length > 120) return badRequest("帖子标题不能超过 120 个字符");

    const content = String(data.content == null ? "" : data.content).trim();
    if (!content) return badRequest("帖子内容不能为空");
    if (content.length > 50000) return badRequest("帖子内容不能超过 50000 个字符");

    const author = String(data.author == null ? "" : data.author).trim();
    if (author.length > 40) return badRequest("昵称不能超过 40 个字符");

    const info = await env.DB.prepare(
      "INSERT INTO forum_posts (title, content, author, ip) VALUES (?, ?, ?, ?)"
    ).bind(title, content, author, clientIP(request)).run();

    const id = info && info.meta && info.meta.last_row_id != null
      ? info.meta.last_row_id
      : info && info.lastInsertRowid;

    return json({ ok: true, id }, 201, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
