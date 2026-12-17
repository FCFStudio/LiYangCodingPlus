// POST /api/developer/login —— 校验开发者密钥并写入独立的会话 Cookie
import { json, serverError } from "../_lib.js";
import { createDeveloperSessionToken, isValidDeveloperKey, developerSessionCookie } from "./_auth.js";

export async function onRequestPost({ request, env }) {
  try {
    if (!(await isValidDeveloperKey(request, env))) {
      return json({ error: "密钥错误，请重新输入" }, 401, "no-store");
    }
    const token = await createDeveloperSessionToken(env);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "set-cookie": developerSessionCookie(request, token),
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
