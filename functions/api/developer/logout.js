// POST /api/developer/logout —— 清除开发者会话 Cookie
import { json, serverError } from "../_lib.js";
import { clearDeveloperCookie } from "./_auth.js";

export async function onRequestPost({ request }) {
  try {
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "set-cookie": clearDeveloperCookie(request),
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
