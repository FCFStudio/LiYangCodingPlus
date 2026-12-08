// 首页流量统计接口：返回近七天访问量与本月访问量
// GET /api/traffic → { week: 123, month: 456 }

import { json, serverError } from "./_lib.js";

// 日期边界（UTC+8），与 middleware 写入口径一致
function dateOffset(days) {
  const d = new Date(Date.now() + 8 * 3600 * 1000 + days * 86400000);
  return d.toISOString().slice(0, 10);
}

function monthStart() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return d.toISOString().slice(0, 8) + "01";
}

export async function onRequestGet(context) {
  const { env } = context;
  try {
    if (!env.DB) return json({ week: 0, month: 0 });

    // 近七天：含今天往前 6 天
    const weekStart = dateOffset(-6);
    const monthFrom = monthStart();

    const sql =
      "SELECT " +
      "SUM(CASE WHEN visit_date >= ? THEN 1 ELSE 0 END) AS week, " +
      "SUM(CASE WHEN visit_date >= ? THEN 1 ELSE 0 END) AS month " +
      "FROM site_visits";

    const row = await env.DB.prepare(sql).bind(weekStart, monthFrom).first();
    return json(
      {
        week: Number(row && row.week) || 0,
        month: Number(row && row.month) || 0
      },
      200,
      "no-store"
    );
  } catch (e) {
    return serverError(e);
  }
}
