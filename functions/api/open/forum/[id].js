// GET  /api/open/forum/:id —— 帖子详情 + 评论列表
// POST /api/open/forum/:id —— 发表 Markdown 评论 { content, author? }
import { json, badRequest, notFound, serverError } from "../../_lib.js";
import { clientIP, displayAuthor, parsePostId } from "./_utils.js";

export async function onRequestGet({ env, params }) {
  try {
    const id = parsePostId(params.id);
    if (!id) return badRequest("帖子编号不合法");

    const post = await env.DB.prepare(
      "SELECT id, title, content, author, ip, created_at, pinned FROM forum_posts WHERE id = ?"
    ).bind(id).first();
    if (!post) return notFound("帖子不存在");

    const comments = await env.DB.prepare(
      "SELECT id, author, ip, content, created_at FROM forum_comments WHERE post_id = ? ORDER BY id ASC"
    ).bind(id).all();

    return json({
      post: {
        id: post.id,
        title: post.title,
        content: post.content,
        author: displayAuthor(post.ip, post.author),
        createdAt: post.created_at,
        pinned: !!post.pinned,
      },
      comments: comments.results.map((row) => ({
        id: row.id,
        author: displayAuthor(row.ip, row.author),
        content: row.content,
        createdAt: row.created_at,
      })),
    }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}

export async function onRequestPost({ request, env, params }) {
  try {
    const id = parsePostId(params.id);
    if (!id) return badRequest("帖子编号不合法");

    const post = await env.DB.prepare("SELECT id FROM forum_posts WHERE id = ?").bind(id).first();
    if (!post) return notFound("帖子不存在");

    let data;
    try {
      data = await request.json();
    } catch (e) {
      return badRequest("请求内容必须是 JSON");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return badRequest("请求内容必须是 JSON 对象");
    }

    const content = String(data.content == null ? "" : data.content).trim();
    if (!content) return badRequest("评论内容不能为空");
    if (content.length > 20000) return badRequest("评论内容不能超过 20000 个字符");

    const author = String(data.author == null ? "" : data.author).trim();
    if (author.length > 40) return badRequest("昵称不能超过 40 个字符");

    const ip = clientIP(request);
    const info = await env.DB.prepare(
      "INSERT INTO forum_comments (post_id, author, content, ip) VALUES (?, ?, ?, ?)"
    ).bind(id, author, content, ip).run();

    const commentId = info && info.meta && info.meta.last_row_id != null
      ? info.meta.last_row_id
      : info && info.lastInsertRowid;

    return json({ ok: true, id: commentId, author: displayAuthor(ip, author) }, 201, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
