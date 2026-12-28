// 论坛接口公共工具（下划线开头，Cloudflare Pages 不会把它当成路由）

// Cloudflare 边缘节点提供 CF-Connecting-IP；本地/其它环境回退到 X-Forwarded-For
export function clientIP(request) {
  const cf = request.headers.get("CF-Connecting-IP");
  if (cf) return cf.split(",")[0].trim();
  const xff = request.headers.get("X-Forwarded-For");
  if (xff) return xff.split(",")[0].trim();
  return "";
}

// 论坛显示用户名格式：IP地址-填写的名字；未填写名字时只显示 IP，两者都没有时为空
export function displayAuthor(ip, name) {
  const addr = String(ip == null ? "" : ip).trim();
  const nick = String(name == null ? "" : name).trim();
  if (addr && nick) return addr + "-" + nick;
  return nick || addr || "";
}

export function parsePostId(value) {
  const raw = String(value == null ? "" : value).trim();
  if (!/^[0-9]{1,12}$/.test(raw)) return 0;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : 0;
}
