(()=>{
'use strict';
const $=id=>document.getElementById(id),make=(tag,cls='',s='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=s;return e};
const db=[...window.FESTIVAL,...window.CRAYON,...window.MUSEUM,...window.TIN,...window.KAWAII];
const index=a=>[a.style,a.name,a.keywords||'',a.artist||'',a.title||''].join(' ').toLowerCase();
const asset=v=>new Promise((res,rej)=>{const im=new Image(),timer=setTimeout(()=>{im.src='';rej(Error('图片加载超时，请重试。'))},30000);im.onload=()=>{clearTimeout(timer);res(im)};im.onerror=()=>{clearTimeout(timer);rej(Error('这张图未能加载，请重试。'))};im.src=v.src});
// Use the actual transparent edge of the cut. Paint flat works as collectable
// gummed stamps with perforations, arched miniatures or frayed textile strips.
async function mount(v,small=false){
 const im=await asset(v);
 if(!v.framing||v.framing==='cut'){
  if(small)return v.src;
  if(v.paper){
   const {naturalWidth:w,naturalHeight:h}=im;
   if(v.src.startsWith('data:'))return {src:v.src,w,h};
   // Persist actual pixels in drafts, never a URL that might later disappear.
   const c=Journal.layer(w,h);c.drawImage(im,0,0);
   return {src:c.canvas.toDataURL('image/webp',.94),w,h}
  }
  return Cutout.outlinedSubject(im)
 }
 const scale=small?.38:1,ratio=im.naturalWidth/im.naturalHeight;
 const w=ratio>=1?438:Math.max(182,Math.round(438*ratio)),h=ratio>=1?Math.max(146,Math.round(438/ratio)):438;
 const pad=19,W=w+2*pad,H=h+2*pad,c=Journal.layer(W*scale,H*scale);c.scale(scale,scale);
 const frame=new Path2D(),art=new Path2D(),fabric=v.framing==='fabric',arch=v.framing==='arch';
 if(fabric){
  frame.moveTo(7,13);
  for(let x=7;x<W-6;x+=4)frame.lineTo(x,10+5*Math.sin(x*7));
  frame.lineTo(W-6,H-12);for(let x=W-6;x>=7;x-=4)frame.lineTo(x,H-11+6*Math.cos(x*19));
  frame.closePath();art.rect(0,0,W,H);
 }else if(arch){
  frame.roundRect(2,2,W-4,H-4,[W*.48,W*.48,8,8]);art.roundRect(pad,pad,w,h,[w*.48,w*.48,3,3])
 }else{
  frame.rect(4,4,W-8,H-8);art.rect(pad,pad,w,h)
 }
 c.fillStyle='#fff9df';c.fill(frame);c.save();c.clip(frame);
 c.save();c.clip(art);
 const s=Math.max((fabric?W:w)/im.naturalWidth,(fabric?H:h)/im.naturalHeight);
 const iw=s*im.naturalWidth,ih=s*im.naturalHeight;
 c.drawImage(im,(W-iw)/2,(H-ih)/2,iw,ih);c.restore();
 if(!fabric){
  c.strokeStyle='#5f4a29';c.lineWidth=2;c.stroke(art);
  c.lineWidth=1.5;c.strokeStyle='#aa732e';c.save();c.translate(W/2,H/2);c.scale((w+10)/w,(h+10)/h);c.translate(-W/2,-H/2);c.stroke(art);c.restore()
 }
 c.restore();
 if(!fabric&&!arch){
  c.globalCompositeOperation='destination-out';c.beginPath();
  for(let k=0;k<2;k++)for(const [a,b,side] of [[W,H,0],[H,W,1]]){
   const len=Math.round(a/23);for(let n=0;n<=len;n++){const x=n*a/len,y=k*b;c.moveTo(side?y:x,side?x:y);c.arc(side?y:x,side?x:y,10,0,Math.PI*2)}
  }c.fill();
 }
 const src=c.canvas.toDataURL('image/webp',.94);
 return small?src:{src,w:W,h:H}
}
const saved=()=>Favorites.ids();
function start({add,toast,originals}){
 const fav=new Set(saved()),q=$('stickerQuery'),filter=$('styles'),kind=$('subjects'),grid=$('stash'),more=$('moreStickers');
 const old=window.ORIGINAL_STICKERS.map(v=>{
  const {src,place}=originals[Number(v.id.slice(3))];
  return {...v,src,place}
 });
 db.push(...old,...Assets.stickerPack);
 const all=db.filter(Assets.allowed),styles=[...new Set(all.map(x=>x.style))].sort((a,b)=>a.localeCompare(b,'zh'));
 const normalize=word=>{
  const prefix=word.replace(/风格?$/,'');
  return prefix.length>1&&styles.some(s=>s.startsWith(prefix))?prefix:word;
 };
 const topics=[
  ['可爱',/可爱|奶油|萌宠|童趣/],['纸品',/纸品|和纸|索引|拼布|缎带|票根|手帐小票|果铺|便笺|邮票|便签/],
  ['花草',/植物|鲜花|花卉|树枝|花朵|标本|花园|花鸟/],['旅行',/旅行|海边|海岸|山野|露营|风景|漫游|邮票/],
  ['美食',/甜品|料理|水果|食物|烘焙|美食/],['人物',/人物|肖像|女孩|男孩|速写/],
  ['艺术',/博物|壁画|花鸟画|彩画|印象派|版画|风景画|浮世绘|梵高|古典|艺术|水墨|雕塑|陶瓷/],
  ['节庆',/圣诞|新年|生日|节庆|春节|烟花/]
 ];
 let topic=null;
 if(matchMedia('(max-width:480px)').matches)q.placeholder='搜索风格或物件';
 const quick=$('quickStickers');for(const [label,re] of topics){
  const chip=make('button','',label);chip.setAttribute('aria-pressed','false');
  chip.onclick=()=>{topic=topic===re?null:re;q.value=filter.value='';tags();star=false;run()};
  quick.append(chip)
 }
 const menu=(target,value)=>{const o=make('option','',value);o.value=value;target.append(o)};
 for(const value of styles)menu(filter,value);
 const tags=()=>{kind.length=1;for(const name of [...new Set(all.filter(i=>!filter.value||i.style===filter.value).map(i=>i.name))].sort((a,b)=>a.localeCompare(b,'zh')))menu(kind,name)};
 tags();
 let take=24,star=false,results=[],epoch=0;
 // Interleave by style throughout the library, including later batches.
 const catalog=Assets.shuffle(all.slice()),preview=new Map();
 function run(reset=true){
  if(reset)take=24;
  const keys=q.value.toLowerCase().split(/[\s，、,]+/).map(normalize).filter(Boolean);
  const ok=v=>(!topic||topic.test(index(v)))&&(!filter.value||v.style===filter.value)&&(!kind.value||v.name===kind.value)&&(!star||fav.has(v.id))&&keys.every(k=>index(v).includes(k));
  results=Assets.sorted(catalog.filter(ok));let idx=++epoch;
  const modern=results;
  Array.from(quick.children).forEach((chip,n)=>chip.setAttribute('aria-pressed',String(topic===topics[n][1])));
  $('resetFilter').hidden=!filter.value&&!kind.value&&!q.value&&!star&&!topic;
  // Keep already loaded artwork when extending a search.
  const startAt=reset?0:grid.querySelectorAll('article').length;
  if(reset)grid.replaceChildren();more.hidden=take>=modern.length;
  more.textContent='再看 '+Math.min(24,Math.max(0,modern.length-take))+' 枚';
  if(!results.length){grid.append(make('p','emptySet',star?'点贴纸上的星星，存进收藏夹。':'没有匹配的贴纸，换个词试试。'));return}
  for(const v of modern.slice(startAt,take)){
   const box=make('article','stickerCell'),b=make('button','stickerChoose'),im=new Image();im.alt=v.name;im.decoding='async';
   im.loading="lazy";im.draggable=false;b.draggable=true;
   b.ondragstart=e=>{
    e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData('application/x-shiguang-sticker',v.id);
    if(im.complete&&im.naturalWidth)e.dataTransfer.setDragImage(im,im.width/2,im.height/2)
   };
   b.title=v.style+' · '+v.name;b.dataset.tags=v.style+' '+v.name;b.dataset.sticker=v.id;
   b.append(im,make('span','',v.name),make('small','',v.style));
   if(!v.framing||v.framing==='cut')im.src=v.thumb||v.src;
   else if(preview.has(v.id))im.src=preview.get(v.id);
   else mount(v,true).then(url=>{preview.set(v.id,url);if(idx===epoch||im.isConnected)im.src=url}).catch(()=>im.src=v.src);
   b.onclick=async()=>{b.disabled=true;try{await add(v);Assets.use(v.id)}catch(e){toast(e.message)}finally{b.disabled=false}};
   const pin=make('button','pin');const refresh=()=>{pin.textContent=fav.has(v.id)?'★':'☆';pin.title=(fav.has(v.id)?'取消收藏':'收藏')+v.name;pin.classList.toggle('on',fav.has(v.id))};
   refresh();pin.onclick=()=>Favorites.toggle(v.id);
   box.dataset.festive=Assets.festive(v);box.append(b,pin);grid.append(box)
  }
  Assets.group(grid)
 }
 more.onclick=()=>{take+=24;run(false)};

 $('resetFilter').onclick=()=>{filter.value='';q.value='';topic=null;tags();star=false;run()};
 filter.onchange=()=>{topic=null;tags();run()};kind.onchange=q.oninput=()=>{topic=null;run()};
 $('credit').onclick=()=>{
  const list=make('div','sourceList');
  list.append(make('p','fine',window.FESTIVAL_LICENSE),make('p','fine',window.ATLAS_LICENSE||''));
  $('sheetTitle').textContent='素材与出处';$('sheetBody').replaceChildren(list);$('sheet').showModal()
 };
 Cabinet.sync=()=>{fav.clear();for(const id of saved())fav.add(id);run()};
 run()
}
window.Cabinet={start,db,mount};
})();
