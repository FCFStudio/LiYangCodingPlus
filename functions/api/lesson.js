// GET /api/lesson?id=1 —— 单课详情（含讲义文件列表）
import { json, badRequest, notFound, serverError, query } from "./_lib.js";

// 第一课、第二课的讲义改为外部文件；其余课程仍使用 lesson_files.file_name。
const LESSON_HANDOUT_URLS = {
  "1": "https://resources.5aqima.com/resource/auxiliaryMaterials/d516900cb67a45b586afe02b9586d183.pdf?attname=%E8%AF%BE%E5%A0%82%E8%AE%B2%E4%B9%89.pdf",
  "2": "https://resources.5aqima.com/resource/auxiliaryMaterials/878a123e78cd4f979c0c20317cc57ab2.pdf?attname=%E8%AF%BE%E5%A0%82%E8%AE%B2%E4%B9%89.pdf",
};

function handoutURL(lessonId, fileName) {
  if (LESSON_HANDOUT_URLS[lessonId]) return LESSON_HANDOUT_URLS[lessonId];
  const name = String(fileName || "").trim();
  if (/^(https?:)?\/\//i.test(name)) return name;
  return "/lesson/files/" + name;
}

export async function onRequestGet({ request, env }) {
  try {
    const id = query(request, "id");
    if (!id) return badRequest("缺少参数 id");

    const l = await env.DB.prepare(
      "SELECT id, title, name, status, content FROM lessons WHERE id = ?"
    ).bind(id).first();

    if (!l) return notFound("课程不存在");

    const files = await env.DB.prepare(
      "SELECT file_name, label, tip FROM lesson_files WHERE lesson_id = ? ORDER BY sort_order"
    ).bind(id).all();

    const seen = new Set();
    const handouts = [];
    for (const f of files.results) {
      const url = handoutURL(id, f.file_name);
      if (seen.has(url)) continue;
      seen.add(url);
      handouts.push({ url, label: f.label, tip: f.tip });
    }

    return json({
      id: l.id,
      title: l.title,
      name: l.name,
      status: l.status,
      content: l.content || "",
      files: handouts,
    });
  } catch (err) {
    return serverError(err);
  }
}
