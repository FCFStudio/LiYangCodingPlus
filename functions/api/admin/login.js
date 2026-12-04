// POST /api/admin/login —— 校验管理密钥并写入 HttpOnly 会话 Cookie
import { json, serverError } from "../_lib.js";
import { createSessionToken, isValidKey, sessionCookie } from "./_auth.js";

export async function onRequestPost({ request, env }) {
  try {
    if (!(await isValidKey(request, env))) {
      return json({ error: "密钥错误，请重新输入" }, 401, "no-store");
    }
    const token = await createSessionToken(env);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "set-cookie": sessionCookie(request, token),
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
