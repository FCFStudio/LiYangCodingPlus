// 公告管理：请求校验工具（下划线开头，不作为路由）

export async function readJson(request) {
  try {
    const data = await request.json();
    return data && typeof data === "object" ? data : null;
  } catch (e) {
    return null;
  }
}

export function normalizeAnnouncement(data) {
  const raw = data || {};
  const content = String(raw.content == null ? "" : raw.content).trim();
  if (!content) throw new Error("公告内容不能为空");
  if (content.length > 2000) throw new Error("公告内容不能超过 2000 个字符");

  let date = String(raw.date == null ? "" : raw.date).trim();
  if (!date) date = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("日期格式应为 年-月-日");

  const parsed = new Date(date + "T00:00:00Z");
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error("日期不存在，请重新选择");
  }

  return { content, date };
}
