// 题目管理：请求校验与 D1 写入语句（下划线开头，不作为路由）
import { isLanguage } from "../_solution-lang.js";

export async function readJson(request) {
  try {
    const data = await request.json();
    return data && typeof data === "object" ? data : null;
  } catch (e) {
    return null;
  }
}

export function validateId(value) {
  const id = String(value == null ? "" : value).trim();
  if (!/^[0-9]{1,40}$/.test(id)) {
    throw new Error("问题编号只能输入数字，且不超过 40 位");
  }
  return id;
}

function text(value, label, max) {
  if (value == null) return "";
  if (typeof value !== "string") throw new Error(`${label} 必须是文本`);
  if (value.length > max) throw new Error(`${label} 不能超过 ${max} 个字符`);
  return value.replace(/\r\n?/g, "\n");
}

function sortOrder(value, id) {
  if (value === undefined || value === null || value === "") return Number(id) || 0;
  const n = Number(value);
  if (!Number.isInteger(n)) throw new Error("排序值必须是整数");
  return Math.max(-999999, Math.min(999999, n));
}

export function normalizeProblem(data, idFromPath) {
  const raw = data || {};
  let id;

  if (raw.id != null && String(raw.id).trim() !== "") {
    id = validateId(raw.id);
  } else if (idFromPath != null) {
    id = validateId(idFromPath);
  } else {
    id = validateId(raw.id);
  }

  const name = String(raw.name == null ? "" : raw.name).trim();
  if (!name) throw new Error("问题名称不能为空");
  if (name.length > 200) throw new Error("问题名称不能超过 200 个字符");

  if (raw.tags != null && !Array.isArray(raw.tags)) throw new Error("标签必须是数组");
  const tags = [];
  const seen = new Set();
  for (const item of raw.tags || []) {
    const tag = String(item == null ? "" : item).trim();
    if (!tag) continue;
    if (tag.length > 60) throw new Error("单个标签不能超过 60 个字符");
    if (seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
    if (tags.length >= 30) break;
  }

  if (raw.samples != null && !Array.isArray(raw.samples)) throw new Error("样例必须是数组");
  const samples = [];
  for (const item of raw.samples || []) {
    if (!item || typeof item !== "object") throw new Error("样例格式不正确");
    samples.push({
      input: text(item.input, "样例输入", 20000),
      output: text(item.output, "样例输出", 20000),
    });
    if (samples.length >= 30) break;
  }

  // 多语言题解：优先使用 solutions 数组；未提供时把旧 solution 当作一条 cpp 题解。
  const legacySolution = text(raw.solution, "题解源码", 200000);
  let rawSolutions = raw.solutions;
  if (rawSolutions == null) {
    rawSolutions = legacySolution ? [{ language: "cpp", code: legacySolution }] : [];
  }
  if (!Array.isArray(rawSolutions)) throw new Error("题解必须是数组");
  const solutions = [];
  for (const item of rawSolutions) {
    if (!item || typeof item !== "object") throw new Error("题解格式不正确");
    const language = String(item.language == null ? "" : item.language);
    if (!isLanguage(language)) throw new Error("题解语言不支持：" + language);
    const code = text(item.code, "题解源码", 200000);
    if (!code) continue;
    solutions.push({ language, code });
    if (solutions.length >= 30) break;
  }

  return {
    id,
    name,
    description: text(raw.description, "问题描述", 200000),
    inputFormat: text(raw.inputFormat, "输入格式", 200000),
    outputFormat: text(raw.outputFormat, "输出格式", 200000),
    hint: text(raw.hint, "提示", 200000),
    solution: solutions.length ? solutions[0].code : legacySolution,
    sortOrder: sortOrder(raw.sortOrder, id),
    tags,
    samples,
    solutions,
  };
}

function mainValues(v) {
  return [v.id, v.name, v.description, v.inputFormat, v.outputFormat, v.hint, v.solution, v.sortOrder];
}

function solutionInsertStatements(db, v, problemId) {
  return v.solutions.map((s, index) =>
    db.prepare(
      "INSERT INTO problem_solutions (problem_id, language, code, sort_order) VALUES (?, ?, ?, ?)"
    ).bind(problemId, s.language, s.code, index)
  );
}

const MAIN_COLUMNS =
  "id, name, description, input_format, output_format, hint, solution, sort_order";

export function problemInsertStatements(db, v) {
  const statements = [
    db.prepare(
      `INSERT INTO problems (${MAIN_COLUMNS}, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now','localtime'))`
    ).bind(...mainValues(v)),
  ];
  v.tags.forEach((tag, index) => {
    statements.push(
      db.prepare("INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES (?, ?, ?)").bind(v.id, tag, index)
    );
  });
  v.samples.forEach((sample, index) => {
    statements.push(
      db.prepare("INSERT INTO problem_samples (problem_id, input, output, sort_order) VALUES (?, ?, ?, ?)")
        .bind(v.id, sample.input, sample.output, index)
    );
  });
  solutionInsertStatements(db, v, v.id).forEach((s) => statements.push(s));
  return statements;
}

export function problemUpdateStatements(db, v, oldId) {
  const targetId = oldId || v.id;
  const statements = [];

  if (targetId !== v.id) {
    statements.push(db.prepare("DELETE FROM problem_tags WHERE problem_id = ?").bind(v.id));
    statements.push(db.prepare("DELETE FROM problem_samples WHERE problem_id = ?").bind(v.id));
    statements.push(db.prepare("DELETE FROM problem_solutions WHERE problem_id = ?").bind(v.id));
    statements.push(db.prepare("DELETE FROM problem_tags WHERE problem_id = ?").bind(targetId));
    statements.push(db.prepare("DELETE FROM problem_samples WHERE problem_id = ?").bind(targetId));
    statements.push(db.prepare("DELETE FROM problem_solutions WHERE problem_id = ?").bind(targetId));
    statements.push(
      db.prepare(
        `UPDATE problems SET id = ?, name = ?, description = ?, input_format = ?, output_format = ?, hint = ?, solution = ?, sort_order = ?, updated_at = datetime('now','localtime') WHERE id = ?`
      ).bind(v.id, v.name, v.description, v.inputFormat, v.outputFormat, v.hint, v.solution, v.sortOrder, targetId)
    );
  } else {
    statements.push(
      db.prepare(
        `UPDATE problems SET name = ?, description = ?, input_format = ?, output_format = ?, hint = ?, solution = ?, sort_order = ?, updated_at = datetime('now','localtime') WHERE id = ?`
      ).bind(v.name, v.description, v.inputFormat, v.outputFormat, v.hint, v.solution, v.sortOrder, v.id)
    );
    statements.push(db.prepare("DELETE FROM problem_tags WHERE problem_id = ?").bind(v.id));
    statements.push(db.prepare("DELETE FROM problem_samples WHERE problem_id = ?").bind(v.id));
    statements.push(db.prepare("DELETE FROM problem_solutions WHERE problem_id = ?").bind(v.id));
  }

  v.tags.forEach((tag, index) => {
    statements.push(
      db.prepare("INSERT INTO problem_tags (problem_id, tag, sort_order) VALUES (?, ?, ?)").bind(v.id, tag, index)
    );
  });
  v.samples.forEach((sample, index) => {
    statements.push(
      db.prepare("INSERT INTO problem_samples (problem_id, input, output, sort_order) VALUES (?, ?, ?, ?)")
        .bind(v.id, sample.input, sample.output, index)
    );
  });
  solutionInsertStatements(db, v, v.id).forEach((s) => statements.push(s));
  return statements;
}

export function problemDeleteStatements(db, id) {
  return [
    db.prepare("DELETE FROM problem_tags WHERE problem_id = ?").bind(id),
    db.prepare("DELETE FROM problem_samples WHERE problem_id = ?").bind(id),
    db.prepare("DELETE FROM problem_solutions WHERE problem_id = ?").bind(id),
    db.prepare("DELETE FROM problems WHERE id = ?").bind(id),
  ];
}
