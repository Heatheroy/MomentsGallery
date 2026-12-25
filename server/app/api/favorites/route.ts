import {env} from 'cloudflare:workers';
import {getJournalUser, JournalAuthError} from '../../../lib/identity';

export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'};
const json=(data:unknown,status=200)=>Response.json(data,{status,headers});
const fail=(error:string,status=400)=>json({error},status);
const maxBytes=4*1024*1024, maxPhotos=60;

// Cut-outs are static PNGs made by the canvas editor (at most 1360 px).
// Bound both the compressed upload and the eventual decoded image size.
function isCutout(bytes:ArrayBuffer){
  if(bytes.byteLength<57)return false;
  const v=new DataView(bytes);
  if(v.getUint32(0)!==0x89504e47||v.getUint32(4)!==0x0d0a1a0a||
     v.getUint32(8)!==13||v.getUint32(12)!==0x49484452)return false;
  const w=v.getUint32(16),h=v.getUint32(20);
  if(!w||!h||w>2048||h>2048||v.getUint8(26)||v.getUint8(27)||v.getUint8(28)>1)return false;
  let hasPixels=false;
  for(let offset=33;offset+12<=bytes.byteLength;){
    const length=v.getUint32(offset),type=v.getUint32(offset+4);
    offset+=12+length;
    if(offset>bytes.byteLength||type===0x49484452||type===0x6163544c)return false;
    if(type===0x49444154&&length>0)hasPixels=true;
    if(type===0x49454e44)return hasPixels&&!length&&offset===bytes.byteLength;
  }
  return false;
}

async function handle(request:Request){
  const url=new URL(request.url),method=request.method,id=url.searchParams.get('id');
  const user=await getJournalUser(request);
  if(!user)return fail('请先登录后再同步收藏。',401);
  if(method!=='GET'&&(request.headers.get('origin')!==url.origin||request.headers.get('x-journal')!=='1'))
    return fail('请从画匣页面操作。',403);
  const owner=user.userId,db=env.DB,files=env.BUCKET;
  if(!db||!files)return fail('收藏服务暂时不可用。',503);
  if(method==='GET'&&id===null){
    const rows=await db.prepare('SELECT id FROM favorites WHERE owner=? ORDER BY created DESC,id').bind(owner).all();
    return json({items:rows.results});
  }
  const photo=id?.startsWith('photo-');
  if(!id||!(photo?/^photo-[a-f0-9]{64}$/:/^[a-zA-Z0-9][a-zA-Z0-9_:-]{0,159}$/).test(id))
    return fail('收藏编号无效。');
  const current=()=>db.prepare('SELECT object_key FROM favorites WHERE owner=? AND id=?')
    .bind(owner,id).first<{object_key:string|null}>();
  if(method==='GET'){
    const item=photo&&await current();
    if(!item||!item.object_key)return fail('找不到这张贴纸。',404);
    const image=await files.get(item.object_key);
    if(!image)return fail('无法读取贴纸。',404);
    return new Response(image.body,{headers:{...headers,'Content-Type':'image/png'}});
  }
  if(method==='DELETE'){
    const old=await db.prepare('DELETE FROM favorites WHERE owner=? AND id=? RETURNING object_key')
      .bind(owner,id).first<{object_key:string|null}>();
    if(!old)return fail('找不到这项收藏。',404);
    if(old.object_key)await files.delete(old.object_key);
    return json({ok:true});
  }
  if(!photo){
    if(request.body!==null&&(await request.body.getReader().read()).done!==true)return fail('素材收藏只需编号。');
    await db.prepare('INSERT OR IGNORE INTO favorites(owner,id,created) VALUES(?,?,?)').bind(owner,id,Date.now()).run();
    return json({ok:true});
  }
  if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='image/png')
    return fail('请选择 PNG 贴纸。',415);
  const length=Number(request.headers.get('content-length'));
  if(!Number.isSafeInteger(length)||length<=0||length>maxBytes||request.headers.has('content-encoding'))
    return fail('照片贴纸上限为 4 MB。',413);
  const bytes=await request.arrayBuffer();
  if(bytes.byteLength!==length||!isCutout(bytes))return fail('请使用不超过 2048 × 2048 像素的静态 PNG 贴纸。');
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if(id!=='photo-'+Array.from(digest,n=>n.toString(16).padStart(2,'0')).join(''))return fail('贴纸校验失败，请重试。');
  if(await current())return json({ok:true});

  // Each concurrent request has its own object. Only the winner keeps it.
  // Check the per-owner quota in the very same statement as the insert.
  const key='favorite-photos/'+crypto.randomUUID()+'.png';
  await files.put(key,bytes,{httpMetadata:{contentType:'image/png'}});
  let inserted=false;
  try{
    const done=await db.prepare('INSERT OR IGNORE INTO favorites(owner,id,object_key,created) SELECT ?,?,?,? WHERE (SELECT COUNT(object_key) FROM favorites WHERE owner=?) < ?')
      .bind(owner,id,key,Date.now(),owner,maxPhotos).run();
    inserted=done.meta.changes>0;
  }finally{
    if(!inserted)await files.delete(key);
  }
  if(!inserted&&!await current())return fail('最多收藏 60 张照片贴纸，请先移除不需要的贴纸。',409);
  return json({ok:true});
}

async function run(request:Request){
  try{return await handle(request)}catch(error){
    if(error instanceof JournalAuthError)return fail(error.message,error.status);
    return fail('收藏同步暂时不可用，请稍后重试。',503);
  }
}
export {run as GET,run as PUT,run as DELETE};
