// GET  /api/open/forum —— 帖子列表（置顶在前，最新在前，含评论数）
// GET  /api/open/forum?home=1 —— 首页卡片：置顶帖子 + 最近一周内讨论的帖子
// POST /api/open/forum —— 发布 Markdown 帖子 { title, content, author? }
import { json, badRequest, serverError } from "../../_lib.js";
import { clientIP, displayAuthor } from "./_utils.js";

export async function onRequestGet({ request, env }) {
  try {
    const home = new URL(request.url).searchParams.get("home") === "1";

    if (home) {
      // 置顶帖子始终展示；最近 7 天内发布或有评论的帖子按最近讨论时间展示
      const rows = await env.DB.prepare(
        "SELECT p.id, p.title, p.author, p.ip, p.created_at, p.pinned, " +
        "(SELECT COUNT(*) FROM forum_comments c WHERE c.post_id = p.id) AS comment_count, " +
        "COALESCE((SELECT MAX(c.created_at) FROM forum_comments c WHERE c.post_id = p.id), p.created_at) AS last_activity_at " +
        "FROM forum_posts p " +
        "WHERE p.pinned = 1 " +
        "OR p.created_at >= datetime('now', 'localtime', '-7 days') " +
        "OR EXISTS (SELECT 1 FROM forum_comments c WHERE c.post_id = p.id AND c.created_at >= datetime('now', 'localtime', '-7 days')) " +
        "ORDER BY CASE WHEN p.pinned = 1 THEN 0 ELSE 1 END, " +
        "CASE WHEN p.pinned = 1 THEN COALESCE(NULLIF(p.pinned_at, ''), p.created_at) ELSE last_activity_at END DESC, " +
        "p.id DESC LIMIT 10"
      ).all();

      const items = rows.results.map((row) => ({
        id: row.id,
        title: row.title,
        author: displayAuthor(row.ip, row.author),
        createdAt: row.created_at,
        lastActivityAt: row.last_activity_at,
        pinned: !!row.pinned,
        commentCount: row.comment_count || 0,
      }));

      return json({ items }, 200, "no-store");
    }

    const rows = await env.DB.prepare(
      "SELECT p.id, p.title, p.author, p.ip, p.created_at, p.pinned, substr(p.content, 1, 200) AS excerpt, " +
      "(SELECT COUNT(*) FROM forum_comments c WHERE c.post_id = p.id) AS comment_count " +
      "FROM forum_posts p ORDER BY p.pinned DESC, " +
      "CASE WHEN p.pinned = 1 THEN COALESCE(NULLIF(p.pinned_at, ''), p.created_at) ELSE p.created_at END DESC, p.id DESC LIMIT 200"
    ).all();

    const items = rows.results.map((row) => ({
      id: row.id,
      title: row.title,
      author: displayAuthor(row.ip, row.author),
      createdAt: row.created_at,
      excerpt: row.excerpt || "",
      pinned: !!row.pinned,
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

    const ip = clientIP(request);
    const info = await env.DB.prepare(
      "INSERT INTO forum_posts (title, content, author, ip) VALUES (?, ?, ?, ?)"
    ).bind(title, content, author, ip).run();

    const id = info && info.meta && info.meta.last_row_id != null
      ? info.meta.last_row_id
      : info && info.lastInsertRowid;

    return json({ ok: true, id, author: displayAuthor(ip, author) }, 201, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
