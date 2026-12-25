import {env} from 'cloudflare:workers';

export const dynamic = 'force-dynamic';

const DAY = 86_400_000;
const MAX_BYTES = 32 * 1024 * 1024;
const SOURCE_LIMIT = 10;
const SITE_LIMIT = 100;
const opaque = /^[0-9a-f]{64}$/;
const contentType = 'application/octet-stream';
const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "sandbox; default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive'
};
const json = (body:unknown, status=200) => Response.json(body, {status, headers});
const fail = (error:string, status=400) => json({error}, status);
const missing = () => fail('礼物不存在、已撤回或已超过 7 天。', 404);
const objectKey = (id:string) => 'shared-gifts/' + id + '.bin';
const hex = (b:Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
async function hash(value:string) {
  const input = new TextEncoder().encode(value);
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', input)));
}

// Expiry is enforced independently on every download. Keep the index until
// object removal succeeds so cleanup can retry after a transient R2 failure.
async function sweep(db:D1Database, bucket:R2Bucket, now:number) {
  const expired = await db.prepare('SELECT id FROM gifts WHERE expires<=? ORDER BY expires LIMIT 32')
    .bind(now).all<{id:string}>();
  if (expired.results.length) {
    const ids = expired.results.map(row => row.id);
    await bucket.delete(ids.map(objectKey));
    await db.prepare('DELETE FROM gifts WHERE expires<=? AND id IN (' + ids.map(() => '?').join(',') + ')')
      .bind(now, ...ids).run();
  }
  await db.prepare('DELETE FROM gift_salt WHERE day<?').bind(Math.floor(now / DAY)).run();
}

async function upload(request:Request, db:D1Database, bucket:R2Bucket, now:number) {
  const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (type !== contentType || (request.headers.get('content-encoding') || 'identity') !== 'identity')
    return fail('请通过工作台生成加密礼物。', 415);
  // Some edge proxies forward valid browser uploads as chunked requests.
  // A size hint never bypasses the actual stream-length check below.
  const bytes = Number(request.headers.get('content-length') ?? request.headers.get('x-journal-size'));
  if (!request.body || !Number.isSafeInteger(bytes) || bytes < 1)
    return fail('无法确认文件大小，请重新生成礼物。', 411);
  if (bytes > MAX_BYTES) return fail('分享文件最多 32 MB。请减少照片或配乐，或直接发送下载的文件。',413);

  await sweep(db,bucket,now).catch(() => undefined);
  const day = Math.floor(now / DAY);
  // Only trust the edge-supplied IP. Visitors behind an edge without a client
  // address share a single quota. No raw IP goes to D1 or object metadata.
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const [, salts] = await db.batch<{salt:string}>([
    db.prepare('INSERT OR IGNORE INTO gift_salt(day,salt) VALUES(?,?)').bind(day,random()),
    db.prepare('SELECT salt FROM gift_salt WHERE day=?').bind(day)
  ]);
  const sender = await hash(salts.results[0].salt + '/' + ip);
  const id = random(), removeKey = random(), expires = now + 7 * DAY;
  // A single conditional insert reserves both quotas atomically, including
  // concurrent uploads. Revoked records keep counting until the end of the day.
  const reservation = await db.prepare(
    "INSERT INTO gifts(id,day,sender,remove_hash,size,expires,state) SELECT ?,?,?,?,?,?,'pending' " +
    'WHERE (SELECT COUNT(*) FROM gifts WHERE day=? AND sender=?) < ? ' +
    'AND (SELECT COUNT(*) FROM gifts WHERE day=?) < ?')
    .bind(id,day,sender,await hash(removeKey),bytes,expires,day,sender,SOURCE_LIMIT,day,SITE_LIMIT).run();
  if (!reservation.meta.changes)
    return fail('今天的分享链接额度已用完。请改用下载文件或明天再试。',429);

  const key = objectKey(id);
  try {
    // Stream the browser's Uint8Array directly into R2, including when the
    // proxy did not retain the original body's known-length metadata.
    // The decryption key is never part of this API or the stored object.
    const stream = new FixedLengthStream(bytes);
    const [file] = await Promise.all([
      bucket.put(key, stream.readable, {httpMetadata:{contentType}}),
      request.body.pipeTo(stream.writable)
    ]);
    if (!file || file.size !== bytes) throw new Error('Size mismatch');
    const live = await db.prepare("UPDATE gifts SET state='live' WHERE id=? AND state='pending'").bind(id).run();
    if (!live.meta.changes) throw new Error('Upload expired');
    return json({id, expires, removeKey},201);
  } catch {
    await bucket.delete(key);
    await db.prepare("DELETE FROM gifts WHERE id=? AND state='pending'").bind(id).run();
    return fail('分享暂未完成。请重试或直接下载文件。',503);
  }
}

async function handle(request:Request) {
  const url = new URL(request.url), method = request.method;
  if (method !== 'GET' && (
    request.headers.get('origin') !== url.origin ||
    request.headers.get('x-journal') !== '1' ||
    (request.headers.has('sec-fetch-site') && request.headers.get('sec-fetch-site') !== 'same-origin')
  )) return fail('请从拾光画匣工作台操作。',403);
  const db = env.DB, bucket = env.BUCKET;
  if (!db || !bucket) return fail('分享服务暂时不可用，请直接发送礼物文件。',503);
  const now = Date.now();
  if (method === 'POST') return upload(request,db,bucket,now);
  const id = url.searchParams.get('id');
  if (!id || !opaque.test(id)) return missing();
  if (method === 'DELETE') {
    const key = request.headers.get('x-remove-key');
    if (!key || !opaque.test(key)) return fail('撤回凭据无效。',403);
    // Tombstone first. Even if deleting the bytes fails, downloads stop now.
    const changed = await db.prepare(
      "UPDATE gifts SET state='revoked' WHERE id=? AND remove_hash=? AND expires>? AND state IN ('live','revoked')")
      .bind(id,await hash(key),now).run();
    if (!changed.meta.changes) return fail('撤回凭据无效或礼物已过期。',403);
    await bucket.delete(objectKey(id));
    await sweep(db,bucket,now).catch(() => undefined);
    return json({ok:true});
  }
  const row = await db.prepare('SELECT state, expires, size FROM gifts WHERE id=?').bind(id)
    .first<{state:string; expires:number; size:number}>();
  if (row && row.expires <= now) await sweep(db,bucket,now).catch(() => undefined);
  if (!row || row.expires <= now || row.state !== 'live') return missing();
  const file = await bucket.get(objectKey(id));
  if (!file || file.size !== row.size) return missing();
  return new Response(file.body, {headers:{
    ...headers,
    'Content-Type':contentType,
    'Content-Length':String(file.size),
    'Content-Disposition':'attachment; filename="gift.bin"'
  }});
}

async function run(request:Request) {
  try { return await handle(request) }
  catch { return fail('暂时无法访问分享服务，请稍后重试。',503) }
}
export {run as GET, run as POST, run as DELETE};
