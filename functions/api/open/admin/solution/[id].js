// POST /api/open/admin/solution/:id —— 审核用户提交的题解
//   { action: "approve" } → status = approved（通过并移交开发者）
//   { action: "reject"  } → status = rejected
import { json, badRequest, notFound, serverError } from "../../../_lib.js";
import { currentAdminSession, unauthorized } from "../../../admin/_auth.js";

export async function onRequestPost({ request, env, params }) {
  try {
    if (!(await currentAdminSession(request, env))) return unauthorized();

    const id = Number(String(params.id == null ? "" : params.id));
    if (!Number.isInteger(id) || id <= 0) return badRequest("提交编号不合法");

    let data;
    try {
      data = await request.json();
    } catch (e) {
      return badRequest("请求内容必须是 JSON");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return badRequest("请求内容必须是 JSON 对象");
    }

    const action = String(data.action == null ? "" : data.action).trim();
    let status;
    if (action === "approve") status = "approved";
    else if (action === "reject") status = "rejected";
    else return badRequest("操作不支持，仅支持 approve 或 reject");

    const info = await env.DB.prepare("UPDATE user_solutions SET status = ? WHERE id = ?")
      .bind(status, id).run();
    if (!info.meta || !info.meta.changes) return notFound("提交不存在");

    return json({ ok: true, status }, 200, "no-store");
  } catch (err) {
    return serverError(err);
  }
}
