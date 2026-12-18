// /api/admin/* 写操作拦截：
// 管理员保存的题目/课程/公告改动先写入 admin_changes，不直接修改正式数据；
// 开发者登录时写操作直接放行，由开发者在变更确认页应用管理员的改动。
import { currentAdminSession } from "./_auth.js";
import { currentDeveloperSession } from "../developer/_auth.js";

const WRITE_METHODS = ["POST", "PUT", "PATCH", "DELETE"];
const MANAGED_PATH = /^\/api\/admin\/(problems|problem\/[^/]+|lessons|lesson\/[^/]+|announcements|announcement\/[^/]+)\/?$/;
const BYPASS_PATH = /^\/api\/admin\/(login|logout|session)\/?$/;

// 读取保存前的正式数据，供开发者逐项对比。直接查 D1，不依赖内部 HTTP 请求。
async function readBeforeSnapshot(env, method, path) {
  if (method === "POST") return "";

  const detail = /^\/api\/admin\/(problem|lesson|announcement)\/([^/]+)$/.exec(path);
  if (!detail) return "";

  const kind = detail[1];
  const id = detail[2];
  const numericId = Number(id);

  try {
    let value = null;
    if (kind === "announcement") {
      value = await env.DB.prepare(
        "SELECT id, content, date FROM announcements WHERE id = ?"
      ).bind(numericId).first();
    } else if (kind === "problem") {
      const p = await env.DB.prepare(
        "SELECT id, name, description, input_format, output_format, hint, solution, sort_order, updated_at FROM problems WHERE id = ?"
      ).bind(id).first();
      if (p) {
        const tags = await env.DB.prepare(
          "SELECT tag FROM problem_tags WHERE problem_id = ? ORDER BY sort_order, rowid"
        ).bind(id).all();
        const samples = await env.DB.prepare(
          "SELECT input, output FROM problem_samples WHERE problem_id = ? ORDER BY sort_order, id"
        ).bind(id).all();
        const sols = await env.DB.prepare(
          "SELECT language, code FROM problem_solutions WHERE problem_id = ? ORDER BY sort_order, id"
        ).bind(id).all();
        value = {
          id: p.id,
          name: p.name,
          description: p.description,
          inputFormat: p.input_format,
          outputFormat: p.output_format,
          hint: p.hint,
          tags: tags.results.map(function (r) { return r.tag; }),
          samples: samples.results,
          solutions: sols.results,
          sortOrder: p.sort_order,
          updatedAt: p.updated_at,
        };
      }
    } else if (kind === "lesson") {
      const l = await env.DB.prepare(
        "SELECT id, title, name, status, intro, content, homework, tags, sort_order, updated_at FROM lessons WHERE id = ?"
      ).bind(id).first();
      if (l) {
        const files = await env.DB.prepare(
          "SELECT file_name, label, tip FROM lesson_files WHERE lesson_id = ? ORDER BY sort_order, id"
        ).bind(id).all();
        value = {
          id: l.id,
          title: l.title,
          name: l.name,
          status: l.status,
          tags: String(l.tags || "").split(",").filter(function (x) { return x; }),
          intro: l.intro || "",
          content: l.content || "",
          homework: l.homework || "",
          handouts: files.results.map(function (f) { return { label: f.label, url: f.file_name, tip: f.tip }; }),
          sortOrder: l.sort_order,
          updatedAt: l.updated_at,
        };
      }
    }
    return value ? JSON.stringify(value) : "";
  } catch (e) {
    return "";
  }
}

export async function onRequest({ request, env, next }) {
  const method = String(request.method || "").toUpperCase();
  if (WRITE_METHODS.indexOf(method) === -1) return next();

  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  if (BYPASS_PATH.test(path) || !MANAGED_PATH.test(path)) return next();

  // 管理页会显式声明角色，避免同浏览器同时保留两种会话时误判。
  const declaredRole = String(request.headers.get("x-liyang-role") || "").trim();
  if (declaredRole === "developer") {
    if (!(await currentDeveloperSession(request, env))) {
      return new Response(JSON.stringify({ error: "请先验证开发者密钥" }), {
        status: 401,
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
      });
    }
    return next();
  }

  // 未声明角色时：开发者会话优先直接放行（兼容旧页面）。
  if (declaredRole !== "admin" && (await currentDeveloperSession(request, env))) return next();

  // 未登录交给原路由返回 401。
  if (!(await currentAdminSession(request, env))) return next();

  let body = "";
  try { body = await request.text(); } catch (e) { body = ""; }
  if (body.length > 200000) body = body.slice(0, 200000);

  const beforeBody = await readBeforeSnapshot(env, method, path);

  const info = await env.DB.prepare(
    "INSERT INTO admin_changes (method, path, body, before_body, status) VALUES (?, ?, ?, ?, 'pending')"
  ).bind(method, path, body, beforeBody).run();

  return new Response(JSON.stringify({ ok: true, transferred: true, id: info.lastInsertRowid }), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-liyang-transferred": "1",
    },
  });
}
