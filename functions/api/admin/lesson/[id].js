// GET    /api/admin/lesson/:id —— 单门课程完整内容（编辑用）
// PUT    /api/admin/lesson/:id —— 修改任意课程（含课程编号）
// DELETE /api/admin/lesson/:id —— 删除任意课程
import { json, badRequest, notFound, serverError } from "../../_lib.js";
import { currentSession, unauthorized } from "../_auth.js";
import {
  normalizeLesson,
  lessonDeleteStatements,
  lessonUpdateStatements,
  parseTags,
  readJson,
  validateLessonId,
} from "../_lesson.js";

function decodeSegment(value) {
  const raw = String(value || "");
  try {
    return validateLessonId(decodeURIComponent(raw));
  } catch (e) {
    throw new Error("课程编号不合法");
  }
}

async function readLesson(db, id) {
  const l = await db.prepare(
    "SELECT id, title, name, status, intro, content, homework, tags, sort_order, updated_at FROM lessons WHERE id = ?"
  ).bind(id).first();
  if (!l) return null;

  const fileRows = await db.prepare(
    "SELECT file_name, label, tip FROM lesson_files WHERE lesson_id = ? ORDER BY sort_order, id"
  ).bind(id).all();

  return {
    id: l.id,
    title: l.title,
    name: l.name,
    status: l.status,
    tags: parseTags(l.tags),
    intro: l.intro || "",
    content: l.content || "",
    homework: l.homework || "",
    handouts: fileRows.results.map((f) => ({
      label: f.label,
      url: f.file_name,
      tip: f.tip,
    })),
    sortOrder: l.sort_order,
    updatedAt: l.updated_at,
  };
}

export async function onRequestGet({ request, env, params }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();
    const id = decodeSegment(params.id);
    const lesson = await readLesson(env.DB, id);
    if (!lesson) return notFound("课程不存在");
    return json(lesson, 200, "no-store");
  } catch (err) {
    return badRequest(err.message || "课程编号不合法");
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
      value = normalizeLesson(data, id);
    } catch (err) {
      return badRequest(err.message || "提交内容格式不正确");
    }

    const exists = await env.DB.prepare("SELECT id FROM lessons WHERE id = ?").bind(id).first();
    if (!exists) return notFound("课程不存在");

    if (value.id !== id) {
      const target = await env.DB.prepare("SELECT id FROM lessons WHERE id = ?").bind(value.id).first();
      if (target) return badRequest("课程编号已被占用，请换一个编号");
    }

    await env.DB.batch(lessonUpdateStatements(env.DB, value, id));
    return json({ ok: true, id: value.id, renamed: value.id !== id }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}

export async function onRequestDelete({ request, env, params }) {
  try {
    if (!(await currentSession(request, env))) return unauthorized();
    const id = decodeSegment(params.id);

    const exists = await env.DB.prepare("SELECT id FROM lessons WHERE id = ?").bind(id).first();
    if (!exists) return notFound("课程不存在");

    await env.DB.batch(lessonDeleteStatements(env.DB, id));
    return json({ ok: true, id }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
