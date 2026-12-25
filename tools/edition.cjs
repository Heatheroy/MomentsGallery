// Run after explicit approval and pack installation. No discovery in the artists' folders.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../web'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const slug=/^[a-z][a-z0-9-]*$/,filename='edition-index.js',prefix='window.EditionData=';
const encode=o=>prefix+JSON.stringify(o).replace(/</g,'\\u003c')+';\n';
const empty=()=>({schema:1,latest:null,albums:[],titles:[],fonts:{list:[],specimens:[],calligraphy:[]},files:{}});
function read(base,rel){
 const f=path.resolve(base,rel);
 assert(f.startsWith(base+path.sep)&&fs.realpathSync(f)===f&&fs.statSync(f).isFile(),'Unsafe input '+rel);
 return fs.readFileSync(f)
}
function index(dir=root){
 if(!fs.existsSync(path.join(dir,filename)))return empty();
 const str=read(dir,filename).toString().trim();
 assert(str.startsWith(prefix)&&str.endsWith(';'),'Invalid edition index');
 const obj=JSON.parse(str.slice(prefix.length,-1));assert.equal(obj.schema,1);return obj
}
function store(base,rel,b){
 assert(/^(?:edition|fonts)\/[a-z0-9/_.-]+\.(?:woff2|txt|json|png|webp)$/i.test(rel)&&!rel.includes('..'));
 const f=path.join(base,rel);fs.mkdirSync(path.dirname(f),{recursive:true});
 assert.equal(fs.realpathSync(path.dirname(f)),path.dirname(f));
 if(fs.existsSync(f))assert(read(base,rel).equals(b),'Refusing to replace '+rel);
 else fs.writeFileSync(f,b,{flag:'wx'})
}
function copy(src,dst,offline=false){
 const data=index(src);
 if(data.testOnly&&process.env.MG_FIXTURE!=='1')throw Error('Fixture export blocked');
 const blobs={};
 for(const [rel,digest] of Object.entries(data.files)){
  const bytes=read(src,rel);assert.equal(sha(bytes),digest,rel);
  if(offline){if(/\.(png|webp)$/.test(rel))blobs[rel]='data:image/'+path.extname(rel).slice(1)+';base64,'+bytes.toString('base64')}
  else store(dst,rel,bytes)
 }
 if(offline)return encode({...data,blobs});
 fs.writeFileSync(path.join(dst,filename),encode(data))
}
function checkBox(box,w,h){
 const [x,y,a,b]=Array.isArray(box)?box:[box.x,box.y,box.width,box.height];
 assert([x,y,a,b].every(Number.isFinite)&&x>=0&&y>=0&&a>0&&b>0&&x+a<=w+.001&&y+b<=h+.001,'Invalid box '+JSON.stringify(box))
}
async function compile(argv){
 const inspect=argv[0]==='--inspect';if(inspect)argv.shift();
 const sharp=require("sharp");
 const data=index(),pending=new Map();
 const add=(rel,b)=>{const digest=sha(b);assert(!data.files[rel]||data.files[rel]===digest,'Use immutable path '+rel);data.files[rel]=digest;pending.set(rel,b);return rel};
 assert(argv.length&&argv.length%2===0,'--season DIR --daily DIR --fonts DIR (each pair optional)');
 for(let i=0;i<argv.length;i+=2){
  const mode=argv[i],base=fs.realpathSync(argv[i+1]),load=r=>JSON.parse(read(base,r));
  if(fs.existsSync(path.join(base,'TEST_ONLY'))){assert.equal(process.env.MG_FIXTURE,'1');data.testOnly=true}
  if(mode==='--fonts'){
   const cats=load('lettering-additions.json'),meta=load('manifest.json');
   const existing=new Set((fs.existsSync(path.join(root,'fonts'))?fs.readdirSync(path.join(root,'fonts')):[]).map(f=>f.replace(/\.woff2$/,'')));
   assert.equal(meta.length,cats.list.length);assert.equal(cats.specimens.length,meta.length);
   const seen=new Set();
   for(const [j,entry] of cats.list.entries()){
    const id=entry.id,m=meta.find(v=>v.id===id);
    assert(m&&/^[ze]\d{2,3}$/.test(id)&&!seen.has(id)&&entry.lang===(id[0]==='z'?'zh':'en')&&entry.name&&entry.credit&&/^https:\/\//.test(entry.origin),id);seen.add(id);
    assert.equal(m.file,'fonts/'+id+'.woff2');assert.equal(m.licenseFile,'licenses/'+id+'.txt');
    if(inspect){
     assert(/^[a-f0-9]{64}$/.test(m.sha256)&&fs.existsSync(path.join(base,m.licenseFile))&&fs.existsSync(path.join(base,m.file)));
     assert(!existing.has(id)||data.files[m.file]===m.sha256,'Font collision '+id);
     continue
    }
    const font=read(base,m.file),license=read(base,m.licenseFile);
    assert(font.toString('ascii',0,4)==='wOF2'&&license.length&&m.sha256===sha(font),id);
    assert(Buffer.from(cats.specimens[j].split(',').pop(),'base64').toString('ascii',0,4)==='wOF2','Invalid specimen '+id);
    assert(!existing.has(id)||data.files[m.file]===sha(font),'Font collision '+id);
    add(m.file,font);add('fonts/licenses/'+id+'.txt',license);
    if(!data.fonts.list.some(v=>v.id===id)){
     const {name,lang,style,credit,origin}=entry;
     data.fonts.list.push({id,name,lang,style,credit,origin});
     data.fonts.specimens.push(cats.specimens[j]);
     if(cats.calligraphy.includes(id))data.fonts.calligraphy.push(id)
    }
   }
   if(inspect)console.log('font references',seen.size);
   add('edition/fonts/'+sha(read(base,'manifest.json')).slice(0,16)+'.json',read(base,'manifest.json'));
   continue
  }
  const pack=load('pack.json'),pid=pack.packId;assert(slug.test(pid));
  if(!inspect)assert.deepEqual(JSON.parse(read(root,'packs/'+pid+'/pack.json')),pack,'Install matching pack first');
  const has=(id,type)=>{const a=pack.assets.find(a=>a.id===id);assert(a&&(!type||type===a.type),'Missing '+type+' '+id);return a};
  const folder='edition/'+pid+'/';
  add(folder+'license.txt',read(base,'LICENSE.md'));
  const config=name=>{const file='config/'+name+'.json';const raw=read(base,file);add(folder+file,raw);return JSON.parse(raw)};
  if(mode==='--daily'){
   const t=config('title-papers');
   assert.equal(t.packId,pid);assert.equal(t.items.length,6);
   for(const it of t.items){
    const asset=has(it.id,'decoration');
    for(const k of ['title','date','salutation','coverTitle'])checkBox(it[k],t.canvas.width,t.canvas.height);
    if(!data.titles.some(v=>v.id===it.id))data.titles.push({...it,name:it.name||asset.name,canvas:t.canvas,spread:t.spread,cover:t.cover})
   }
   continue
  }
  assert.equal(mode,'--season');
  const theme=config('theme');assert.equal(theme.id,pid);assert.equal(theme.version,pack.version);
  const album={id:pid,name:pid==='new-year'?'新年专辑':theme.label||pack.name,sets:theme.sets};
  for(const k of ['letters','papers','covers','envelopes','seals','memos'])album[k]=config(k);
  if(fs.existsSync(path.join(base,'config/wrapping.json')))album.wrapping=config('wrapping');
  if(pid==='new-year'){
   assert.equal(album.sets.length,6);
   for(const k of ['年终回顾','新年计划'])assert.equal(album.sets.filter(s=>s.mode===k).length,3);
   assert.equal(album.memos.length,3)
  }
  // Use the handoff's explicit identifiers and optional lettering positions.
  if(fs.existsSync(path.join(base,'config/sets.json'))){
   const mapping=config('sets'),seen=new Set();
   assert.equal(mapping.packId,pid);assert.equal(mapping.packVersion,pack.version);
   assert.equal(mapping.templates.length,2*album.sets.length);
   for(const t of mapping.templates){
    const s=album.sets.find(v=>v.key===t.seriesKey);
    assert(s&&s.mode===t.mode&&['journal','letter'].includes(t.kind)&&!seen.has(t.templateId));
    assert(t.templateId.startsWith(pid+':')&&slug.test(t.templateId.slice(pid.length+1)));
    seen.add(t.templateId);
    const letter=t.kind==='letter',mode=letter?'letter':'book';
    assert.equal(t.items.paper,s.items[t.kind]);
    for(const k of letter?['seal','envelope']:['cover'])assert.equal(t.items[k],s.items[k]);
    assert(!s[mode+'Id']);s[mode+'Id']=t.templateId;
    const stickers=t.recommended?.stickers||s.stickers;
    assert(stickers.length>=2);for(const id of stickers)has(id,'sticker');
    s[mode+'Stickers']=stickers;
    if(letter){
     const env=album.envelopes.find(e=>e.id===t.items.envelope);
     const opt=t.envelope?.optionalText;
     if(opt){
      assert.equal(opt.attachTo,'flap');
      Object.assign(env,{title:opt.title,recipient:opt.recipient,sender:opt.sender,ink:opt.ink,onFlap:true})
     }
    }else{
     const cover=album.covers.find(e=>e.id===t.items.cover);
     if(t.cover)Object.assign(cover,{title:t.cover.title,author:t.cover.author})
    }
   }
   if(inspect)console.log('template IDs and recommended stickers',seen.size)
  }
  const keys=new Set(),ids=new Set();
  for(const s of album.sets){
   assert(slug.test(s.key)&&!keys.has(s.key)&&s.name&&s.mode,'Invalid set');keys.add(s.key);
   for(const [part,k,type] of [['cover','covers','cover'],['journal','papers','paper'],['letter','letters','paper'],['seal','seals','seal'],['envelope','envelopes','envelope']]){
    const id=s.items[part];has(id,type);assert(!ids.has(id)&&album[k].some(v=>v.id===id),id);ids.add(id)
   }
   for(const id of Object.values(s.items))if(id)has(id);
   for(const id of s.stickers)has(id,'sticker');
   assert(s.stickers.length>=2&&s.journal&&s.letter&&s.question);
  }
  for(const v of album.memos){has(v.id,'decoration');checkBox(v.textBox,1,1)}
  for(const v of album.letters){
   for(const k of ['title','body','date'])checkBox(v[k],1000,1500);
   assert(/^letters\/[a-z0-9-]+\.png$/.test(v.single));
   if(inspect){assert(fs.existsSync(path.join(base,v.single)));continue}
   const b=read(base,v.single),im=await sharp(b,{limitInputPixels:20000000}).metadata();
   assert(im.format==='png'&&im.width===1000&&im.height===1500,'Bad single '+v.id);
   v.single=add(folder+v.single,b)
  }
  for(const v of album.papers)for(const k of ['header','left','right'])checkBox(v.zones[k],1600,1050);
  for(const v of album.covers){checkBox(v.title,800,1050);checkBox(v.author,800,1050)}
  for(const v of album.envelopes){
   for(const k of ['recipient','sender','title'])checkBox(v[k],1200,700);
   for(const k of ['back','pocket','flap','shadow','inside']){
    const rel=v.layers[k];assert(/^layers\/[a-z0-9-]+\/[a-z0-9-]+\.png$/.test(rel));
    if(inspect){assert(fs.existsSync(path.join(base,rel)));continue}
    const b=read(base,rel),im=await sharp(b,{limitInputPixels:4000000}).metadata();
    assert(im.format==='png'&&im.width===1200&&im.height===700,'Bad envelope layer '+rel);
    v.layers[k]=add(folder+rel,b)
   }
  }
  const old=data.albums.find(a=>a.id===pid);
  if(old)assert.deepEqual(old,album);else data.albums.push(album);
  data.latest=pid
 }
 if(inspect){console.log('metadata only, no writes',data.latest,data.albums.map(a=>a.sets.length),data.titles.length);return}
 for(const [rel,b] of pending)store(root,rel,b);
 fs.writeFileSync(path.join(root,filename+'.tmp'),encode(data));fs.renameSync(path.join(root,filename+'.tmp'),path.join(root,filename));
 console.log('latest',data.latest,'sets',data.albums.map(a=>a.sets.length),'titles',data.titles.length,'fonts',data.fonts.list.length,'extras',Object.keys(data.files).length)
}
module.exports={copy,empty,encode,index};
if(require.main===module)compile(process.argv.slice(2)).catch(e=>{console.error(e.stack);process.exitCode=1});
