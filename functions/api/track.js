// 访问埋点接口：由公共 nav.js 在页面加载时调用，写入 D1 供流量统计。
// POST /api/track  →  { ok: true }

import { json, serverError } from "./_lib.js";

// 本地日期 YYYY-MM-DD（UTC+8），与首页开站日期口径一致
function localDate() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    if (!env.DB) return json({ ok: false }, 200, "no-store");

    let path = "/";
    try {
      const body = await request.json();
      if (body && typeof body.path === "string") {
        path = body.path.slice(0, 200);
      }
    } catch (e) {}

    await env.DB.prepare(
      "INSERT INTO site_visits (visit_date, path) VALUES (?, ?)"
    ).bind(localDate(), path).run();

    return json({ ok: true }, 200, "no-store");
  } catch (e) {
    return serverError(e);
  }
}
