// GET /api/lesson?id=1 —— 单课详情（含讲义文件列表）
import { json, badRequest, notFound, serverError, query } from "./_lib.js";

// lessons.tags 以英文逗号分隔存储；读出后转数组，空项/重复项剔除。
function parseTags(value) {
  var raw = value == null ? "" : String(value);
  if (!raw.trim()) return [];
  var seen = new Set();
  var result = [];
  raw.split(",").forEach(function (tag) {
    var text = tag.trim();
    if (!text || seen.has(text)) return;
    seen.add(text);
    result.push(text);
  });
  return result;
}

function handoutURL(fileName) {
  var name = String(fileName || "").trim();
  // 数据库里存完整 http(s) 链接时直接使用；本地文件名按固定目录拼接。
  if (/^https?:\/\//i.test(name)) return name;
  return "/lesson/files/" + name;
}

export async function onRequestGet({ request, env }) {
  try {
    const id = query(request, "id");
    if (!id) return badRequest("缺少参数 id");

    const l = await env.DB.prepare(
      "SELECT id, title, name, status, intro, homework, tags, content FROM lessons WHERE id = ?"
    ).bind(id).first();

    if (!l) return notFound("课程不存在");

    const files = await env.DB.prepare(
      "SELECT file_name, label, tip FROM lesson_files WHERE lesson_id = ? ORDER BY sort_order"
    ).bind(id).all();

    const seen = new Set();
    const handouts = [];
    for (const f of files.results) {
      const url = handoutURL(f.file_name);
      if (seen.has(url)) continue;
      seen.add(url);
      handouts.push({ url: url, label: f.label, tip: f.tip });
    }

    // 前端详情用 sessionStorage 做会话内缓存，接口本身不写浏览器/CDN 缓存。
    return json(
      {
        id: l.id,
        title: l.title,
        name: l.name,
        status: l.status,
        intro: l.intro || "",
        homework: l.homework || "",
        tags: parseTags(l.tags),
        content: l.content || "",
        files: handouts,
      },
      200,
      "no-store"
    );
  } catch (err) {
    return serverError(err);
  }
}
