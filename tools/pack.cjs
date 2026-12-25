// Explicit imports only. No traversal of the handoff directory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dirs={cover:'covers',envelope:'envelopes',paper:'papers',seal:'seals',packaging:'packaging',decoration:'decorations',sticker:'stickers'};
const root=path.resolve(__dirname,'../web'),store=path.join(root,'packs');
const slug=/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const read=(d,f)=>{const p=path.resolve(d,f);assert(p.startsWith(d+path.sep)&&fs.realpathSync(p)===p&&fs.statSync(p).isFile(),'Unsafe path '+f);return fs.readFileSync(p)};
function encode(b){return 'data:image/'+(b.toString('ascii',0,4)==='RIFF'?'webp':'png')+';base64,'+b.toString('base64')}
async function validate(input){
 const d=fs.realpathSync(input),m=JSON.parse(read(d,'pack.json')),files=new Map(),seen=new Set();
 const sharp=require("sharp");
 assert(m.schemaVersion===1&&slug.test(m.packId)&&path.basename(d)===m.packId&&/^\d+\.\d+\.\d+$/.test(m.version),'Check schema, packId or version');
 const valid=s=>typeof s==='string'&&s.trim().length;
 assert([m.author,m.name,m.license].every(valid)&&Array.isArray(m.assets)&&m.assets.length,'Missing metadata');
 assert(read(d,'LICENSE.md').length,'Missing licence');
 for(const a of m.assets){
  const key=a.id.split(':')[1];assert(slug.test(key)&&a.id===m.packId+':'+key&&!seen.has(key),'Invalid or duplicate id '+a.id);seen.add(key);
  assert(Object.hasOwn(dirs,a.type)&&[a.name,a.category,a.style,a.subject].every(valid)&&Array.isArray(a.tags)&&a.tags.every(valid)&&Array.isArray(a.themes)&&a.themes.length&&a.themes.every(t=>(['daily','christmas'].includes(t)||(t==='new-year'&&m.packId==='new-year'))),a.id);
  assert((a.sort==null||Number.isSafeInteger(a.sort)&&a.sort>=0)&&(a.featured==null||typeof a.featured==='boolean'),a.id);
  for(const [name,dir] of [[a.file,dirs[a.type]],[a.preview,'previews']]){
   if(!name&&dir==='previews')continue;
   assert(['.webp','.png'].some(ext=>name===dir+'/'+key+ext),'Bad filename '+name);
   const bytes=read(d,name),im=sharp(bytes,{limitInputPixels:20000000}),v=await im.metadata();
   assert(name.endsWith('.'+v.format)&&(!v.pages||v.pages===1),'Invalid format '+name);
   const stats=await im.stats();
   if(dir!=='previews'){
    assert(v.width===a.width&&v.height===a.height,'Wrong dimensions '+name);
    const ratio=({cover:[800,1050],envelope:[1200,700],paper:[1600,1050]})[a.type];
    if(ratio)assert(v.width*ratio[1]===v.height*ratio[0]&&stats.isOpaque,'Invalid background '+name);
    else assert(v.hasAlpha&&!stats.isOpaque&&stats.channels.at(-1).max>0&&stats.channels.at(-1).min===0,'Expected transparency '+name)
   }
   files.set(name,bytes)
  }
 }
 return {m,files,d}
}
(async()=>{
 const [mode,input]=process.argv.slice(2);assert(['check','install'].includes(mode)&&input,'Usage: node tools/pack.cjs check|install folder');
 const {m,files,d}=await validate(input);
 if(mode==='install'){
  fs.mkdirSync(store,{recursive:true});
  const dest=path.join(store,m.packId);assert(!fs.existsSync(dest),'Package exists');
  const packs=[];
  for(const n of fs.readdirSync(store).filter(n=>slug.test(n)).sort())packs.push(await validate(path.join(store,n)));
  const indexPath=path.join(root,'pack-index.js');
  const history=fs.existsSync(indexPath)?JSON.parse(fs.readFileSync(indexPath,'utf8').trim().replace(/^window\.JournalPacks=/,'').replace(/;$/,'')).map(p=>p.packId):[];
  packs.sort((a,b)=>history.indexOf(a.m.packId)-history.indexOf(b.m.packId));
  assert.deepEqual(packs.map(p=>p.m.packId),history,'Existing packages disagree with index');
  if(fs.existsSync(path.join(d,'TEST_ONLY')))assert.equal(process.env.MG_FIXTURE,'1','Test packages are isolated');
  packs.push({m,files});
  const list=packs.map(({m,files})=>({...m,assets:m.assets.map(a=>({...a,src:encode(files.get(a.file)),thumb:a.preview?encode(files.get(a.preview)):null}))}));
  fs.mkdirSync(dest);
  for(const file of ['pack.json','LICENSE.md',...files.keys()]){
   const p=path.join(dest,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,read(d,file),{flag:'wx'})
  }
  const index=path.join(root,'pack-index.js');
  fs.writeFileSync(index+'.tmp','window.JournalPacks='+JSON.stringify(list).replace(/</g,'\\u003c')+';\n',{flag:'wx'});fs.renameSync(index+'.tmp',index)
 }
 console.log(mode,m.packId,m.assets.length)
})().catch(e=>{console.error(e.message);process.exitCode=1})
