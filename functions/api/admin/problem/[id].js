// GET    /api/admin/problem/:id —— 单题完整内容（编辑用）
// PUT    /api/admin/problem/:id —— 修改任意题目
// DELETE /api/admin/problem/:id —— 删除任意题目
import { json, badRequest, notFound, serverError } from "../../_lib.js";
import { currentSession, unauthorized } from "../_auth.js";
import {
  normalizeProblem,
  problemDeleteStatements,
  problemUpdateStatements,
  readJson,
  validateId,
} from "../_problem.js";

function decodeSegment(value) {
  const raw = String(value || "");
  try {
    return validateId(decodeURIComponent(raw));
  } catch (e) {
    throw new Error("问题编号不合法");
  }
}

async function readProblem(db, id) {
  const p = await db.prepare(
    "SELECT id, name, description, input_format, output_format, hint, solution, sort_order, updated_at FROM problems WHERE id = ?"
  ).bind(id).first();
  if (!p) return null;

  const tagRows = await db.prepare(
    "SELECT tag FROM problem_tags WHERE problem_id = ? ORDER BY sort_order, rowid"
  ).bind(id).all();
  const sampleRows = await db.prepare(
    "SELECT input, output FROM problem_samples WHERE problem_id = ? ORDER BY sort_order, id"
  ).bind(id).all();
  const solRows = await db.prepare(
    "SELECT id, language, code FROM problem_solutions WHERE problem_id = ? ORDER BY sort_order, id"
  ).bind(id).all();
  const solutions = solRows.results.length
    ? solRows.results
    : p.solution ? [{ id: 0, language: "cpp", code: p.solution }] : [];

  return {
    id: p.id,
    name: p.name,
    description: p.description,
    inputFormat: p.input_format,
    outputFormat: p.output_format,
    hint: p.hint,
    solution: p.solution,
    solutions,
    sortOrder: p.sort_order,
    updatedAt: p.updated_at,
    tags: tagRows.results.map((row) => row.tag),
    samples: sampleRows.results,
  };
}

export async function onRequestGet({ request, env, params }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();
    const id = decodeSegment(params.id);
    const problem = await readProblem(env.DB, id);
    if (!problem) return notFound("问题不存在");
    return json(problem, 200, "no-store");
  } catch (err) {
    return badRequest(err.message || "问题编号不合法");
  }
}

export async function onRequestPut({ request, env, params }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();
    const id = decodeSegment(params.id);
    const data = await readJson(request);
    if (!data) return badRequest("请求内容必须是 JSON");

    let value;
    try {
      value = normalizeProblem(data, id);
    } catch (err) {
      return badRequest(err.message || "提交内容格式不正确");
    }

    const exists = await env.DB.prepare("SELECT id FROM problems WHERE id = ?").bind(id).first();
    if (!exists) return notFound("问题不存在");

    if (value.id !== id) {
      const target = await env.DB.prepare("SELECT id FROM problems WHERE id = ?").bind(value.id).first();
      if (target) return badRequest("问题编号已被占用，请换一个编号");
    }

    await env.DB.batch(problemUpdateStatements(env.DB, value, id));
    return json({ ok: true, id: value.id, renamed: value.id !== id }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}

export async function onRequestDelete({ request, env, params }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();
    const id = decodeSegment(params.id);

    const exists = await env.DB.prepare("SELECT id FROM problems WHERE id = ?").bind(id).first();
    if (!exists) return notFound("问题不存在");

    await env.DB.batch(problemDeleteStatements(env.DB, id));
    return json({ ok: true, id }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
