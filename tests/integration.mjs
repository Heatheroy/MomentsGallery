// Local-only black-box regression against the built app. No remote connections.
import {strict as assert} from 'node:assert';
import {createHash, randomUUID, randomBytes} from 'node:crypto';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
const here=fileURLToPath(new URL('.',import.meta.url));
const issuer='https://journal-test.invalid/',audience='urn:local:journal',client='testbrowser';
if(process.argv[2]==='--fixture'){
 // Only this throwaway test runner has a fixture issuer. Neither test code
 // nor generated keys enter the release or the installed service.
 const keys=JSON.parse(process.env.TEST_KEYS);
 globalThis.fetch=async(input,init)=>{
  const url=String(input);
  if(url===issuer+'.well-known/jwks.json')return Response.json({keys});
  if(url===issuer+'userinfo'){
   const claim=JSON.parse(Buffer.from(init.headers.Authorization.split('.')[1],'base64url').toString());
   return Response.json({sub:claim.sub,email:'test@example.invalid',email_verified:claim.sub!=='auth0|unverified'})
  }
  throw Error('Unexpected outbound request during test')
 };
 await import(pathToFileURL(join(process.cwd(),'server.mjs')));
}else await test();

async function test(){
 const work=mkdtempSync(join(here,'.test-'));
 let child;
 async function stop(){
  if(child&&child.exitCode===null){const exit=once(child,'exit');child.kill('SIGTERM');await exit}
  child=undefined
 }
 try{
  const out=join(here,'..','dist'),info=JSON.parse(readFileSync(join(out,'release.json')));
  const {SignJWT,generateKeyPair,exportJWK}=await import('jose');
  const {publicKey,privateKey}=await generateKeyPair('RS256');
  const jwk=await exportJWK(publicKey);
  const issue=id=>new SignJWT({scope:'openid email',azp:client}).setProtectedHeader({alg:'RS256',kid:'fixture'})
   .setIssuedAt().setExpirationTime('10m').setSubject('auth0|'+id).setIssuer(issuer).setAudience(audience).sign(privateKey);
  const [a,b,u]=await Promise.all(['a','b','unverified'].map(issue));
  const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');
  const port=socket.address().port;socket.close();await once(socket,'close');
  const origin='http://127.0.0.1:'+port;
  async function start(auth){
   const env={PORT:String(port),PUBLIC_ORIGIN:origin,GIFT_DATA_DIR:join(work,'isolated-data')};
   if(auth)Object.assign(env,{AUTH0_DOMAIN:'journal-test.invalid',AUTH0_CLIENT_ID:client,AUTH0_AUDIENCE:audience,TEST_KEYS:JSON.stringify([{...jwk,kid:'fixture'}])});
   child=spawn(process.execPath,auth?[fileURLToPath(import.meta.url),'--fixture']:['server.mjs'],{env,cwd:out,stdio:['ignore','pipe','inherit']});
   await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Server did not start')})])
  }
  async function request(status,path,{token,method='GET',headers,body}={}){
   const response=await fetch(origin+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(method==='GET'?{}:{Origin:origin,'X-Journal':'1'}),...headers},body,signal:AbortSignal.timeout(12000)});
   if(response.status!==status)throw Error(method+' '+path.split('?')[0]+': wanted '+status+' got '+response.status+' '+(await response.text()).slice(0,80));
   return response
  }
  await start(false);
  for(const path of ['/','/studio','/studio.html','/receive','/receive.html','/people/selfie_segmentation_solution_wasm_bin.wasm','/identity/auth0-spa-2.32.0.js']){
   const r=await request(200,path);
   if(path.endsWith('.wasm'))assert.equal(r.headers.get('Content-Type'),'application/wasm');
   assert((await r.arrayBuffer()).byteLength>0)
  }
  const asset=await request(200,'/album.js');await asset.arrayBuffer();
  await request(304,'/album.js',{headers:{'If-None-Match':asset.headers.get('ETag')}});
  for(const path of ['/server.mjs','/migrations/0000_lucky_angel.sql','/journal.sqlite3','/.env','/static.json','/objects'])await request(404,path);
  console.log('OK static routes, WASM, model facade, cache validation, private directory isolation');
  assert.equal((await (await request(200,'/api/identity')).json()).auth0,null);
  assert.equal((await (await request(200,'/api/album')).json()).guest,true);
  await request(401,'/api/album',{token:a});
  await request(410,'/api/gift-mail',{method:'POST'});
  const body=randomBytes(282144),gift={method:'POST',headers:{'Content-Type':'application/octet-stream'},body};
  await request(403,'/api/gift',{...gift,headers:{...gift.headers,Origin:'https://example.invalid'}});
  await request(415,'/api/gift',{method:'POST',body:'not a gift'});
  const record=await (await request(201,'/api/gift',gift)).json();
  const link='/api/gift?id='+record.id;
  assert.equal((await request(200,link)).headers.get('access-control-allow-origin'),null);
  assert.deepEqual(Buffer.from(await (await request(200,link)).arrayBuffer()),body);
  await request(403,link,{method:'DELETE',headers:{'X-Remove-Key':record.id}});
  console.log('OK guest mode, CORS checks, retired mail, streaming gift upload and byte-for-byte retrieval');
  await stop();await start(true);
  await request(403,'/api/album',{token:u});
  await request(401,'/api/album',{token:'invalid'});
  const path='/api/album?id='+randomUUID(),payload={pages:[{title:'香港测试',items:[]}]};
  const update={token:a,method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)};
  const saved=await (await request(200,path,update)).json();
  await request(409,path,update);await request(404,path,{token:b});
  assert.equal((await (await request(200,'/api/album',{token:b})).json()).items.length,0);
  assert.equal((await (await request(200,'/api/album',{token:a})).json()).items.length,1);
  console.log('OK signed local fixture, unverified/invalid rejection, owner isolation and revision collision');
  const photo=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
  const fav='/api/favorites',item=fav+'?id=stickers:corner-florist',image=fav+'?id=photo-'+createHash('sha256').update(photo).digest('hex');
  if(info.routes.includes('favorites')){
   await request(401,fav);
   await request(200,item,{token:a,method:'PUT'});
   await request(200,item,{token:a,method:'PUT'});
   await request(200,image,{token:a,method:'PUT',headers:{'Content-Type':'image/png'},body:photo});
   const bad=fav+'?id=photo-'+('0'.repeat(64));
   await request(400,bad,{token:a,method:'PUT',headers:{'Content-Type':'image/png'},body:photo});
   await request(404,image,{token:b});await request(404,image,{token:b,method:'DELETE'});
   assert.deepEqual((await (await request(200,fav,{token:b})).json()).items,[]);
   console.log('OK favorites: empty PUT, idempotent add, private image, content checks, second user isolation');
  }
  await stop();await start(true);
  assert.deepEqual(await (await request(200,path,{token:a})).json(),payload);
  await request(200,path,{token:a,method:'DELETE',headers:{'X-Revision':String(saved.updated)}});
  await request(404,path,{token:a});await request(200,link,{method:'DELETE',headers:{'X-Remove-Key':record.removeKey}});
  await request(404,link);
  console.log('OK restart with SQLite migrations, object persistence, deletion and gift revocation');
  if(info.routes.includes('favorites')){
   const ids=(await (await request(200,fav,{token:a})).json()).items.map(x=>x.id).sort();
   assert.deepEqual(ids,[image.split('=')[1],item.split('=')[1]].sort());
   assert.deepEqual(Buffer.from(await (await request(200,image,{token:a})).arrayBuffer()),photo);
   await request(200,image,{token:a,method:'DELETE'});await request(404,image,{token:a});
   await request(200,item,{token:a,method:'DELETE'});
   assert.deepEqual((await (await request(200,fav,{token:a})).json()).items,[]);
   console.log('OK favorites persisted after restart, PNG read-back and deletion')
  }
  console.log('PASS',info.files,'public files,',info.routes.join(','),info.migrations.length,'migrations')
 }finally{await stop();rmSync(work,{recursive:true})}
}
