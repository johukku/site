// ============================================================
//  Pages Functions 共通ユーティリティ
// ============================================================

export const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...extra },
  });
}

/** 日本時間の 'YYYY-MM-DD' を返す（Workers は UTC で動くため補正する）。 */
export function jstDay(offsetDays = 0) {
  const t = Date.now() + 9 * 3600 * 1000 + offsetDays * 86400 * 1000;
  return new Date(t).toISOString().slice(0, 10);
}

// jk_owner は認証ではない。「数えない」ための印でしかない。これを見て何かを許可しないこと。
// （誰かが手で付けても、その人が数えられなくなるだけ）
export const OWNER_COOKIE = "jk_owner";

// 「今日はもう数えた」の印。値は日本時間の日付。ホスト限定（Domain なし）・Path=/ で付ける
export const SEEN_COOKIE = "jk_seen";

/** Cookie を 1 つ読む。壊れた値でも例外を出さない。無ければ null。 */
export function getCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i < 0 || part.slice(0, i).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      return "";
    }
  }
  return null;
}

/** 運営者の印。付けるときも消すときも同じ Path / Domain にする（違うと消えない）。 */
export function ownerCookie(request, on) {
  const host = new URL(request.url).hostname;
  // johukku.com と www.johukku.com の両方に効かせる。localhost では Domain を付けない（付けると拒否される）
  const domain = host === "johukku.com" || host.endsWith(".johukku.com") ? "; Domain=johukku.com" : "";
  return `${OWNER_COOKIE}=${on ? "1" : ""}; Path=/${domain}; Max-Age=${on ? 31536000 : 0}; ` +
    "HttpOnly; Secure; SameSite=Lax";
}

/**
 * IP をそろえる。IPv4 はそのまま、IPv6 は前半の /64 だけを使う。
 * IPv6 は同じ家の端末でも後半が端末ごと・時間ごとに変わるので、全体で比べると別人になってしまう。
 */
export function ipKey(ip) {
  if (!ip) return "";
  ip = ip.trim().toLowerCase();
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return mapped[1];
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::");
  const h = head ? head.split(":") : [];
  let groups = h;
  if (tail !== undefined) {
    const t = tail ? tail.split(":") : [];
    const tLen = t.length + (t.length && t[t.length - 1].includes(".") ? 1 : 0);
    groups = [...h, ...Array(Math.max(0, 8 - h.length - tLen)).fill("0"), ...t];
  }
  return groups.slice(0, 4).map((g) => (parseInt(g, 16) || 0).toString(16)).join(":") + "::/64";
}

async function sha16(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)]
    .slice(0, 16)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * 掲示板の連投判定用。IP を salt 付きでハッシュ化する。生の IP は保存しない。
 */
export async function hashIp(request, salt) {
  // 秘密の文字列なしでハッシュを作らない（公開されている値を混ぜても意味がない）
  if (!salt) throw new Error("IP_SALT is not set");
  const ip = ipKey(request.headers.get("cf-connecting-ip") || "") || "unknown";
  return sha16(`${salt}:${ip}`);
}

/**
 * カウンター用の IP ハッシュ。日付を混ぜるので、日をまたいで結び付けられない。
 * counter.js と admin.js は必ずこれを使う（式が違うと「同じ回線」にならない）。
 * 秘密の文字列（IP_SALT）か IP が無いときは null。その場合は数えない。
 */
export async function visitHash(request, env, day) {
  const key = ipKey(request.headers.get("cf-connecting-ip") || "");
  if (!key || !env.IP_SALT) return null;
  return sha16(`${env.IP_SALT}:${day}:${key}`);
}

/** タイミング攻撃に強い文字列比較。 */
export function safeEqual(a, b) {
  const x = new TextEncoder().encode(String(a || ""));
  const y = new TextEncoder().encode(String(b || ""));
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/**
 * 入力の掃除。制御文字を取り除き、長さを制限する。
 * 本文のような複数行の入力は { allowNewline: true } で改行を残す。
 * 名前欄のような 1 行の入力は、改行や連続した空白を 1 つの空白にまとめる。
 */
export function clean(value, maxLength, { allowNewline = false } = {}) {
  let s = String(value == null ? "" : value)
    .replace(/\r\n?/g, "\n")
    .replace(/[\x00-\x08\x0B-\x1F\x7F]/g, "");
  if (!allowNewline) s = s.replace(/\s+/g, " ");
  return s.trim().slice(0, maxLength);
}

/**
 * 返信とリアクションの表（replies・reactions・reaction_marks）が、データベースにあるか。
 * コードが先に出て表がまだ無い間も、掲示板と管理画面を今までどおり動かすために見る。
 * あると分かったら覚えておき、次からは調べない。
 */
let threadsReady = false;
export async function hasThreads(env) {
  if (threadsReady) return true;
  const row = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('replies', 'reactions', 'reaction_marks')"
  ).first();
  threadsReady = row?.n === 3;
  return threadsReady;
}
