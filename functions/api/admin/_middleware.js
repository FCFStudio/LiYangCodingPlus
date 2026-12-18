// /api/admin/* 写操作拦截：
// 管理员保存的题目/课程/公告改动先写入 admin_changes，不直接修改正式数据；
// 开发者登录时写操作直接放行，由开发者在变更确认页应用管理员的改动。
import { currentAdminSession } from "./_auth.js";
import { currentDeveloperSession } from "../developer/_auth.js";

const WRITE_METHODS = ["POST", "PUT", "PATCH", "DELETE"];
const MANAGED_PATH = /^\/api\/admin\/(problems|problem\/[^/]+|lessons|lesson\/[^/]+|announcements|announcement\/[^/]+)\/?$/;
const BYPASS_PATH = /^\/api\/admin\/(login|logout|session)\/?$/;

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

  const info = await env.DB.prepare(
    "INSERT INTO admin_changes (method, path, body, status) VALUES (?, ?, ?, 'pending')"
  ).bind(method, path, body).run();

  return new Response(JSON.stringify({ ok: true, transferred: true, id: info.lastInsertRowid }), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-liyang-transferred": "1",
    },
  });
}
