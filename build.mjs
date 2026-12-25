import {gzipSync} from 'node:zlib';
// Bundle only the Node application and explicitly selected browser assets.
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { readdirSync, readFileSync, mkdirSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import edition from './tools/edition.cjs';
import { build } from 'esbuild';

const src=fileURLToPath(new URL('.',import.meta.url));
const home=join(src,'server'), worker=join(home,'app/api'), output=join(src,'dist');
mkdirSync(output,{recursive:true});
const routes=readdirSync(worker).filter(f=>/^[a-z-]+$/.test(f)&&existsSync(join(worker,f,'route.ts'))).sort();
const known=['gift','gift-mail','identity','album','upgrade','favorites'];
if(routes.some(k=>!known.includes(k)))throw Error('Review newly added API routes before packaging');
for(const name of known)if(!routes.includes(name))throw Error('Missing route '+name);
const endpoints=routes.map((r,i)=>'import * as r'+i+' from "./'+r+'/route.ts";').join('\n')+'\nexport default {'+
 routes.map((r,i)=>JSON.stringify('/api/'+r)+':r'+i).join(',')+'};';
const shim=join(home,'storage.mjs');
await build({entryPoints:[join(home,'server.mjs')],bundle:true,platform:'node',format:'esm',target:'node24',charset:'utf8',
 outfile:join(output,'server.mjs'),inject:[shim],legalComments:'eof',plugins:[{
  name:'worker-bindings',setup(b){
   b.onResolve({filter:/^cloudflare:workers$/},()=>({path:shim}));
   b.onResolve({filter:/^journal:endpoints$/},()=>({path:'api',namespace:'journal'}));
   b.onLoad({filter:/.*/,namespace:'journal'},()=>({contents:endpoints,resolveDir:worker,loader:'js'}))
  }
 }]});
copyFileSync(join(src,'node_modules/jose/LICENSE.md'),join(output,'jose-LICENSE.md'));

const migrations=readdirSync(join(home,'migrations')).filter(n=>/^\d+_[A-Za-z0-9_-]+\.sql$/.test(n)).sort();
mkdirSync(join(output,'migrations'),{recursive:true});
for(const f of migrations)copyFileSync(join(home,'migrations',f),join(output,'migrations',f));
const manifest=Object.create(null),folder=join(src,'public');
const sha=v=>createHash('sha256').update(v).digest('hex');
function include(name,file){
  const bytes=readFileSync(file);
  const dest=join(output,'public',name);
  mkdirSync(join(dest,'..'),{recursive:true});
  writeFileSync(dest,bytes);
  manifest[name]={size:bytes.length,etag:'"'+sha(bytes)+'"'};
}
for(const f of readdirSync(folder,{withFileTypes:true})){
  if(f.name.startsWith('.'))continue;
  if(!f.isFile()||!/^(?:[-a-z0-9]+\.(?:js|css|html)|red-bird-(?:64|180)\.png)$/.test(f.name))throw Error('Review public asset: '+f.name);
  include(f.name,join(folder,f.name));
}

// Local packages are optional. Only include validated files listed in the two indexes.
const installed=join(src,'web'),extra=join(installed,'pack-index.js'),dest=join(output,'public');
if(existsSync(extra)){
 const packs=JSON.parse(readFileSync(extra,'utf8').trim().replace(/^window\.JournalPacks=/,'').replace(/;$/,''));
 for(const pack of packs){
  if(pack.packId==='moments-demo')throw Error('Reserved package name');
  for(const a of pack.assets)for(const [field,file] of [['src',a.file],['thumb',a.preview]]){
   if(!file)continue;
   const name='packs/'+pack.packId+'/'+file;
   if(!/^packs\/[a-z0-9-]+\/[a-z]+\/[a-z0-9-]+\.(webp|png)$/.test(name))throw Error('Invalid pack path');
   const bytes=Buffer.from(a[field].split(',')[1],'base64');
   const filePath=join(dest,name);
   mkdirSync(join(filePath,'..'),{recursive:true});writeFileSync(filePath,bytes);
   manifest[name]={size:bytes.length,etag:'"'+sha(bytes)+'"'};a[field]=name
  }
 }
 const script=join(dest,'pack-index.js');
 writeFileSync(script,readFileSync(script,'utf8')+'\nwindow.JournalPacks.push(...'+JSON.stringify(packs).replace(/</g,'\\u003c')+');\n');
 include('pack-index.js',script)
}
if(existsSync(join(installed,'edition-index.js'))){
 edition.copy(installed,dest);
 for(const name of ['edition-index.js',...Object.keys(edition.index(installed).files)])include(name,join(dest,name))
}
const vendor=join(src,'node_modules');
include('identity/auth0-spa-2.32.0.js',join(vendor,'@auth0/auth0-spa-js/dist/auth0-spa-js.production.esm.js'));
include('qrcode.js',join(vendor,'qrcode-generator/qrcode.js'));
include('identity/LICENSE.txt',join(vendor,'@auth0/auth0-spa-js/LICENSE'));
include('qrcode-license.txt',join(src,'notices/qrcode-generator.txt'));
include('people/LICENSE.txt',join(src,'notices/Apache-2.0.txt'));
const models=join(vendor,'@mediapipe/selfie_segmentation');
for(const f of readdirSync(models)){
  if(/^selfie_segmentation[_a-z]*\.(?:js|tflite|binarypb|data|wasm)$/.test(f))include('people/'+f,join(models,f));
}
for(const k of ['studio.html','receive.html','album.js','pack-index.js','accounts.js','people.js','people/selfie_segmentation.tflite','identity/auth0-spa-2.32.0.js']){
 if(!manifest[k]?.size)throw Error('Missing static asset: '+k)
}
if(routes.includes('favorites')&&!migrations.some(f=>f.startsWith('0003_')))throw Error('Missing favorites migration 0003');

// Negotiate compression only for public files. API responses never enter this cache.
for(const [name,entry] of Object.entries(manifest)){
 if(entry.size<1024||!/\.(?:m?js|css|html|svg|json|txt)$/i.test(name))continue;
 const bytes=gzipSync(readFileSync(join(output,'public',name)),{level:7});
 if(bytes.length>=entry.size)continue;
 const file=join(output,'gzip',name);
 mkdirSync(join(file,'..'),{recursive:true});writeFileSync(file,bytes);
 entry.gzip={size:bytes.length,etag:'"'+sha(bytes)+'"'};
}
writeFileSync(join(output,'static.json'),JSON.stringify(manifest));
const details={routes,migrations,files:Object.keys(manifest).length,server:sha(readFileSync(join(output,'server.mjs'))),assets:sha(JSON.stringify(manifest))};
writeFileSync(join(output,'release.json'),JSON.stringify(details,null,2));
execFileSync(process.execPath,['--check',join(output,'server.mjs')]);

console.log('Built MomentsGallery · '+details.files+' static files, '+routes.length+' API routes');
