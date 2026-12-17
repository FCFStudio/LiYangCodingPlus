// GET /api/problem?id=1000 —— 单题详情（题面、标签、样例、题解）
import { json, badRequest, notFound, serverError, query } from "./_lib.js";

export async function onRequestGet({ request, env }) {
  try {
    const id = query(request, "id");
    if (!id) return badRequest("缺少参数 id");

    const p = await env.DB.prepare(
      "SELECT id, name, description, input_format, output_format, hint, solution FROM problems WHERE id = ?"
    ).bind(id).first();

    if (!p) return notFound("问题不存在");

    const tags = await env.DB.prepare(
      "SELECT tag FROM problem_tags WHERE problem_id = ? ORDER BY sort_order, rowid"
    ).bind(id).all();

    // 样例按组号（sort_order）排序；组号相同时按录入先后（id 自增）兜底
    const samples = await env.DB.prepare(
      "SELECT input, output FROM problem_samples WHERE problem_id = ? ORDER BY sort_order, id"
    ).bind(id).all();

    // 多语言题解；无记录时用旧 solution 字段回退为一条 cpp 题解
    const solRows = await env.DB.prepare(
      "SELECT id, language, code FROM problem_solutions WHERE problem_id = ? ORDER BY sort_order, id"
    ).bind(id).all();
    const solutions = solRows.results.length
      ? solRows.results
      : p.solution ? [{ id: 0, language: "cpp", code: p.solution }] : [];

    // 缓存由前端 sessionStorage 控制，接口本身不写入浏览器/CDN 缓存。
    return json(
      {
        id: p.id,
        name: p.name,
        description: p.description,
        inputFormat: p.input_format,
        outputFormat: p.output_format,
        hint: p.hint,
        solution: p.solution,
        solutions,
        tags: tags.results.map((t) => t.tag),
        samples: samples.results,
      },
      200,
      "no-store"
    );
  } catch (err) {
    return serverError(err);
  }
}
