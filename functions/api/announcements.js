// GET /api/announcements —— 首页公告
import { json, serverError } from "./_lib.js";
import { ANNOUNCEMENT_DATE_SQL } from "./_announcement-date.js";

export async function onRequestGet({ env }) {
  try {
    const rows = await env.DB.prepare(
      `SELECT content, ${ANNOUNCEMENT_DATE_SQL} AS normalized_date
       FROM announcements
       ORDER BY normalized_date DESC, id DESC`
    ).all();

    return json({
      items: rows.results.map((row) => ({ content: row.content, date: row.normalized_date })),
    });
  } catch (err) {
    return serverError(err);
  }
}
