// GET /api/developer/session —— 查询当前是否已通过开发者密钥验证
import { json, serverError } from "../_lib.js";
import { currentDeveloperSession } from "./_auth.js";

export async function onRequestGet({ request, env }) {
  try {
    const session = await currentDeveloperSession(request, env);
    return json(
      session ? { authenticated: true } : { authenticated: false },
      200,
      "no-store"
    );
  } catch (err) {
    return serverError(err);
  }
}
