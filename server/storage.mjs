// Compatibility for the D1 and R2 operations used by this site's routes only.
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync, readdirSync, readFileSync, realpathSync} from 'node:fs';
import {open, rename, rm} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {Readable} from 'node:stream';
import {createHash, randomUUID} from 'node:crypto';
import {join, isAbsolute, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

process.umask(0o077);
const home=realpathSync(fileURLToPath(new URL('.',import.meta.url)));
const location=process.env.GIFT_DATA_DIR || resolve(home,'../.data');
if(!location || !isAbsolute(location))throw Error('Set GIFT_DATA_DIR to a dedicated absolute directory outside this release.');
mkdirSync(location,{recursive:true,mode:0o700});
const root=realpathSync(location);
if(root==='/'||root===home||root.startsWith(home+sep)||home.startsWith(root+sep))throw Error('Data and app directories must be separate.');
const db=new DatabaseSync(join(root,'journal.sqlite3'));
db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON;');
const digest=value=>createHash('sha256').update(value).digest('hex');
function tx(callback){
 db.exec('BEGIN IMMEDIATE');
 try{const value=callback();db.exec('COMMIT');return value}
 catch(error){db.exec('ROLLBACK');throw error}
}
tx(()=>{
 db.exec('CREATE TABLE IF NOT EXISTS deployment_migrations (name TEXT PRIMARY KEY, sha TEXT NOT NULL)');
 const files=readdirSync(join(home,'migrations')).filter(f=>/^\d+_[A-Za-z0-9_-]+\.sql$/.test(f)).sort();
 const applied=db.prepare('SELECT name,sha FROM deployment_migrations ORDER BY name').all();
 if(applied.some((r,k)=>r.name!==files[k]))throw Error('Incompatible migration sequence. Use the matching database backup.');
 for(const [i,name] of files.entries()){
  const sql=readFileSync(join(home,'migrations',name),'utf8'),sha=digest(sql);
  if(applied[i]){if(applied[i].sha!==sha)throw Error('Existing migration modified: '+name);continue}
  db.exec(sql.replaceAll('--> statement-breakpoint','\n'));
  db.prepare('INSERT INTO deployment_migrations VALUES (?,?)').run(name,sha)
 }
});
class Prepared{
 constructor(sql,params=[]){this.statement=db.prepare(sql);this.params=params}
 bind(...args){this.params=args;return this}
 first(name){const row=this.statement.get(...this.params);return name?row?.[name]??null:row??null}
 all(){return {success:true,results:this.statement.all(...this.params),meta:{}}}
 run(){return {success:true,results:[],meta:this.statement.run(...this.params)}}
}
const DB={
 prepare:sql=>new Prepared(sql),
 batch:statements=>tx(()=>statements.map(op=>op.statement.columns().length?op.all():op.run()))
};

// Keys stay opaque on disk, even if a future API supplies a slash or an owner ID.
const objects=resolve(root,'objects');
mkdirSync(objects,{recursive:true,mode:0o700});
const objectPath=key=>{
 if(typeof key!=='string'||!key)throw Error('Invalid object key');
 return join(objects,digest(key))
};
const BUCKET={
 async put(key,value){
  const dest=objectPath(key),tmp=join(objects,'.tmp-'+randomUUID());
  try{
   const file=await open(tmp,'wx',0o600);
   let size;
   try{
    if(value instanceof ReadableStream)await file.writeFile(Readable.fromWeb(value));
    else await file.writeFile(value instanceof ArrayBuffer?new Uint8Array(value):value);
    await file.sync();
    size=(await file.stat()).size
   }finally{await file.close()}
   await rename(tmp,dest);
   return {key,size}
  }catch(error){await rm(tmp,{force:true});throw error}
 },
 async get(key){
  let file;
  try{file=await open(objectPath(key),'r')}
  catch(error){if(error.code==='ENOENT')return null;throw error}
  const {size}=await file.stat();
  const response=new Response(Readable.toWeb(file.createReadStream()));
  return {key,size,body:response.body,text:()=>response.text(),json:()=>response.json(),arrayBuffer:()=>response.arrayBuffer()}
 },
 async delete(keys){
  await Promise.all((Array.isArray(keys)?keys:[keys]).map(k=>rm(objectPath(k),{force:true})))
 }
};

export class FixedLengthStream extends TransformStream{
 constructor(bytes){
  let left=bytes;
  super({
   transform(chunk,controller){left-=chunk.byteLength;if(left<0)throw Error('Upload too large');controller.enqueue(chunk)},
   flush(){if(left!==0)throw Error('Incomplete upload')}
  })
 }
}
export const env={DB,BUCKET};
for(const key of ['AUTH0_DOMAIN','AUTH0_CLIENT_ID','AUTH0_AUDIENCE','AUTH0_CONNECTION'])if(process.env[key])env[key]=process.env[key];
