// 首页流量统计接口：返回近七天/本月访问量，以及按天聚合的访问序列（供首页流量图表按天更新）
// GET /api/traffic → { week, month, days: [{ date, count }], updated }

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
    if (!env.DB) return json({ week: 0, month: 0, days: [] });

    const weekStart = dateOffset(-6);
    const monthFrom = monthStart();
    const yearStart = dateOffset(-364);

    const [summary, rows] = await Promise.all([
      env.DB.prepare(
        "SELECT " +
        "SUM(CASE WHEN visit_date >= ? THEN 1 ELSE 0 END) AS week, " +
        "SUM(CASE WHEN visit_date >= ? THEN 1 ELSE 0 END) AS month " +
        "FROM site_visits"
      ).bind(weekStart, monthFrom).first(),
      env.DB.prepare(
        "SELECT visit_date, COUNT(*) AS count FROM site_visits " +
        "WHERE visit_date >= ? GROUP BY visit_date ORDER BY visit_date"
      ).bind(yearStart).all()
    ]);

    const byDate = {};
    (rows && rows.results ? rows.results : []).forEach((r) => {
      if (r && r.visit_date) byDate[r.visit_date] = Number(r.count) || 0;
    });

    // 补齐缺漏日期，保证按天连续（图表按天更新）
    const days = [];
    for (let i = 0; i < 365; i++) {
      const date = dateOffset(i - 364);
      days.push({ date, count: byDate[date] || 0 });
    }

    return json(
      {
        week: Number(summary && summary.week) || 0,
        month: Number(summary && summary.month) || 0,
        days,
        updated: dateOffset(0)
      },
      200,
      "no-store"
    );
  } catch (e) {
    return serverError(e);
  }
}
