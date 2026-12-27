// GET /api/lessons —— 课程列表（含最近新增标记）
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
    // recentRank：首页“最近新增”隐藏标记的顺序（越大越新，0 表示未打标）
    const rows = await env.DB.prepare(
      "SELECT l.id, l.title, l.name, l.status, l.intro, l.tags, rf.id AS recent_rank FROM lessons l " +
      "LEFT JOIN recent_flags rf ON rf.kind = 'lesson' AND rf.item_id = l.id " +
      "ORDER BY CAST(l.id AS INTEGER)"
    ).all();

    const items = rows.results.map(function (row) {
      return {
        id: row.id,
        title: row.title,
        name: row.name,
        status: row.status,
        intro: row.intro,
        tags: parseTags(row.tags),
        recentRank: row.recent_rank || 0,
      };
    });

    return json({ items: items }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
