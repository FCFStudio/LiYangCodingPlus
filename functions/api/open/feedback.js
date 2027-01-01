// POST /api/open/feedback —— 匿名提交反馈，写入 feedbacks（status=pending）
import { json, badRequest, serverError } from "../_lib.js";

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

    const content = String(data.content == null ? "" : data.content).trim();
    if (!content) return badRequest("反馈内容不能为空");
    if (content.length > 20000) return badRequest("反馈内容不能超过 20000 个字符");

    const contact = String(data.contact == null ? "" : data.contact).trim();
    if (contact.length > 200) return badRequest("联系方式不能超过 200 个字符");

    const site = String(data.site == null ? "" : data.site).trim().toLowerCase();
    if (site && site !== "main" && site !== "exp") return badRequest("反馈站点不合法");
    const siteValue = site || "main";

    try {
      await env.DB.prepare(
        "INSERT INTO feedbacks (content, contact, ip, status, site) VALUES (?, ?, ?, 'pending', ?)"
      ).bind(content, contact, clientIP(request), siteValue).run();
    } catch (err) {
      // 数据库尚未执行 site 字段迁移时回退为旧写法，不影响反馈提交
      if (!/(no such column|no column named)/i.test(String(err && err.message ? err.message : err))) throw err;
      await env.DB.prepare(
        "INSERT INTO feedbacks (content, contact, ip, status) VALUES (?, ?, ?, 'pending')"
      ).bind(content, contact, clientIP(request)).run();
    }

    return json({ ok: true, site: siteValue }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
