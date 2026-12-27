// GET /api/problems —— 问题列表（含标签、最近新增标记）
import { json, serverError } from "./_lib.js";

export async function onRequestGet({ env }) {
  try {
    // 问题列表按题号自动升序（由小到大），不再依赖 sort_order 手工维护
    // recentRank：首页“最近新增”隐藏标记的顺序（越大越新，0 表示未打标）
    const probs = await env.DB.prepare(
      "SELECT p.id, p.name, rf.id AS recent_rank FROM problems p " +
      "LEFT JOIN recent_flags rf ON rf.kind = 'problem' AND rf.item_id = p.id " +
      "ORDER BY CAST(p.id AS INTEGER)"
    ).all();

    const tags = await env.DB.prepare(
      "SELECT problem_id, tag FROM problem_tags ORDER BY problem_id, sort_order"
    ).all();

    const tagMap = {};
    for (const t of tags.results) {
      (tagMap[t.problem_id] ||= []).push(t.tag);
    }

    const items = probs.results.map((p) => ({
      id: p.id,
      name: p.name,
      tags: tagMap[p.id] || [],
      recentRank: p.recent_rank || 0,
    }));

    return json({ items }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
