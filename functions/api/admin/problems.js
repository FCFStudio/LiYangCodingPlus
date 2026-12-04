// GET  /api/admin/problems —— 题目列表（管理用，含排序值与更新时间）
// POST /api/admin/problems —— 新增题目
import { json, badRequest, serverError } from "../_lib.js";
import { currentSession, unauthorized } from "./_auth.js";
import { normalizeProblem, problemInsertStatements, readJson } from "./_problem.js";

export async function onRequestGet({ request, env }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();

    const probs = await env.DB.prepare(
      "SELECT id, name, sort_order, updated_at FROM problems ORDER BY CAST(id AS INTEGER), id"
    ).all();

    const tagRows = await env.DB.prepare(
      "SELECT problem_id, tag FROM problem_tags ORDER BY problem_id, sort_order"
    ).all();

    const tagMap = {};
    for (const row of tagRows.results) {
      (tagMap[row.problem_id] ||= []).push(row.tag);
    }

    const items = probs.results.map((p) => ({
      id: p.id,
      name: p.name,
      tags: tagMap[p.id] || [],
      sortOrder: p.sort_order,
      updatedAt: p.updated_at,
    }));

    return json({ items }, 200, "no-store");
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
      value = normalizeProblem(data);
    } catch (err) {
      return badRequest(err.message || "提交内容格式不正确");
    }

    const exists = await env.DB.prepare("SELECT id FROM problems WHERE id = ?").bind(value.id).first();
    if (exists) return badRequest("问题编号已存在，请换一个编号");

    await env.DB.batch(problemInsertStatements(env.DB, value));
    return json({ ok: true, id: value.id }, 201, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
