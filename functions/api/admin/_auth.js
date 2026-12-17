// 管理后台鉴权工具（下划线开头，Cloudflare Pages 不会把它当路由）
// 管理员与开发者使用不同的密钥和会话 Cookie；未配置 Secret 时用内置默认值保证本地可用。
import { json } from "../_lib.js";
import { currentDeveloperSession } from "../developer/_auth.js";

const ADMIN_KEY = "fcfstudio3996";
const SESSION_SECRET_FALLBACK = "liyang-admin-session-secret-change-me";
const COOKIE_NAME = "liyang_admin";
const SESSION_TOKEN_TTL = 12 * 60 * 60;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function base64urlEncode(input) {
  let binary = "";
  if (typeof input === "string") {
    binary = input;
  } else {
    const bytes = new Uint8Array(input);
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64urlDecode(value) {
  const normalized = String(value).replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function safeEqual(a, b) {
  const left = encoder.encode(String(a));
  const right = encoder.encode(String(b));
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

async function hmac(message, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return base64urlEncode(signature);
}

function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return "";
}

function sessionCookieHeader(request, token) {
  const secure = new URL(request.url).protocol === "https:" ? "Secure; " : "";
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; ${secure}SameSite=Lax`;
}

function clearCookieHeader(request) {
  const secure = new URL(request.url).protocol === "https:" ? "Secure; " : "";
  return `${COOKIE_NAME}=; Path=/; HttpOnly; ${secure}SameSite=Lax; Max-Age=0`;
}

export async function isValidKey(request, env) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return false;
  }
  if (!body || typeof body !== "object") return false;
  const key = String(body.key == null ? "" : body.key).trim();
  const expected = String(env.ADMIN_KEY || ADMIN_KEY);
  return safeEqual(key, expected);
}

export async function createSessionToken(env) {
  const secret = String(env.ADMIN_SESSION_SECRET || SESSION_SECRET_FALLBACK);
  const now = Math.floor(Date.now() / 1000);
  const payload = { v: 1, iat: now, exp: now + SESSION_TOKEN_TTL };
  const encoded = base64urlEncode(JSON.stringify(payload));
  const signature = await hmac(encoded, secret);
  return encoded + "." + signature;
}

export async function currentAdminSession(request, env) {
  const token = readCookie(request, COOKIE_NAME);
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;

  const secret = String(env.ADMIN_SESSION_SECRET || SESSION_SECRET_FALLBACK);
  const expected = await hmac(parts[0], secret);
  if (!safeEqual(parts[1], expected)) return null;

  try {
    const payload = JSON.parse(decoder.decode(base64urlDecode(parts[0])));
    if (payload.v !== 1 || typeof payload.exp !== "number") return null;
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

// 后台管理接口（题目/课程/公告）同时接受管理员与开发者会话。
export async function currentSession(request, env) {
  return (await currentAdminSession(request, env)) || (await currentDeveloperSession(request, env));
}

export function sessionCookie(request, token) {
  return sessionCookieHeader(request, token);
}

export function clearCookie(request) {
  return clearCookieHeader(request);
}

export function unauthorized() {
  return json({ error: "请先验证管理密钥" }, 401, "no-store");
}
