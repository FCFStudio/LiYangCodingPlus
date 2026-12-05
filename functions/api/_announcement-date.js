// 公告日期归一化：兼容历史数据里的 2026-12-2 这种未补零写法。
// 先转成 YYYY-MM-DD 再输出和排序，避免字符串比较错乱。
export const ANNOUNCEMENT_DATE_SQL =
  "printf('%04d-%02d-%02d', " +
  "CAST(COALESCE(substr(date, 1, 4), '0') AS INTEGER), " +
  "CAST(COALESCE(substr(date, 6, 2), '0') AS INTEGER), " +
  "CAST(COALESCE(substr(date, 9, 2), '0') AS INTEGER))";
