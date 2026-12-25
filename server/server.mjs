import {createServer} from 'node:http';
import {isIP} from 'node:net';
import {createReadStream, readFileSync} from 'node:fs';
import {pipeline} from 'node:stream/promises';
import {Readable} from 'node:stream';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import routes from 'journal:endpoints';

const app=fileURLToPath(new URL('.',import.meta.url));
const manifest=JSON.parse(readFileSync(join(app,'static.json'),'utf8'));
const port=Number(process.env.PORT||18732);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid port');
const local='http://127.0.0.1:'+port;
const origin=process.env.PUBLIC_ORIGIN||local;
if(origin!==local && (new URL(origin).protocol!=='https:'||new URL(origin).origin!==origin)){
 throw Error('PUBLIC_ORIGIN must be an HTTPS origin without a trailing slash or the local loopback URL.');
}
const publicHost=new URL(origin).host;
const types={js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',txt:'text/plain; charset=utf-8',json:'application/json',woff2:'font/woff2',wasm:'application/wasm',svg:'image/svg+xml',webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',ico:'image/x-icon'};
function fail(res,status,message){
 if(res.headersSent){res.destroy();return}
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
 res.end(JSON.stringify({error:message}))
}
async function handle(req,res){
 const method=req.method;
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Cross-Origin-Resource-Policy','same-origin');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
 if(req.headers.host!==publicHost)return fail(res,421,'站点地址不正确。');
 if(!req.url.startsWith('/')||req.url.startsWith('//')||req.url.includes('\\'))return fail(res,400,'地址无效。');
 const url=new URL(req.url,origin);
 if(url.origin!==origin)return fail(res,400,'地址无效。');
 const route=url.pathname;
 if(route.startsWith('/api/')){
  res.setHeader('Cache-Control','private, no-store');
  const handlers=routes[route];
  if(!handlers)return fail(res,404,'接口不存在。');
  if(!['GET','POST','PUT','DELETE'].includes(method)||typeof handlers[method]!=='function')return fail(res,405,'操作不可用。');
  const source=req.headers.origin,site=req.headers['sec-fetch-site'];
  if((source!==undefined&&source!==origin)||(site&&site!=='same-origin'&&site!=='none')||
     (method!=='GET'&&(source!==origin||req.headers['x-journal']!=='1')))return fail(res,403,'请从本站进入。');
  const headers=new Headers();
  for(const name of ['authorization','content-type','content-length','content-encoding','origin','sec-fetch-site','x-journal','x-journal-size','x-revision','x-remove-key']){
   if(req.headers[name]!==undefined)headers.set(name,req.headers[name])
  }
  // Only enable TRUST_LOCAL_PROXY when the proxy overwrites X-Real-IP on every request. Do not trust client CF/forwarding headers.
  const ip=process.env.TRUST_LOCAL_PROXY==='1'?req.headers['x-real-ip']:req.socket.remoteAddress;
  headers.set('cf-connecting-ip',ip&&isIP(ip)?ip:'unknown');
  const options={headers,method};
  if(method==='POST'||method==='PUT'){
   const limit=(route==='/api/album'?100:route==='/api/gift'?32:16)*1024*1024;
   if(Number(req.headers['content-length'])>limit)return fail(res,413,route==='/api/album'?'每份云备份最多 100 MB。':'上传过大。');
   let size=0;
   options.body=Readable.toWeb(req).pipeThrough(new TransformStream({transform(chunk,c){
    if((size+=chunk.byteLength)>limit)throw Error('Size limit');c.enqueue(chunk)
   }}));
   options.duplex='half'
  }
  const result=await handlers[method](new Request(url,options));
  res.writeHead(result.status,Object.fromEntries(result.headers));
  if(result.body)await pipeline(Readable.fromWeb(result.body),res);
  else res.end();
  return
 }
 if(method!=='GET'&&method!=='HEAD')return fail(res,405,'操作不可用。');
 const name=route==='/'||route==='/studio'?'studio.html':route==='/receive'?'receive.html':decodeURIComponent(route.slice(1));
 if(!Object.hasOwn(manifest,name))return fail(res,404,'页面不存在。');
 const entry=manifest[name];
 const gzip=entry.gzip&&(req.headers['accept-encoding']||'').split(',').some(v=>
  /^\s*gzip\s*(?:;\s*q\s*=\s*(?:1(?:\.0+)?|0?\.\d*[1-9]\d*))?\s*$/i.test(v));
 if(entry.gzip)res.setHeader('Vary','Accept-Encoding');
 if(gzip)res.setHeader('Content-Encoding','gzip');
 const {size,etag}=gzip?entry.gzip:entry;
 const versioned=url.searchParams.get('v')===entry.etag.slice(1,17)&&/\.(?:js|css)$/.test(name);
 res.setHeader('ETag',etag);
 res.setHeader('Cache-Control',versioned?'public,max-age=31536000,immutable':'no-cache');
 if(req.headers['if-none-match']===etag){res.writeHead(304);res.end();return}
 res.setHeader('Content-Type',types[name.split('.').at(-1)]||'application/octet-stream');
 res.setHeader('Content-Length',String(size));
 if(method==='HEAD'){res.end();return}
 await pipeline(createReadStream(join(app,gzip?'gzip':'public',name)),res)
}
const server=createServer({requestTimeout:120000,headersTimeout:15000,maxHeaderSize:24576},(req,res)=>{
 handle(req,res).catch(err=>{
  if(!res.destroyed)fail(res,err instanceof URIError?400:500,'请求未完成。');
 }).finally(()=>{if(!req.complete&&!req.destroyed)req.resume()})
});
server.listen(port,'127.0.0.1',()=>console.log('拾光画匣 ready · '+origin));
for(const name of ['SIGTERM','SIGINT'])process.once(name,()=>server.close());
