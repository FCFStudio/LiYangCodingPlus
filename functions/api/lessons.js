// GET /api/lessons —— 课程列表
import { json, serverError } from "./_lib.js";

// 与单课详情一致：lessons.tags 用英文逗号分隔，接口对外统一返回数组。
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

export async function onRequestGet({ env }) {
  try {
    // 课程列表按课时编号自动升序（由小到大），不再依赖 sort_order 手工维护
    const rows = await env.DB.prepare(
      "SELECT id, title, name, status, intro, tags FROM lessons ORDER BY CAST(id AS INTEGER)"
    ).all();

    const items = rows.results.map(function (row) {
      return Object.assign({}, row, { tags: parseTags(row.tags) });
    });

    return json({ items: items }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
