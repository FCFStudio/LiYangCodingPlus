// POST /api/open/solution —— 匿名提交推荐题解，写入 user_solutions（status=pending）
import { json, badRequest, serverError } from "../_lib.js";

const LANGUAGES = ["cpp", "python", "java", "c"];

// Cloudflare 边缘节点提供 CF-Connecting-IP；本地/其它环境回退到 X-Forwarded-For
function clientIP(request) {
  const cf = request.headers.get("CF-Connecting-IP");
  if (cf) return cf.split(",")[0].trim();
  const xff = request.headers.get("X-Forwarded-For");
  if (xff) return xff.split(",")[0].trim();
  return "";
}

export async function onRequestPost({ request, env }) {
  try {
    let data;
    try {
      data = await request.json();
    } catch (e) {
      return badRequest("请求内容必须是 JSON");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return badRequest("请求内容必须是 JSON 对象");
    }

    const problemId = String(data.problem_id == null ? "" : data.problem_id).trim();
    if (!/^\d{1,40}$/.test(problemId)) return badRequest("题号必须是 1-40 位数字");

    const language = String(data.language == null ? "" : data.language).trim();
    if (LANGUAGES.indexOf(language) === -1) return badRequest("语言不支持");

    const code = String(data.code == null ? "" : data.code);
    if (!code.trim()) return badRequest("代码不能为空");
    if (code.length > 200000) return badRequest("代码不能超过 200000 个字符");

    const note = String(data.note == null ? "" : data.note);
    if (note.length > 500) return badRequest("备注不能超过 500 个字符");

    await env.DB.prepare(
      "INSERT INTO user_solutions (problem_id, language, code, note, ip, status) VALUES (?, ?, ?, ?, ?, 'pending')"
    ).bind(problemId, language, code, note, clientIP(request)).run();

    return json({ ok: true }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
