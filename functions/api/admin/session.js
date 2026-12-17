// GET /api/admin/session —— 查询当前是否已通过密钥验证
import { json, serverError } from "../_lib.js";
import { currentAdminSession } from "./_auth.js";

export async function onRequestGet({ request, env }) {
  try {
    const session = await currentAdminSession(request, env);
    return json(
      session ? { authenticated: true } : { authenticated: false },
      200,
      "no-store"
    );
  } catch (err) {
    return serverError(err);
  }
}
