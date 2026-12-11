// 课程管理：请求校验与 D1 写入语句（下划线开头，不作为路由）

export async function readJson(request) {
  try {
    const data = await request.json();
    return data && typeof data === "object" ? data : null;
  } catch (e) {
    return null;
  }
}

export function validateLessonId(value) {
  const id = String(value == null ? "" : value).trim();
  if (!/^[0-9]{1,40}$/.test(id)) {
    throw new Error("课程编号只能输入数字，且不超过 40 位");
  }
  return id;
}

function text(value, label, max) {
  if (value == null) return "";
  if (typeof value !== "string") throw new Error(`${label} 必须是文本`);
  if (value.length > max) throw new Error(`${label} 不能超过 ${max} 个字符`);
  return value.replace(/\r\n?/g, "\n");
}

// lessons.tags 以英文逗号分隔存储；读出后统一转成数组。
export function parseTags(value) {
  const raw = value == null ? "" : String(value);
  if (!raw.trim()) return [];
  const seen = new Set();
  const tags = [];
  raw.split(",").forEach((item) => {
    const tag = String(item == null ? "" : item).trim();
    if (!tag || seen.has(tag)) return;
    seen.add(tag);
    tags.push(tag);
  });
  return tags;
}

function handoutUrl(value) {
  const url = String(value == null ? "" : value).trim();
  if (!url) throw new Error("讲义链接不能为空");
  if (/^https?:\/\//i.test(url)) {
    if (url.length > 2000) throw new Error("讲义链接不能超过 2000 个字符");
    return url;
  }
  // 本地文件只接受纯文件名，避免路径穿越及 javascript: 等非 http(s) 协议。
  if (url.length > 500) throw new Error("讲义文件名不能超过 500 个字符");
  if (/[/\\:]/.test(url) || url.indexOf("..") !== -1) {
    throw new Error("讲义链接必须是 http(s) 地址或本地文件名");
  }
  return url;
}

export function normalizeLesson(data, idFromPath) {
  const raw = data || {};
  let id;

  if (raw.id != null && String(raw.id).trim() !== "") {
    id = validateLessonId(raw.id);
  } else if (idFromPath != null) {
    id = validateLessonId(idFromPath);
  } else {
    id = validateLessonId(raw.id);
  }

  const title = String(raw.title == null ? "" : raw.title).trim();
  if (!title) throw new Error("课时名不能为空");
  if (title.length > 200) throw new Error("课时名不能超过 200 个字符");

  const name = String(raw.name == null ? "" : raw.name).trim();
  if (!name) throw new Error("课程名不能为空");
  if (name.length > 200) throw new Error("课程名不能超过 200 个字符");

  const status = String(raw.status == null ? "" : raw.status).trim();
  if (status.length > 100) throw new Error("状态不能超过 100 个字符");

  if (raw.tags != null && !Array.isArray(raw.tags)) throw new Error("课程标签必须是数组");
  const tags = [];
  const seenTags = new Set();
  for (const item of raw.tags || []) {
    const tag = String(item == null ? "" : item).trim();
    if (!tag) continue;
    if (tag.length > 40) throw new Error("单个标签不能超过 40 个字符");
    if (/[,，、|]/.test(tag)) throw new Error("标签不能包含逗号、顿号或竖线");
    if (seenTags.has(tag)) continue;
    seenTags.add(tag);
    tags.push(tag);
    if (tags.length >= 30) break;
  }

  if (raw.handouts != null && !Array.isArray(raw.handouts)) throw new Error("课堂讲义必须是数组");
  const handouts = [];
  for (const item of raw.handouts || []) {
    if (!item || typeof item !== "object") throw new Error("讲义格式不正确");
    const label = String(item.label == null ? "" : item.label).trim() || "课堂讲义";
    if (label.length > 200) throw new Error("讲义名称不能超过 200 个字符");
    handouts.push({
      label,
      url: handoutUrl(item.url),
      tip: text(item.tip, "讲义说明", 500),
    });
    // 一课只保留一条讲义链接；后台表单也只提供单个链接输入。
    if (handouts.length >= 1) break;
  }

  return {
    id,
    title,
    name,
    status,
    tags,
    intro: text(raw.intro, "课程简介", 200000),
    content: text(raw.content, "课程内容", 200000),
    homework: text(raw.homework, "课后作业", 200000),
    handouts,
  };
}

function mainValues(v) {
  return [v.id, v.title, v.name, v.status, v.intro, v.content, v.homework, v.tags.join(","), Number(v.id) || 0];
}

const MAIN_COLUMNS = "id, title, name, status, intro, content, homework, tags, sort_order";

function handoutStatements(db, v) {
  return v.handouts.map((h, index) =>
    db.prepare("INSERT INTO lesson_files (lesson_id, file_name, label, tip, sort_order) VALUES (?, ?, ?, ?, ?)")
      .bind(v.id, h.url, h.label, h.tip, index)
  );
}

export function lessonInsertStatements(db, v) {
  const statements = [
    db.prepare(
      `INSERT INTO lessons (${MAIN_COLUMNS}, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','localtime'))`
    ).bind(...mainValues(v)),
  ];
  return statements.concat(handoutStatements(db, v));
}

export function lessonUpdateStatements(db, v, oldId) {
  const targetId = oldId || v.id;
  const statements = [];

  if (targetId !== v.id) {
    statements.push(db.prepare("DELETE FROM lesson_files WHERE lesson_id = ?").bind(v.id));
    statements.push(db.prepare("DELETE FROM lesson_files WHERE lesson_id = ?").bind(targetId));
    statements.push(
      db.prepare(
        `UPDATE lessons SET id = ?, title = ?, name = ?, status = ?, intro = ?, content = ?, homework = ?, tags = ?, updated_at = datetime('now','localtime') WHERE id = ?`
      ).bind(v.id, v.title, v.name, v.status, v.intro, v.content, v.homework, v.tags.join(","), targetId)
    );
  } else {
    statements.push(
      db.prepare(
        `UPDATE lessons SET title = ?, name = ?, status = ?, intro = ?, content = ?, homework = ?, tags = ?, updated_at = datetime('now','localtime') WHERE id = ?`
      ).bind(v.title, v.name, v.status, v.intro, v.content, v.homework, v.tags.join(","), v.id)
    );
    statements.push(db.prepare("DELETE FROM lesson_files WHERE lesson_id = ?").bind(v.id));
  }

  return statements.concat(handoutStatements(db, v));
}

export function lessonDeleteStatements(db, id) {
  return [
    db.prepare("DELETE FROM lesson_files WHERE lesson_id = ?").bind(id),
    db.prepare("DELETE FROM lessons WHERE id = ?").bind(id),
  ];
}
