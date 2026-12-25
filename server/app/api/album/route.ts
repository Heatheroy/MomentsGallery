import {env} from 'cloudflare:workers';
import {getJournalUser, JournalAuthError} from '../../../lib/identity';
export const dynamic='force-dynamic';
const head={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:head});
const fail=(message:string,status=400)=>json({error:message},status);
const limit=100*1024*1024,cap=2;
const full='每个账号最多保存 2 份云备份。可以更新已有备份，或先在本机保存。';
async function handle(request:Request){
 const u=new URL(request.url),me=await getJournalUser(request),method=request.method,id=u.searchParams.get('id');
 if(!me)return method==='GET'&&!id?json({guest:true}):fail('请先登录。',401);
 const db=env.DB,files=env.BUCKET,owner=me.userId;
 if(!db||!files)return fail('云存档暂时不可用，仍可在本机保存。',503);
 if(method==='GET'&&!id){
  const items=await db.prepare('SELECT id,title,updated,size FROM albums WHERE owner=? ORDER BY updated DESC').bind(owner).all();
  return json({name:me.displayName,items:items.results,upgrade:false})
 }
 if(!id||!/^[a-z0-9-]{36}$/i.test(id))return fail('作品编号无效。');
 const row=await db.prepare('SELECT object_key,updated FROM albums WHERE owner=? AND id=?').bind(owner,id).first<{object_key:string;updated:number}>();
 if(method==='GET'){
  if(!row)return fail('找不到这份作品。',404);
  const obj=await files.get(row.object_key);
  if(!obj)return fail('档案读取失败。',404);
  return new Response(obj.body,{headers:{...head,'Content-Type':'application/json','X-Revision':String(row.updated)}})
 }
 if(request.headers.get('origin')!==u.origin||request.headers.get('x-journal')!=='1')return fail('请从作品页面操作。',403);
 const revision=Number(request.headers.get('x-revision')||0);
 if((row?.updated||0)!==revision)return fail('云端已有其他版本，请先打开云端记录或另存一本。',409);
 if(method==='DELETE'){
  if(!row)return fail('找不到这份作品。',404);
  const done=await db.prepare('DELETE FROM albums WHERE owner=? AND id=? AND updated=?').bind(owner,id,revision).run();
  if(!done.meta.changes)return fail('档案已更新，请重新打开。',409);
  await files.delete(row.object_key);return json({ok:true})
 }
 const bytes=Number(request.headers.get('content-length'));
 if(!Number.isSafeInteger(bytes)||bytes<=0||bytes>limit)return fail('每份云备份最多 100 MB，可在本机完整保存。',413);
 if(request.headers.get('content-type')!=='application/json')return fail('档案格式异常。',415);
 // Only creations consume a slot. Keep old accounts readable and updatable even above the new cap.
 if(!row){
  const total=await db.prepare('SELECT COUNT(*) AS n FROM albums WHERE owner=?').bind(owner).first<number>('n');
  if((total||0)>=cap)return fail(full,409)
 }
 const raw=await request.arrayBuffer();
 if(raw.byteLength!==bytes)return fail('档案大小不符。');
 let album;try{album=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))}catch{return fail('档案格式异常。')}
 if(!Array.isArray(album?.pages)||!album.pages.length||album.pages.length>150||!album.pages.every((p:any)=>p&&typeof p.title==='string'&&Array.isArray(p.items)&&p.items.every((i:any)=>i&&(!i.src||/^data:image\/(jpeg|webp|png);base64,/.test(i.src)))))return fail('请使用画匣内制作的作品。');
 const custom=album.packaging?.mode==='book'?album.packaging?.bookTitle:album.packaging?.letterTitle;
 const title=((typeof custom==='string'?custom.trim():'')||album.pages[0].title||'未命名作品').slice(0,48);
 const now=Math.max(Date.now(),(row?.updated||0)+1),key='journals/'+crypto.randomUUID()+'.json';
 await files.put(key,raw,{httpMetadata:{contentType:'application/json'}});
 let changed=0;
 try{
  const q=row?db.prepare('UPDATE albums SET title=?,object_key=?,size=?,updated=? WHERE owner=? AND id=? AND updated=?').bind(title,key,bytes,now,owner,id,revision)
  :db.prepare('INSERT OR IGNORE INTO albums(owner,id,title,object_key,size,updated) SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM albums WHERE owner=?) < ?').bind(owner,id,title,key,bytes,now,owner,cap);
  changed=(await q.run()).meta.changes
 }finally{if(!changed)await files.delete(key)}
 if(!changed)return fail('未覆盖已有数据，请重新检查云存档。',409);
 if(row)await files.delete(row.object_key);
 return json({updated:now})
}
async function run(r:Request){
 try{return await handle(r)}catch(error){
  if(error instanceof JournalAuthError)return fail(error.message,error.status);
  return fail('无法访问云端，请保留本机草稿并稍后重试。',503)
 }
}
export {run as GET,run as PUT,run as DELETE};
