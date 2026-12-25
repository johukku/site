// ============================================================
//  掲示板のリアクション
//    POST /api/react  { id, kind, on }   → { n, on }
//
//  数は reactions に、書き込みと種類ごとの合計だけを残す。
//  同じ回線が何度も押せないようにする印（reaction_marks）は、日付入りのハッシュ。
//  アクセスカウンターの visits と同じ作りで、前日までの分は次に誰かが押したときに消す。
// ============================================================

import { json, jstDay, visitHash, hasThreads } from "../_shared.js";

export const KINDS = ["like", "wow", "lol", "scary"];
const DAILY_PER_IP = 100;      // 同じ回線からの 1 日あたりの上限

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "database is not configured" }, 503);
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "bad request" }, 400);
  }
  const id = Number(payload?.id);
  const kind = KINDS.indexOf(payload?.kind) >= 0 ? payload.kind : "";
  if (!Number.isInteger(id) || id < 1 || !kind) return json({ error: "bad request" }, 400);
  const on = payload.on !== false;

  try {
    if (!(await hasThreads(env))) return json({ error: "リアクションは準備中です。" }, 503);
    const today = jstDay(0);
    const ip = await visitHash(request, env, today);
    if (!ip) return json({ error: "いまは押せません。" }, 503);

    // 「印を付ける（消す）」と「数を変える」は続けて置く。changes() は直前の文で変わった行数なので、
    // 間に別の文を挟むと、数がずれる（counter.js と同じ決まり）
    const change = on
      ? [
          env.DB.prepare(
            "INSERT INTO reaction_marks (day, ip_hash, comment_id, kind) " +
            "SELECT ?1, ?2, id, ?4 FROM comments WHERE id = ?3 AND approved = 1 AND hidden = 0 " +
            "AND (SELECT COUNT(*) FROM reaction_marks WHERE day = ?1 AND ip_hash = ?2) < ?5 " +
            "ON CONFLICT DO NOTHING"
          ).bind(today, ip, id, kind, DAILY_PER_IP),
          env.DB.prepare(
            "INSERT INTO reactions (comment_id, kind, n) SELECT ?1, ?2, 1 WHERE changes() > 0 " +
            "ON CONFLICT (comment_id, kind) DO UPDATE SET n = n + 1"
          ).bind(id, kind),
        ]
      : [
          env.DB.prepare(
            "DELETE FROM reaction_marks WHERE day = ?1 AND ip_hash = ?2 AND comment_id = ?3 AND kind = ?4"
          ).bind(today, ip, id, kind),
          env.DB.prepare(
            "UPDATE reactions SET n = MAX(0, n - 1) WHERE comment_id = ?1 AND kind = ?2 AND changes() > 0"
          ).bind(id, kind),
        ];

    const res = await env.DB.batch([
      env.DB.prepare("DELETE FROM reaction_marks WHERE day < ?1").bind(today),
      ...change,
      env.DB.prepare("SELECT n FROM reactions WHERE comment_id = ?1 AND kind = ?2").bind(id, kind),
      env.DB.prepare(
        "SELECT COUNT(*) AS mine FROM reaction_marks WHERE day = ?1 AND ip_hash = ?2 AND comment_id = ?3 AND kind = ?4"
      ).bind(today, ip, id, kind),
    ]);
    return json({ n: res[3].results?.[0]?.n ?? 0, on: (res[4].results?.[0]?.mine ?? 0) > 0 });
  } catch (e) {
    return json({ error: String(e && e.message ? e.message : e) }, 500);
  }
}
