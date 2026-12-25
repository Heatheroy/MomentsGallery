(()=>{
'use strict';
const J=Journal,IO=AlbumIO,$=id=>document.getElementById(id);
const art=$('spread'),stage=$('stage'),wrap=$('wrap'),sheet=$('sheet'),body=$('sheetBody');
let {W,H}=J;
let sideKey='',mapIndex=0,previewMap=null,mapToken=0,renderToken=0;
const clonePage=p=>({...p,anchors:p.anchors?.map(i=>({...i})),items:p.items.map(i=>({...i}))});
const allPages=o=>[...o.pages,...Object.values(o.extras||{})];
const coverKind=()=>album.packaging?.mode==='book'?'book':'letter';
const letterMode=()=>coverKind()==='letter';
// Only the pose is format-specific. Text, source images and crop data remain shared.
function reflow(p,sheet,layoutOnly=false){
 if(!!p.sheet===sheet)return;
 if(!layoutOnly){
  const stock={theme:p.theme,paperId:p.paperId};
  if(p.otherStock)Object.assign(p,{theme:p.otherStock.theme,paperId:p.otherStock.paperId});
  else p.paperId=Edition.counterpart(p.paperId,sheet)||p.paperId;
  p.otherStock=stock
 }
 const swap=i=>{
  if(!Number.isFinite(i.x))return;
  const {x,y,w,h,r,size}=i,side=sheet?Number(x>=800):Number(y>=750);
  const s=sheet ? .78 : 1/.78;
  const pose=i.otherPose||{
   x:sheet?Math.max(92,Math.min(908,500+(x-400-800*side)*.98)):Math.max(65,Math.min(1535,(x-500)/.98+400+side*800)),
   y:sheet?Math.max(210,Math.min(1390,110+side*650+y*.64)):Math.max(75,Math.min(975,(y-110-side*650)/.64)),
   w:w*s,h:h*s,r,size:size&&size*s
  };
  i.otherPose={x,y,w,h,r,size};Object.assign(i,pose)
 };
 p.items.forEach(swap);
 if(p.anchors){const prior=p.anchors;p.anchors=p.otherAnchors;p.otherAnchors=prior;p.shape=p.anchors?.filter(i=>i.slot).map(i=>i.slot).join('-')}
 p.sheet=sheet;p.layingOut=layoutOnly&&!sheet;thumbs.delete(p)
}
const isMap=()=>sideKey==='map';
const isCover=()=>sideKey==='cover';
const nameOfCover=()=>Wrapping.displayTitle(album.packaging,album.pages[0].title);
const page=()=>sideKey?extraPage(isCover()?coverKind():'map'+mapIndex):album.pages[at],photos=(p=page())=>p.items.filter(i=>i.type==='photo');
function extraPage(key){
 const extras=album.extras??={};
 if(!extras[key])extras[key]={sheet:key.startsWith('map')&&letterMode(),title:key.startsWith('map')?'足迹地图':'封面',date:J.today(),theme:0,layout:0,items:[]};
 return extras[key]
}
function syncCover(){
 const p=extraPage(coverKind()),o=album.packaging,l=Wrapping.layout(o,album.pages[0].theme);
 const sig=JSON.stringify([o?.coverId,o?.envelopeId,o?.cover,o?.envelope,album.pages[0].theme]);
 p.title=nameOfCover();
 let title=p.items.find(i=>i.role==='coverTitle');
 const illustrated=coverKind()==='letter'||o?.coverId||o?.cover===9||(o?.cover==null&&album.pages[0].theme===9);
 if(illustrated&&!o?.[coverKind()+'Title']&&title&&!title.adjusted){p.items.splice(p.items.indexOf(title),1);title=null}
 if(!title&&!p.noTitle&&(!illustrated||o?.[coverKind()+'Title']))p.items.unshift(title={...l.title});
 if(title){
  if(p.skin!==sig&&!title.adjusted)Object.assign(title,l.title,{fontId:title.fontId});
  title.text=p.title
 }
 p.skin=sig;return l
}
function setPaperSize(){
 const l=syncCover();
 const sheet=letterMode()&&!isCover();
 W=isCover()?l.w:sheet?1000:J.W;H=isCover()?l.h:sheet?1500:J.H;
 wrap.classList.toggle('letterDesk',sheet);$('editor').dataset.form=coverKind();
 wrap.classList.toggle('special',!!sideKey||sheet);fit()
}
function coverBase(){return Wrapping.surface(album.packaging,album.pages[0].theme,album.to,album.from)}
function paintItems(c,p){for(const i of p.items)J.item(c,i,p)}
function atlasParts(p,base){
 if(!base?.parts)return;
 const shape=base.parts.map(x=>x.slot).join('-');
 if(p.shape===shape&&p.anchors)return;
 const heading=p.anchors?.find(a=>a.role==='mapTitle')||{role:'mapTitle',type:'text',text:'走过的地方',x:p.sheet?492:393,y:p.sheet?140:166,w:p.sheet?480:626,h:p.sheet?65:94,size:p.sheet?43:64,r:0,color:'#214942',bold:true};
 p.anchors=[heading,...base.parts.map(({layer,...item})=>item)];p.shape=shape
}
function paintAtlas(c,p,base){
 if(!base?.parts)return;
 atlasParts(p,base);
 for(const i of p.anchors){
  if(i.type==='text'){J.item(c,i,p);continue}
  const part=base.parts.find(x=>x.slot===i.slot);if(!part)continue;
  c.save();c.translate(i.x,i.y);c.rotate(i.r*Math.PI/180);c.drawImage(part.layer,-i.w/2,-i.h/2,i.w,i.h);c.restore()
 }
}
function specialDrawing(cv,cover,base){
 const p=cover?extraPage(coverKind()):page(),src=cover?coverBase().front:base;
 cv.width=src?.width||J.W;cv.height=src?.height||J.H;
 const c=cv.getContext('2d');if(src)c.drawImage(src,0,0);else{c.fillStyle='#fff9e8';c.fillRect(0,0,cv.width,cv.height)}
 if(!cover)paintAtlas(c,p,base);
 paintItems(c,p);if(cover&&coverKind()==='letter'){const stamp=coverBase().stamp;if(stamp instanceof HTMLCanvasElement)c.drawImage(stamp,492,235,216,216)}
 return cv
}
function showTiny(id,source){
 const cv=$(id).querySelector('canvas');cv.width=Math.round(140*source.width/source.height);cv.height=140;
 cv.getContext('2d').drawImage(source,0,0,cv.width,140)
}
function repaintCover(){
 syncCover();
 const cv=specialDrawing(isCover()?art:document.createElement('canvas'),true);
 showTiny('coverPage',cv);if(isCover()){$('name').textContent=nameOfCover();selectBox()}
}
function refreshEnds(){
 const id=++renderToken;
 repaintCover();
 Wrapping.prepare(album.packaging).then(()=>{if(id===renderToken)repaintCover()}).catch(e=>toast(e.message));
 const map=++mapToken;
 if(!album.includeMap)return;
 const entries=locations(true);if(!entries.length)return;
 Atlas.render(entries,6*mapIndex,true,letterMode()).then(cv=>{
  if(map!==mapToken)return;
  previewMap=cv;const target=isMap()?art:document.createElement('canvas');target.width=cv.width;target.height=cv.height;
  const c=target.getContext('2d');c.drawImage(cv,0,0);paintAtlas(c,extraPage('map'+mapIndex),cv);paintItems(c,extraPage('map'+mapIndex));showTiny('mapPage',target)
 }).catch(()=>toast('无法生成地图，请检查照片地点'))
}
function endPage(key){
 cancelBinding();
 if(gesture||!album.pages.length)return;finishTurn?.();sideKey=key;selected=null;
 if(key==='cover')switchTab('packaging');else if(tab==='packaging'||tab==='paper')switchTab('sticker');
 setZoom(1);refresh()
}
$('coverPage').onclick=()=>endPage('cover');
$('mapPage').onclick=()=>{
 previewMap=null;
 const count=Math.ceil(locations().length/6);
 if(isMap()&&count>1)mapIndex=(mapIndex+1)%count;
 endPage('map')
};
$('clearPage').onclick=()=>ask('清空本页？',isCover()?'清除当前包装的题字、贴纸和笔迹，保留包装样式。可撤销。':isMap()?'清除装饰并恢复初始排版和题字，保留照片足迹。可撤销。':'将清除本页的照片、文字、笔迹和关联足迹。可以撤销。',()=>change(()=>{
 const p=page();p.items=[];p.demo=false;
 if(isMap()){p.shape='';p.anchors=[]}
 if(isCover()){p.noTitle=true;album.packaging={...album.packaging,[coverKind()+'Title']:''}}
 if(!sideKey){p.title='';p.titleEdited=true;p.plain=true}
}));
function openInner(n=at){
 sideKey='';at=n;selected=null;setZoom(1);if(tab==='packaging')switchTab('photo')
}
window.DeskMusic={choose(k){if(!Object.hasOwn(songs,k))return;stop();change(()=>album.song=k);Assets.use("track-"+k)},current:()=>album.song,hasFile:()=>!!album.upload};
// Stage the selection off-canvas. A slow earlier request cannot paint over
// a later choice, alter the undo stack or change the active document.
let bindingJob=null,bindingError='';
function cancelBinding(){
 if(!bindingJob)return;
 bindingJob.trigger?.removeAttribute('aria-busy');
 for(const id of bindingJob.locked)$(id).disabled=false;
 bindingJob=null
}
async function chooseBinding(patch,a,trigger){
 const previous=bindingJob?.album===album?bindingJob.next:null;
 if($('notice').textContent===bindingError)$('notice').hidden=true;
 bindingError='';
 cancelBinding();
 const next={...album.packaging,...(previous?.mode===patch.mode?previous:null),...patch};
 if(a?.type==='seal'){
  const clear=trigger&&Wrapping.normalize(next).sealId===a.id;
  next.sealId=clear?null:a.id;
  next.seal=clear?null:Wrapping.seals.findIndex(v=>v.id===a.id)
 }else if(a&&a.type!=='paper'){
  next[a.type]=a.n??0;next[a.type+'Id']=a.src?a.id:undefined
 }
 const locked=['save','cloud','preview','gift'].filter(id=>!$(id).disabled);
 const job=bindingJob={album,next,trigger,locked};
 trigger?.setAttribute('aria-busy','true');
 for(const id of locked)$(id).disabled=true;
 try{
  if(a?.type==='paper'){
   if(a.src){
    let timer;
    const limit=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('纸张未加载成功，请重试。')),16000)});
    try{await Promise.race([Assets.loadPaper(a.id),limit])}finally{clearTimeout(timer)}
   }
  }
  else {
   const sheet=next.mode==='letter';
   const ids=album.pages.filter(p=>!!p.sheet!==sheet).map(p=>p.otherStock?.paperId||Edition.counterpart(p.paperId,sheet)).filter(Boolean);
   await Promise.all([Wrapping.prepare(next),...ids.map(id=>Assets.loadPaper(id))])
  }
  if(job!==bindingJob||album!==job.album)return false;
  cancelBinding();
  if(a?.type==='paper'){
   sideKey='';selected=null;tab='packaging';showTabs();
   change(()=>{page().theme=a.n??0;page().paperId=a.src?a.id:undefined})
  }else{
   tab='packaging';showTabs();
   change(()=>{sideKey='cover';album.packaging=next})
  }
  return true
 }catch(e){
  if(job===bindingJob){bindingError=e.message;toast(bindingError)}
  return false
 }finally{if(job===bindingJob)cancelBinding()}
}
async function pickBinding(patch,a,trigger){
 if(await chooseBinding(patch,a,trigger)&&a)Assets.use(a.id)
}
async function useAsset(a){
 close();
 if(a.photo){await J.load(a.photo.src);pasteCut(a.photo);return}
 if(a.type==='track'){DeskMusic.choose(a.k);switchTab('soundtrack');return}
 if(a.type==='titlePaper'){
  await Edition.load(a.id);
  if(isMap())return toast('请先选择作品内页或封面');
  return titleEditor(a.id)
 }
 if(a.type==='note'){if(Edition.memos.has(a.id))return newMemo(a.id);newSlip(a.n);return}
 if(a.type==='paper'){
  const id=Edition.counterpart(a.id,letterMode());
  return chooseBinding({},id?Assets.get(id):a)
 }
 if(['cover','envelope','seal'].includes(a.type))return chooseBinding({mode:a.type==='cover'?'book':'letter'},a);
 await applySticker(a)
}


const media=k=>window.MEDIA[k];
const originals=[];
// Ink lives on the text item. Paper and freehand brush colors stay independent.
const textInks=[
 ['墨黑','#202127'],['铅灰','#505966'],['群青','#283759'],['深海','#19496c'],['松墨','#184f49'],['苔绿','#46582c'],['咖啡','#51382c'],['枣红','#742b3d'],
 ['绛紫','#582e72'],['莓果','#953966'],['豆沙','#8e536e'],['胭脂','#bb344d'],['砖红','#a64b32'],['焦糖','#965524'],['赭金','#926b19'],['橄榄','#787631'],
 ['薰衣草','#8971b3'],['蓝紫','#5154a4'],['靛蓝','#215ca0'],['湖蓝','#287798'],['孔雀青','#167875'],['竹青','#51805a'],['柿橙','#dc7b38'],['蜂蜜','#eaba30'],
 ['丁香','#dbc7f3'],['晴空','#b5d9fa'],['薄荷','#a5e0d1'],['嫩芽','#cde5a4'],['麦穗','#f8dea1'],['杏桃','#ffc5a1'],['樱花','#f4bbcf'],['象牙白','#fffbee']
];
const songs=Object.fromEntries([...Object.entries(Music.catalog).map(([k,v])=>[k,v.title]),['none','不配乐']]);
let pen=0;
const rules=['漫游 · 顺着时间错落摆开，保留相片间的空隙。','留白 · 相纸对齐不交叠，留出完整的书写区。','叠影 · 大图衬底，近景压在前面，单张也有衬纸。'];
let album={song:'none',packaging:{mode:'book'},pages:[],to:'',from:'',message:''},at=0,selected=null,tab='photo',zoom=1,savedId=null,dirty=false,playing=false,
 history=[],future=[],gesture=null,ink=Brushes.colors[15],working=false,timer,clean=null,lastTap=null;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
const symbols={
 qr:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h3v3h4v4M14 20h2M21 13v1',
 mirror:'M12 2v3m0 4v6m0 4v3M8 5 2 18h6ZM16 5l6 13h-6Z',
 map:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13Z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 cloud:'M7 19h11a5 5 0 1 0 0-10A7 7 0 0 0 4.5 9.5 5 5 0 0 0 7 19M12 16v-7m-3 3 3-3 3 3',
 cut:'M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 8l13 13M8 16 21 3',
 shelf:'M3 5h4v15H3zM8 3h4v17H8zM14 5l4-1 4 15-4 1z',
 save:'M5 3h14v18l-7-5-7 5z',eye:'M2 12q10-17 20 0-10 17-20 0zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 gift:'M3 8h18v4H3z M5 12V21H19V12 M12 8V21 M12 8Q3 7 6 3Q10 0 12 8Q14 0 18 3Q21 7 12 8',
 photo:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2z M3 17l5-5 4 4 5-6 4 5 M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 flower:'M12 21a9 9 0 1 1 9-9Q21 14 18 17L17 18Q14 21 12 21 M13 21v-4q0-4 4-4h4 M8 9v1m5-1v1m-5 3q1.5 2 3 1',
 text:'M4 8V4h16v4M12 4v16M8 20h8',paper:'M5 3h13q2 0 2 2v10l-6 6H5q-1 0-1-1V4Z M14 21v-6h6 M8 8h8 M8 12h4',
 pen:'M4 15 16 3q1-1 4 2 1 1 0 2L8 19l-6 2zM14 5l5 5M4 15l4 4',rename:'M4 15 16 3q1-1 4 2 1 1 0 2L8 19l-6 2zM14 5l5 5M13 21h8',
 upload:'M12 16V3M6 9l6-6 6 6M3 15v4q0 2 2 2h14q2 0 2-2v-4',lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 shuffle:'M3 6h3q4 0 7 7t6 5h2 M17 14l4 4-4 4 M3 18h3q2 0 4-4M13 9q2-3 4-3h4M17 2l4 4-4 4',
 date:'M4 5h16v16H4ZM8 3v4m8-4v4M4 10h16',note:'M4 4h16v11l-5 5H4zM14 20v-6h6',letter:'M3 5h18v14H3ZM3 6l9 7 9-7',
 check:'M4 12l5 5 11-11',undo:'M9 5l-6 5 6 5M4 10h10q7 0 7 5t-7 5h-4',redo:'M15 5l6 5-6 5m5-5H10q-7 0-7 5t7 5h4',
 close:'M6 6l12 12M18 6 6 18',play:'M6 4l13 8-13 8z',stop:'M6 5h12v14H6z',down:'M6 9l6 6 6-6',
 rotate:'M4 10a8 8 0 1 1 1 7M4 4v6h6',resize:'M5 5l14 14M5 12V5h7m0 14h7v-7',
 pages:'M12 6Q8 3 2 5v14Q8 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 up:'M4 4h16M12 20V8m-6 6 6-6 6 6',lower:'M4 20h16M12 4v12m-6-6 6 6 6-6',download:'M12 3v13m-6-6 6 6 6-6M4 17v4h16v-4',
 copy:'M8 8h13v13H8zM4 15H3V3h12v1',share:'M12 14V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2'
};
function icon(k){const node=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(node.namespaceURI,'path');node.setAttribute('viewBox','0 0 24 24');node.setAttribute('class','ico');node.setAttribute('aria-hidden','true');p.setAttribute('d',symbols[k]);node.append(p);return node}
function button(label,fn,cls='',k,title){
 const b=el('button',cls,label);b.type='button';if(k)b.prepend(icon(k));
 if(title){b.title=title;b.setAttribute('aria-label',title)}
 b.onclick=fn;return b
}
document.querySelectorAll('[data-i]').forEach(b=>{b.prepend(icon(b.dataset.i));if(b.tagName==='BUTTON')b.setAttribute('aria-label',b.title||b.textContent.trim())});
function toast(t){clearTimeout(timer);const a=$('notice');(sheet.open?sheet:document.body).append(a);a.hidden=false;a.textContent=t;timer=setTimeout(()=>a.hidden=true,3400)}
function busy(msg){working=!!msg;$('veil').hidden=!msg;$('veil').textContent=msg||''}
function modal(title,...content){
 $('notice').hidden=true;$('sheetTitle').textContent=title;body.replaceChildren(...content);if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
}
const close=()=>sheet.close(),fine=s=>el('p','fine',s);
$('shut').onclick=close;sheet.onclick=e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}};
function field(label,value,max,rows=0,type='text'){
 const box=el('label','',label),input=el(rows?'textarea':'input');
 if(rows)input.rows=rows;else input.type=type;
 if(max)input.maxLength=max;input.value=value||'';box.append(input);return {box,input,get val(){return input.value.trim()}}
}
function actions(fn,label='确定',kind='main'){const box=el('div','actions');box.append(button('取消',close),button(label,fn,kind));return box}
function ask(title,info,fn){modal(title,fine(info),actions(()=>{close();fn()},'继续'))}
const sender=window.Accounts?Sender.ui({toast,modal,button,fine,ask}):null;
function checkLeave(fn){if(dirty)ask('放下当前作品？','未保存的修改会丢失。可以先点取消，再保存草稿。',fn);else fn()}
function slider(label,a,b,v,fn){
 const box=el('label','range',label),input=el('input'),out=el('output','',v+'%');input.type='range';input.min=a;input.max=b;input.value=v;
 input.oninput=()=>{out.value=input.value+'%';fn(+input.value)};box.append(input,out);return box
}
function swatches(values,v,fn){
 const list=el('div','swatches');for(const k of values){const b=button('',()=>{for(const e of list.children)e.classList.toggle('on',e===b);fn(k)},k===v?'on':'',null,k);b.style.background=k;list.append(b)}return list
}
function snapshot(){return {album:{...album,cuts:album.cuts?.slice(),pages:album.pages.map(clonePage),extras:Object.fromEntries(Object.entries(album.extras||{}).map(([k,p])=>[k,clonePage(p)]))},at,sideKey,mapIndex}}
let supplier=null;
function commit(){cancelBinding();supplier=null;history.push(snapshot());if(history.length>35)history.shift();future=[];dirty=true}
function change(fn,keep=false){commit();if(!keep)selected=null;fn();refresh()}
async function restore(a,b){
 if(working||!a.length||gesture)return;
 cancelBinding();const s=a.at(-1);busy('正在翻页…');
 if(playing&&(s.album.song!==album.song||s.album.upload!==album.upload))stop();
 try{await Promise.all([J.ready(allPages(s.album)),Wrapping.prepare(s.album.packaging)]);supplier=null;b.push(snapshot());a.pop();album=s.album;at=s.at;sideKey=s.sideKey||'';mapIndex=s.mapIndex||0;selected=null;dirty=true;refresh(true)}catch(e){toast(e.message)}finally{busy()}
}
$('undo').onclick=()=>restore(history,future);$('redo').onclick=()=>restore(future,history);
function fit(){
 const style=getComputedStyle(stage),width=stage.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),height=stage.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
 const scale=Math.max(.08,Math.min(width/(W+2*J.frame.x),height/(H+2*J.frame.y)))*zoom;
 $('mat').style.padding=J.frame.y*scale+'px '+J.frame.x*scale+'px';
 wrap.style.width=scale*W+'px';wrap.style.height=scale*H+'px';$('scale').textContent=Math.round(zoom*100)+'%';
 if(selected)selectBox();
 $('out').disabled=zoom<=.65;$('in').disabled=zoom>=2.5;
}
new ResizeObserver(fit).observe(stage);
function setZoom(v){zoom=clamp(v,.65,2.5);fit();stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2}
$('out').onclick=()=>setZoom(zoom-.25);$('in').onclick=()=>setZoom(zoom+.25);$('scale').onclick=()=>setZoom(1);
// Templates use the same editable paper, strokes and mounted cut-outs as drafts.
// Never keep a mutable copy of a user's work in the template catalogue.
let seaside;
const templateChoices=[
 ['winter-book','圣诞手帐','平安夜，寄给你'],
 ['winter-letter','圣诞书信','雪停前，写给你'],
 ['daily-book','日常手帐','海边的那一天'],
 ['daily-letter','日常书信','花开时见']
];
async function paperPieces(arr){
 return Promise.all(arr.map(async ([id,x,y,w,r])=>{
  const a=Assets.get(id.includes(':')?id:'christmas:xmas-'+id);
  if(!a)throw Error('模板缺少插图，请刷新页面再试');
  const v=await Cabinet.mount(a);
  return {type:'cut',builtin:true,paper:true,asset:a.id,name:a.name,src:v.src,x,y,w,h:w*v.h/v.w,r}
 }))
}
async function makeTemplate(key){
 if(key.includes('/')||key.includes(':'))return Edition.template(key,blank,paperPieces);
 if(key==='daily-book')return structuredClone(seaside);
 const snowy=key.startsWith('winter'),letter=key.endsWith('letter');
 const title=templateChoices.find(t=>t[0]===key)[2];
 const p={...blank(0,snowy?0:1),plain:false,sheet:letter,title,date:snowy?'2026-12-24':'2026-04-12'};
 const packaging={mode:letter?'letter':'book',cover:1,envelope:1};
 if(snowy){
  p.theme=9;
  packaging.cover=9;packaging.envelope=9
 }
 if(!letter){
  const art=await landscape('xmas');
  p.demo=true;
  p.items=[{...art,type:'cut',x:405,y:483,w:620,h:432,r:-4,exampleBase:true},
   {type:'note',primary:true,text:'雪落在小镇的屋顶，\n你的信正好抵达。',x:1178,y:492,w:503,h:284,r:4,noteStyle:3},
   {type:'text',text:'平安夜的最后一班邮车',x:480,y:817,w:466,h:83,r:-3,size:37,center:true,color:'#854932'},
   ...await paperPieces([
    ['tapes-tartan',418,263,237,-3],['sticker-postman-fox',176,764,223,-5],
    ['sticker-holly',656,158,144,8],['sticker-train-ticket',1191,227,277,-6],
    ['sticker-lantern',1417,290,140,8],['sticker-air-letter',975,763,195,-11]
   ])]
 }else{
  // Separate short lines fit the ordinary text editor and stay selectable.
  const ink=snowy?'#2d516b':'#345244';
  const line=(text,x,y,w,h,size,r=0)=>({type:'text',text,x,y,w,h,r,size,color:ink});
  p.items=[
   line(snowy?'给远方的你，':'亲爱的朋友，',344,303,415,82,52),
   line(snowy?'窗边的小灯亮起来了。\n这场雪下了一整个下午，\n把回家的路铺得软绵绵的。':'今天路过街角的花店，\n窗台上那只白猫又睡着了。\n我替你向它问了好。',486,514,700,212,47),
   line(snowy?'等雪停了，一起去散步吧。\n围巾和热可可，我都准备好了。':'等你回来，一起去挑一束花吧。\n就选那种有阳光味道的。',490,789,710,166,47),
   line(snowy?'圣诞快乐！':'春日安好！',736,989,249,85,46,-5),
   ...await paperPieces(snowy?[
    ['sticker-robin-mail',761,281,203,6],['sticker-snow-cabin',334,1139,436,-3],
    ['sticker-pine-tree',130,1192,132,3],['sticker-mittens',810,1195,192,12],
    ['sticker-snowflake',585,1050,87,-6]
   ]:[
    ['stickers:meadow-hoop',770,285,189,9],['stickers:corner-florist',306,1137,422,-2],
    ['stickers:daisy-kitten',559,1220,210,4],['stickers:flower-button',850,1193,126,11]
   ])
  ]
 }
 return {pages:[p],packaging,to:'',from:'',message:'',song:'none'}
}
function templateLibrary(){
 const grid=el('div','templateGallery');
 modal('从模板新建作品',grid,button('返回我的画匣',library,'bordered'));
 const daily=templateChoices.filter(([key])=>key.startsWith('daily'));
 const past=templateChoices.filter(([key])=>key.startsWith('winter'));
 const active=Edition.choices();
 const panels=active.length?[['最新专辑 · '+Edition.latest.name.replace(/专辑$/,''),active],['日常专辑',daily]]:[['日常专辑',daily],['过往专辑 · 圣诞',past]];
 for(const [heading,rows] of panels){
  grid.append(el('h3','templateGroup',heading));
  let purpose;
  for(const [key,label,title,mode] of rows){
  if(mode&&purpose!==mode){purpose=mode;grid.append(el('strong','purpose',mode))}
  const preview=el('span','templatePicture','准备中…');
  const card=button('',()=>checkLeave(async()=>{
   close();busy('正在展开模板…');
   try{
    const next=structuredClone(await built);
    await Promise.all([J.ready(allPages(next)),Wrapping.prepare(next.packaging)]);
    reset(next,null)
   }catch(e){toast(e.message)}finally{busy()}
  }),'templateChoice',null,label+' · '+title);
  card.dataset.template=key;
  if(mode)card.dataset.purpose=mode;
  card.append(preview,el('b','',label),el('small','',title));
  grid.append(card);
  const built=makeTemplate(key);
  built.then(async next=>{
   if(!card.isConnected||!sheet.open)return;
   const p=next.pages[0];
   await J.ready([p]);
   if(card.isConnected&&sheet.open)preview.replaceChildren(J.framed(p,0,p.sheet ? .28 : .32))
  }).catch(()=>{preview.textContent='插图加载失败';card.disabled=true})
  }
 }
}
function packagePanel(){
 const node=$('packaging'),{theme,title}=album.pages[0],inner=!sideKey;
 node.dataset.inner=String(inner);
 node.onSurface=showPaper=>{
  if(showPaper||bindingJob?.next.mode!==coverKind()||bindingJob?.trigger?.hasAttribute('data-paper'))cancelBinding();
  sideKey=showPaper?'':'cover';selected=null;setZoom(1);refresh()
 };
 const paper=$('paper');paper.hidden=!inner;
 if(node.dataset.format!==coverKind()||node.dataset.holiday!==String(Assets.holiday)){
  node.dataset.holiday=Assets.holiday;
  node.dataset.format=coverKind();
  const grid=$('paperGrid');grid.replaceChildren();
  for(const a of Assets.items('paper')){
   if(!Edition.compatible(a.id,letterMode()))continue;
   const b=button('',()=>pickBinding({},a,b),'',null,a.name);
   const s=el('span');b.dataset.paper=a.n??a.id;b.dataset.festive=Assets.festive(a);
   if(a.src){const im=new Image();im.alt='';im.loading='lazy';im.src=a.thumb||a.src;s.append(im)}
   else s.append(letterMode()?J.sheetSample(a.n):J.paperSample(a.n));
   b.append(s);grid.append(b)
  }
  Assets.group(grid)
 }
 node.dataset.live='true';
 if(!node.firstChild)Wrapping.mount(node,album.packaging,theme,pickBinding);
 else Wrapping.update(node,album.packaging,theme);
 if(!node.contains(paper))node.append(paper)
}
function showTabs(){
 document.querySelectorAll('[data-tab]').forEach((b,n)=>{b.dataset.step=n+1;b.setAttribute('aria-label',(n+1)+' · '+b.textContent.trim());const on=tab===b.dataset.tab;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);$(b.dataset.tab).hidden=!on});
 }
function switchTab(t){
 cancelBinding();tab=t;showTabs();
 if(t==='packaging'){if(!isCover()){sideKey='cover';selected=null;zoom=1;refresh()}else packagePanel()}

 if(t==='text')slipShelf();
 if(t==='pen')pick(null);art.style.cursor=t==='pen'?'crosshair':'default';document.querySelector('.shelf').scrollTop=0;
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
const noteEdit=button('',()=>edit(selected),'','rename','编辑便签');
noteEdit.id='editNote';noteEdit.hidden=true;$('selection').append(noteEdit);
function selectBox(){
 const e=$('selection'),i=selected;e.hidden=!i;if(!i)return;
 noteEdit.hidden=i.type!=='note';
 $('removeItem').hidden=false;
 $('mirror').hidden=!['photo','cut','deco','drawing'].includes(i.type);
 $('mirror').setAttribute('aria-pressed',String(!!i.mirror));
 const marginX=Math.max(0,(43-i.w*wrap.clientWidth/W)/2),marginY=Math.max(0,(43-i.h*wrap.clientHeight/H)/2);
 e.style.setProperty('--sx',marginX+'px');e.style.setProperty('--sy',marginY+'px');
 const percent=n=>n*100+'%';
 Object.assign(e.style,{left:percent((i.x-i.w/2)/W),top:percent((i.y-i.h/2)/H),width:percent(i.w/W),height:percent(i.h/H),transform:'rotate('+i.r+'deg)'})
}
function draw(){finishTurn?.();if(sideKey)specialDrawing(art,isCover(),previewMap);else J.render(art,page(),at,1,true);selectBox()}
function tool(label,k,title,fn){const b=button(label,fn,k==='trash'?'danger':'',k,title);$('controls').append(b);return b}
function edit(i){
 if(!i)return;
 if(i.type==='atlas'){
  if(i.slot==='map')return viewAtlas();
  const item=locations()[mapIndex*6+Number(i.slot.replace(/\D/g,''))];
  if(item)locationEditor(item.original);return
 }
 if(i.type==='photo')photoEditor(i);if(i.type==='cut'){if(i.scenery)chooseScene(i);else if(i.asset)toast(i.name+' · 拖动贴纸或用右下角缩放');else cut(i.demoCut?media('travel'):i.src,i)}
 if(['note','text'].includes(i.type)||i.kind==='ticket')writeEditor(i)
}
function pick(i){
 selected=i;selectBox();$('controls').hidden=!i;$('hint').hidden=!!i;$('controls').replaceChildren();
 document.querySelectorAll('#roll [data-photo]').forEach(b=>b.classList.toggle('on',photos()[+b.dataset.photo]===i));
 if(!i)return;
 $('controls').scrollLeft=0;
 if(!sideKey&&i.src&&!i.builtin&&!i.scenery)tool('地点','map','记录地点与故事',()=>locationEditor(i));
 if(i.type==='cut'){
  if(i.demoCut||i.personal)tool('换人物','cut','上传照片换人物',()=>{$('person').click()});
  if(i.scenery)tool('换画','photo','换一张底画',()=>chooseScene(i));
  tool('复制','copy','复制贴纸',()=>pasteCut(i));
 }
 if(i.type==='photo'){
  tool('剪贴','cut','剪成贴纸',()=>cut(i.src,i));tool('编辑','pen','编辑照片与裁剪',()=>edit(i));tool('换图',null,'替换照片',()=>$('replacement').click());
 }else if(['text','note'].includes(i.type)||i.kind==='ticket')tool('编辑','pen','编辑文字',()=>edit(i));
 tool('','minus','缩小素材',()=>resizeItem(.9));tool('','plus','放大素材',()=>resizeItem(1.1));
 tool('','rotate','顺时针旋转',()=>change(()=>{i.r=(i.r+15)%360;bound(i)},true));
 if(page().anchors?.includes(i)){
  $('removeItem').hidden=true;
  if(i.type==='atlas')tool(i.slot==='map'?'足迹':'记录','map','编辑地点与记录',()=>edit(i));
  tool('归位','undo','恢复地图排版',()=>change(()=>{page().shape=''}));return
 }
 tool('','up','移到最上层',()=>reorder(i,true));tool('','lower','移到最下层',()=>reorder(i,false));
 tool('','trash','移除素材',removeSelected);
}
function reorder(i,front){change(()=>{const a=page().items;a.splice(a.indexOf(i),1);if(front)a.push(i);else a.unshift(i)},true)}
function removeSelected(){if(page().anchors?.includes(selected))return toast('关联内容请在地点与足迹地图里编辑');if(selected){const v=selected;change(()=>{page().items=page().items.filter(i=>i!==v);if(v.role){page().noTitle=true;album.packaging={...album.packaging,[coverKind()+'Title']:''}}})}}
$('mirror').onclick=()=>{const i=selected;if(i)change(()=>i.mirror=!i.mirror,true)};
$('removeItem').onclick=removeSelected;
function bound(i){
 const c=Math.abs(Math.cos(i.r*Math.PI/180)),s=Math.abs(Math.sin(i.r*Math.PI/180));
 const hw=(i.w*c+i.h*s)/2,hh=(i.w*s+i.h*c)/2;
 // Keep a tab anchored to paper even if it extends past the edge.
 const edge=(pos,half,full,room)=>{
  const min=Math.max(-half*.15,half-room);
  return min*2>full?full/2:clamp(pos,min,full-min)
 };
 if(sideKey||page()?.sheet){i.x=clamp(i.x,Math.min(hw,W/2),Math.max(W-hw,W/2));i.y=clamp(i.y,Math.min(hh,H/2),Math.max(H-hh,H/2));return}
 i.x=edge(i.x,hw,W,J.frame.x-17);i.y=edge(i.y,hh,H,J.frame.y-17)
}
function size(i,w,h,m){m=clamp(m,64/Math.max(w,h),Math.min(1160/w,890/h));i.w=w*m;i.h=h*m;bound(i)}
function resizeItem(m){if(selected)change(()=>size(selected,selected.w,selected.h,m),true)}
const thumbs=new WeakMap();
function pageThumb(p,n){
 const prev=thumbs.get(p);if(prev?.n===n)return prev.url;
 const url=J.framed(p,n,.15).toDataURL('image/webp',.86);thumbs.set(p,{n,url});return url
}
let finishTurn=null;
function deskTurn(side,swap){
 finishTurn?.();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches || zoom!==1){swap();return}
 if(letterMode()){swap();art.animate([{opacity:.1,transform:'translateX('+(side*15)+'%) rotate(2deg)'},{opacity:1,transform:'none'}],{duration:370,easing:'ease-out'});return}
 const {width:w,height:h}=art,from=J.layer(w,h);
 from.drawImage(art,0,0);swap();
 const overlay=J.layer(w,h),leaf=overlay.canvas,mid=w/2;
 leaf.className='deskTurn';leaf.setAttribute('aria-hidden','true');
 wrap.append(leaf);art.style.visibility='hidden';let id,begin=performance.now();
 const done=finishTurn=()=>{
  cancelAnimationFrame(id);leaf.remove();leaf.width=from.canvas.width=1;art.style.visibility='';finishTurn=null
 };
 const animate=now=>{
  const t=clamp((now-begin)/630,0,1);
  if(t>=1){done();return}
  const f=t*t*(3-2*t),lift=Math.sin(Math.PI*f),c=overlay;
  c.clearRect(0,0,w,h);
  // The stationary halves flank a flexible leaf with different recto and verso.
  for(const sign of [-1,1]){
   const offset=sign===1?mid:0;
   c.drawImage(sign===side?art:from.canvas,offset,0,mid,h,offset,0,mid,h);
   const shade=c.createLinearGradient(mid,0,mid+sign*mid,0);
   shade.addColorStop(0,'rgba(56,34,17,'+lift*.22+')');shade.addColorStop(1,'rgba(56,34,17,0)');
   c.fillStyle=shade;c.fillRect(offset,100,mid,1050)
  }
  let x=mid,depth=0;
  const strips=64,step=mid/strips;
  for(let k=0;k<strips;k++){
   const r=(k+.5)/strips,angle=Math.PI*f+lift*.94*(r-.4);
   const dx=side*Math.cos(angle)*step,front=Math.cos(angle)>=0;
   const src=front?from.canvas:art,sign=front?side:-side;
   const sx=mid+(sign>0?k:-k-1)*step,dy=depth*.09;
   const x0=Math.min(x,x+dx),width=Math.abs(dx)+.7;
   // The whole sheet, including scraps that hang over the edge, bends together.
   c.drawImage(src,sx,0,step,h,x0,-dy,width,h+dy*1.68);
   c.fillStyle='rgba(65,39,24,'+(lift*(.04+.15*Math.sin(angle)**2))+')';
   c.fillRect(x0,100-dy,width,1050+dy*1.68);
   x+=dx;depth+=Math.sin(angle)*step
  }
  id=requestAnimationFrame(animate)
 };
 animate(begin)
}
function go(n){
 cancelBinding();
 if(n<0||n>=album.pages.length||gesture)return;
 if(sideKey){if(tab==='packaging'){sideKey='';at=n;selected=null;setZoom(1)}else openInner(n);refresh();return}
 if(at===n)return;
 deskTurn(n>at?1:-1,()=>{at=n;selected=null;setZoom(1);refresh()})
}
function thumb(src,alt){const im=new Image();im.src=src;im.alt=alt;im.draggable=false;return im}
function refresh(all=false){
 for(const page of album.pages)if(page.firstLayout&&(page.items.length||!page.plain||page.titleEdited))delete page.firstLayout;
 for(const p of album.pages)reflow(p,letterMode(),p.layingOut&&letterMode());
 for(const [key,p] of Object.entries(album.extras||{}))if(key.startsWith('map'))reflow(p,letterMode(),p.layingOut&&letterMode());
 const count=locations().length;
 if(!count)album.includeMap=false;
 if(!album.includeMap&&isMap())sideKey='';
 mapIndex=Math.min(mapIndex,Math.max(0,Math.ceil(count/6)-1));
 $('mapPage').hidden=!album.includeMap;
 $('mapPage').querySelector('span').textContent=count>6?'地图 '+(mapIndex+1)+'/'+Math.ceil(count/6):'地图';
 for(const [id,key]of [['coverPage','cover'],['mapPage','map']]){
  $(id).classList.toggle('on',sideKey===key);$(id).setAttribute('aria-current',sideKey===key?'page':'false')
 }
 setPaperSize();
 if(!page().items.includes(selected)&&!page().anchors?.includes(selected))selected=null;
 if(tab==='packaging')packagePanel();
 if(tab==='text')slipShelf();
 $('deletePage').disabled=isCover()||(!sideKey&&album.pages.length===1);
 $('deletePage').title=isCover()?'封面不可删除':isMap()?'移除末页地图':album.pages.length===1?'至少保留一页，可清空本页':'删除当前页';
 $('deletePage').setAttribute('aria-label',$('deletePage').title);
 $('deletePage').querySelector('span').textContent='删除本页';
 $('undo').disabled=!history.length;$('redo').disabled=!future.length;$('name').textContent=page().title||'添加标题';
 $('count').textContent=(at+1)+' / '+album.pages.length;
 $('rule').textContent=rules[page().layout];$('tune').textContent=songName();$('song').title='选择配乐 · '+songName();$('listen').disabled=album.song==='none';
 $('save').querySelector('span').textContent=!dirty&&savedId?'已保存':'保存草稿';
 $('hint').textContent=album.pages.length>1?'从空白页边左右滑动翻页，也可以点下方缩略图':page().items.some(i=>i.personal||i.demoCut)?'点人物可换照片，贴纸和便签可以拖出页边':'拖动调整位置，双击编辑照片或文字';
 if(isCover()&&tab==='photo')$('hint').textContent='正在装饰封面，点下方内页可添加正文照片';else if(sideKey)$('hint').textContent=isMap()?'拖动地图、照片或文字，双击修改记录':'点上方铅笔添加题字，也可添加贴纸、照片和笔迹';
 const a=$('roll');a.replaceChildren();const items=photos(),starter=untouched(page());
 $('atlas').replaceChildren(icon('map'),document.createTextNode('地点与足迹地图'+(locations().length?' · '+locations().length:'')));
 $('photoLabel').textContent=starter?'示例照片':'本页照片';$('number').textContent=items.length+' / '+photoLimit(page());
 $('intro').textContent=starter?'可多选，首次上传替换示例照片':'可多选，本页可放 '+photoLimit(page())+' 张，超出自动分页';
 items.forEach((i,n)=>{
  const b=button('',()=>{pick(i);if(zoom>1)stage.scrollTo(i.x/W*wrap.offsetWidth-stage.clientWidth/2,i.y/H*wrap.offsetHeight-stage.clientHeight/2)},'',null,'选择照片 '+(n+1));
  b.dataset.photo=n;b.append(thumb(i.src,i.caption||'照片'),el('b','',String(n+1).padStart(2,'0')));a.append(b);
 });
 a.append(button(starter?'换成我的':items.length<photoLimit(page())?'添加':'下一页',()=>$('files').click(),'plus','plus','添加照片'));
 document.querySelectorAll('[data-layout]').forEach(b=>b.classList.toggle('on',+b.dataset.layout===page().layout));
 document.querySelectorAll('[data-paper]').forEach(b=>b.classList.toggle('on',b.dataset.paper===String(page().paperId||page().theme)));
 if(all)album.pages.forEach(p=>thumbs.delete(p));else thumbs.delete(page());
 const strip=$('thumbs');strip.replaceChildren();
 album.pages.forEach((p,n)=>{
  const b=button('',()=>go(n),!sideKey&&n===at?'on':'',null,'第 '+(n+1)+' 页');b.append(thumb(pageThumb(p,n),p.title));strip.append(b)
 });
 const active=strip.children[at];strip.scrollLeft=active.offsetLeft-strip.children[0].offsetLeft-(strip.clientWidth-active.offsetWidth)/2;
 J.trim(allPages(album));draw();pick(selected);myCuts();refreshEnds();
}
function insert(i){if(sideKey||page().sheet)bound(i);change(()=>{page().items.push(i);selected=i})}
function makePhoto(a,caption=''){return {type:'photo',src:a.src,w0:a.w,h0:a.h,zoom:1,fx:.5,fy:.5,caption,frame:'white'}}
function blank(n,theme=0){return {firstLayout:true,title:'',date:J.today(),theme,layout:0,items:[],plain:true}}
const scenes=new Map();
// A paper edge and white backing, rendered from the original built-in paintings.
async function landscape(k){
 if(scenes.has(k))return scenes.get(k);
 const im=await J.load(media(k)),w=976,h=680,c=J.layer(w,h),edge=new Path2D();
 let seed=31;const rnd=()=>((seed=16807*seed%2147483647)/2147483647);
 const tear=(x,y,u,v,n)=>{
  for(let j=0;j<n;j++){
   const t=j/n,d=6*Math.sin(t*12)+4*Math.cos(t*28)+8*(rnd()-.5);
   edge.lineTo(x+t*u+(v?d:0),y+t*v+(u?d:0))
  }
 };
 tear(18,22,w-36,0,240);tear(w-18,22,0,h-44,158);tear(w-18,h-22,36-w,0,238);tear(18,h-22,0,44-h,156);edge.closePath();
 c.lineWidth=15;c.lineJoin='round';c.strokeStyle='#fffef9';c.stroke(edge);
 c.clip(edge);const dh=w/im.width*im.height;c.drawImage(im,0,(h-dh)/2,w,dh);
 const a={src:c.canvas.toDataURL('image/webp',.95),w,h,builtin:true,scenery:true};
 await J.load(a.src);scenes.set(k,a);return a
}
let poster,sample;
function stagePortrait(p,sticker,source){
 const s=Math.min(535/sticker.w,506/sticker.h);
 const tall=sticker.h>sticker.w*1.2;
 const paper={...poster,type:'cut',x:405,y:492,w:663,h:462,r:-4,exampleBase:true};
 Object.assign(sticker,{w:sticker.w*s,h:sticker.h*s,x:tall?285:402,y:542,r:2});
 const start=[paper,J.deco('checks',470,258,224,1,{exampleBase:true})];
 if(tall)start.push(J.deco('stars',138,330,100,-10,{exampleBase:true}),J.deco('boat',626,679,195,-5,{exampleBase:true}));
 p.items.unshift(...start);
 const ticket=p.items.find(i=>i.kind==='ticket'&&i.auto);
 if(ticket)Object.assign(ticket,{x:361,y:850,w:453,h:155,r:4});
 const flower=p.items.find(i=>i.kind==='flower'&&i.auto);
 if(flower)Object.assign(flower,{x:657,y:851,w:129,h:181});
 if(source)sticker.demoCut=true;else sticker.personal=true;
 p.items.push(sticker)
}
async function example(){
 const [travel,selfie,back]=await Promise.all([J.load(media('travel')),J.load(media('selfie')),landscape('sea')]);
 poster=back;sample={src:media('sailor'),w:428,h:664};
 const train=media('train');
 const p=J.page();p.demo=true;p.theme=3;p.title='海边的那一天';p.date='2026-08-16';
 const note=p.items.find(i=>i.primary);note.text='还记得那天的海风吗？\n下次，还要一起去看海。';
 p.items.find(i=>i.kind==='ticket').text='海岸慢车';
 p.items.push(makePhoto({src:travel.src,w:1024,h:768}),makePhoto({src:train,w:1024,h:768},'去看海的路上'),makePhoto({src:selfie.src,w:1024,h:768}));
 J.layout(p);
 p.items.splice(p.items.findIndex(i=>i.type==='photo'),1);

 stagePortrait(p,{...sample,type:'cut'},true);
 // Leave the illustrated coastline visible when the cut-out rises.
 const traveller=p.items.find(i=>i.demoCut);
 Object.assign(traveller,{w:259,h:402,x:239,y:528,r:-3});
 const boat=p.items.find(i=>i.kind==='boat');
 Object.assign(boat,{w:143,h:115,x:640,y:667});
 const swallow=p.items.find(i=>i.kind==='swallow');
 if(swallow)Object.assign(swallow,{x:1470,y:157,w:101,h:99,r:-11});
 const photos=p.items.filter(i=>i.type==='photo');
 Object.assign(photos[0],{x:1128,y:221,w:476,h:310,r:4});
 Object.assign(photos[1],{x:1324,y:556,w:397,h:296,r:-5});
 Object.assign(p.items.find(i=>i.primary),{x:1072,y:840,w:462,h:231,r:-4});
 const heart=p.items.find(i=>i.kind==='heart');
 if(heart)Object.assign(heart,{x:1030,y:450,w:62,h:56});
 // Loose scraps share the same drag, undo and export path as a user's stickers.
 const scraps=await Promise.all([
  ['手冲咖啡',960,573,138,-7,1],
  ['海风船票',1422,346,226,-9,0],
  ['海盐长蝴蝶结',128,282,120,-15,1],
  ['海边小记',953,93,223,-9,1],

 ].map(async ([name,x,y,w,r,front])=>{
  try{
   const asset=window.TIN.find(v=>v.name===name),pic=await Cabinet.mount(asset);
   const i={type:'cut',builtin:true,paper:true,asset:asset.id,name,src:pic.src,w,h:w*pic.h/pic.w,x,y,r,edgeScrap:true,under:!front};
   if(asset.id==='coast-6')i.exampleBase=true;
   bound(i);return {i,front}
  }catch{return null}
 }));
 for(const el of scraps)if(el)p.items[el.front?'push':'unshift'](el.i);
 album.pages=[p];album.packaging={mode:'book',cover:3,envelope:3};
 seaside=structuredClone(album);await J.ready([p]);refresh()
}
// Only a completely untouched starter may be converted on its first upload.
function untouched(p){
 const template=seaside?.pages[0];
 if(!p.demo||!template||p.sheet||p.titleEdited||p.paperId||p.items.length!==template.items.length)return false;
 if(['theme','layout','title','date'].some(k=>p[k]!==template[k]))return false;
 return p.items.every((i,n)=>{
  const ref=template.items[n];
  return Object.keys(i).every(k=>i[k]===ref[k])&&Object.keys(ref).every(k=>i[k]===ref[k])
 })
}
async function addImages(files,replace=null){
 if(!files.length||working)return;
 busy('整理照片…');const loaded=[],errors=[];
 try{
  for(const file of files){try{const a=await IO.photo(file);await J.load(a.src);loaded.push(a)}catch(e){errors.push(e.message)}}
  if(!loaded.length)throw Error(errors[0]||'没有找到照片。');
  const start=at;
  change(()=>{
   if(replace){
    Object.assign(replace,{userPhoto:true,place:'',detail:'',lat:null,lng:null});
    Object.assign(replace,{src:loaded[0].src,w0:loaded[0].w,h0:loaded[0].h,fitPhoto:true,zoom:1,fx:.5,fy:.5});J.fitPhoto(replace);selected=replace;return
   }
   let p=page();
   if(sideKey){
    for(const a of loaded)J.appendPhoto(p,{...makePhoto(a),fitPhoto:true},W,H,true);
    selected=p.items.at(-1);return
   }
   let first=untouched(p);
   if(first){
    const personal=p.items.some(i=>i.personal);
    p.items=p.items.filter(i=>(i.type!=='photo'||i.userPhoto)&&!i.demoCut&&(personal||!i.exampleBase));p.demo=false;
    if(!p.titleEdited&&p.title==='海边的那一天')p.title='我们的这一天';
    if(!p.titleEdited&&p.date==='2026-08-16')p.date=J.today();
    const t=p.items.find(i=>i.kind==='ticket'&&i.auto);if(t?.text==='海岸慢车')t.text='时光纪念券';
    const note=p.items.find(i=>i.primary);if(note?.text==='还记得那天的海风吗？\n下次，还要一起去看海。')note.text='和你在一起的日子，\n值得好好收藏。'
   }
   let pos=0;
   while(pos<loaded.length){
    if(photos(p).length>=photoLimit(p)){
     const next=blankLike(p);next.layout=p.layout;album.pages.splice(++at,0,next);p=next;
     first=false
    }
    const batch=loaded.slice(pos,pos+photoLimit(p)-photos(p).length);
    if(first||(p.firstLayout&&!p.items.length&&p.plain&&!p.sheet)){
     for(const a of batch)p.items.push({...makePhoto(a),fitPhoto:true,userPhoto:true});
     arrange(p);
    }else{
     for(const a of batch)J.appendPhoto(p,{...makePhoto(a),fitPhoto:true,userPhoto:true},W,H,false);
     selected=p.items.at(-1)
    }
    pos+=batch.length;first=false
   }
  });
  switchTab('photo');if(at!==start)setZoom(1);
  if(!replace&&!selected&&!errors.length&&photos().length===1)pick(photos()[0]);
  toast((replace?'已换好照片':'已放入 '+loaded.length+' 张照片'+(at>start?'，已自动分页':'，可在「地点与足迹地图」记录故事'))+(errors.length?'。另有 '+errors.length+' 张未读入，'+errors[0]:''))
 }catch(e){toast(e.message)}finally{busy()}
}
$('upload').onclick=()=>$('files').click();
for(const id of ['files','replacement'])$(id).onchange=e=>{const files=Array.from(e.target.files);e.target.value='';addImages(files,id==='replacement'?selected:null)};
for(const n of ['dragover','drop','dragleave'])document.addEventListener(n,e=>{
 if(!e.dataTransfer?.types.includes('Files'))return;
 e.preventDefault();stage.classList.toggle('drop',n==='dragover');
 if(n==='drop'&&$('reader').hidden&&!sheet.open)addImages(Array.from(e.dataTransfer.files))
});
// Only a known catalogue id can be dropped. Photos still use the file path above.
const stickerMime='application/x-shiguang-sticker';
stage.addEventListener('dragover',e=>{
 if(e.dataTransfer.types.includes(stickerMime)){e.preventDefault();e.dataTransfer.dropEffect='copy'}
});
stage.addEventListener('drop',async e=>{
 const tag=Cabinet.db.find(v=>Assets.allowed(v)&&v.id===e.dataTransfer.getData(stickerMime));
 if(!tag||working||gesture)return;
 e.preventDefault();const [x,y]=locate(e);
 if(x<-J.frame.x||y<-J.frame.y||x>W+J.frame.x||y>H+J.frame.y)return;
 try{await applySticker(tag,{x,y})}catch(err){toast(err.message)}
});
// Keep the destination fixed until the image is decoded and committed.
// Avoid flashing the busy overlay for cached stickers.
async function applySticker(tag,point){
 if(working)return;
 const target=page(),editor=$('editor');
 working=true;editor.inert=true;$('save').disabled=true;
 const notice=setTimeout(()=>busy('正在贴上素材…'),250);
 try{
  if(tag.place&&(!point||!['海风来信','雪夜邮局'].includes(tag.name))){
   await tag.place();
   if(point&&target===page()&&selected){Object.assign(selected,point);bound(selected);refresh()}
  }else{
   const v=await Cabinet.mount(tag);
   if(target===page())await placeSticker(v,tag,point)
  }
 }finally{clearTimeout(notice);busy();editor.inert=false;$('save').disabled=false}
}
async function placeSticker(v,tag,point){
 Assets.use(tag.id);const target=page();await J.load(v.src);if(target!==page())return;
 const factor=(tag.paper?319:245)/Math.max(v.w,v.h),i=page().items.length%5;
 const obj={type:'cut',builtin:true,paper:tag.paper,asset:tag.id,name:tag.name,src:v.src,w:v.w*factor,h:v.h*factor,x:905+i*104,y:414+60*(i%3),r:i%2?-6:5,...(sideKey||page().sheet?{x:W*.35+i*22,y:H*.43}:{}),...point};
 bound(obj);insert(obj)
}
function photoLimit(p){return p.items.some(i=>i.scenery&&i.exampleBase)&&!p.demo?Math.max(2,photos(p).length):6}
function arrange(p,n=p.layout){
 reflow(p,false,true);
 const occupied=photos(p).length<=2&&p.items.some(i=>i.scenery&&i.exampleBase);
 if(occupied)p.items.unshift({...makePhoto(sample),placeholder:true});
 J.layout(p,n);for(const i of p.items)if(i.auto||i.primary||i.type==='photo')delete i.otherPose;p.items=p.items.filter(i=>!i.placeholder);
 if(occupied){

  const f=p.items.find(i=>i.kind==='flower'&&i.auto);if(f)Object.assign(f,{x:657,y:851,w:129,h:181})
 }
 p.items.sort((a,b)=>Number(!!(b.scenery||b.under))-Number(!!(a.scenery||a.under)))
}
function relayout(n){if(sideKey)return toast('请在内页使用拼贴排版');change(()=>arrange(page(),n))}
$('shuffle').onclick=()=>relayout((page().layout+1)%3);
function penSample(){
 const cv=$('penSample'),c=cv.getContext('2d'),w=+$('lineSize').value,opacity=+$('penOpacity').value;
 $('lineOut').textContent=w+' px';$('opacityOut').textContent=opacity+'%';
 c.clearRect(0,0,cv.width,cv.height);c.save();c.globalAlpha=opacity/100;
 Brushes.draw(c,Array.from({length:130},(_,i)=>[30+i*3.55,44+16*Math.sin(i/14)]),w,ink,pen);c.restore()
}
$('lineSize').oninput=$('penOpacity').oninput=penSample;
function panels(){
 const mini=[
 [[6,16,34,25,-7],[51,8,30,19,6],[63,26,22,21,-6]],
 [[6,12,33,30,0],[53,7,31,17,0],[53,29,31,17,0]],
 [[6,17,34,23,6],[57,6,27,23,-9],[51,25,26,19,8]]
 ];
 mini.forEach((shapes,n)=>{
  const b=button(['漫游','留白','叠影'][n],()=>relayout(n));b.dataset.layout=n;const s=el('span');
  s.innerHTML='<svg viewBox="0 0 92 54"><rect width="92" height="54" fill="#fffdf4"/><path d="M46 0V54" stroke="#d4cbbb" stroke-width="2"/>'+shapes.map(([x,y,w,h,r],j)=>'<g transform="translate('+x+' '+y+') rotate('+r+' '+w/2+' '+h/2+')"><rect width="'+w+'" height="'+h+'" fill="'+['#6c9891','#98b9b7','#dfa785'][j]+'" stroke="white" stroke-width="2"/></g>').join('')+'<path d="M8 46h16" stroke="#c7a051" stroke-width="3"/></svg>';
  b.prepend(s);$('layouts').append(b)
 });
 for(const [k,[w,h,name]] of Object.entries(J.sizes)){
  const scale=150/Math.max(w,h),g=J.layer(w*scale,h*scale);
  J.bit(g,k,g.canvas.width,g.canvas.height,{date:J.today().replaceAll('-','.')});
  const place=()=>{const width=J.shapes[k]?(k==='dots'?246:Math.min(222,240*w/h)):w;insert(J.deco(k,1020+(page().items.length%4)*55,492+(page().items.length%3)*54,width,-6,k==='ticket'?{text:'时光纪念券'}:{}))};originals.push({place,name,src:g.canvas.toDataURL()})
 }
 const inks=swatches(Brushes.colors,ink,k=>{ink=k;penSample();$('inkTitle').textContent=Brushes.colorNames[Brushes.colors.indexOf(k)]});
 Array.from(inks.children).forEach((b,i)=>{b.title=Brushes.colorNames[i];b.setAttribute('aria-label',b.title)});
 $('colors').replaceWith(Object.assign(inks,{id:'colors'}));$('inkTitle').textContent=Brushes.colorNames[15];
 Brushes.pens.forEach((name,n)=>{
  const b=button(name,()=>{pen=n;penSample();for(const i of $('brushes').children)i.classList.toggle('on',i===b)},n===0?'on':'');
  const c=J.layer(144,46),pts=Array.from({length:90},(_,k)=>[10+k*1.34,23+8*Math.sin(k/15)]);
  Brushes.draw(c,pts,9,['#20514b','#a04035','#ce812d','#275cbf','#232e37','#a16a18'][n],n);b.prepend(c.canvas);$('brushes').append(b)
 });penSample()
}
$('endPen').onclick=()=>switchTab('photo');
// Direct manipulation. Record a single undo step for the whole gesture.
function locate(e){const r=wrap.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]}
function hit(x,y){
 return [...(page().anchors||[]),...page().items].findLast(i=>{const a=i.r*Math.PI/180,c=Math.cos(a),s=Math.sin(a),u=x-i.x,v=y-i.y;
  return Math.abs(u*c+v*s)<=i.w/2&&Math.abs(-u*s+v*c)<=i.h/2+((i.type==='photo'&&i.tape!=='none')?16:0)})
}
function start(e){
 finishTurn?.();
 if(e.target.closest('#mirror,#removeItem,#editNote'))return;
 if(working||gesture||e.button!==0||!e.isPrimary)return;
 const [x,y]=locate(e),mode=e.target.closest('#spin')?'spin':e.target.closest('#resize')?'resize':tab==='pen'?'pen':'move';
 if(mode==='pen'&&(x<25||x>W-25||y<25||y>H-25))return;
 let i=selected;
 if(mode==='move'){
  i=hit(x,y);pick(i);
  if(!i){
   const side=x<139?-1:x>W-139?1:0;
   if(!sideKey&&side&&album.pages[at+side]){
    e.preventDefault();wrap.setPointerCapture(e.pointerId);gesture={id:e.pointerId,mode:'page',x,y,side};return
   }
   if(!sideKey&&x<(page().sheet?960:730)&&x>46&&y>32&&y<226)titleEditor();return
  }
 }
 e.preventDefault();wrap.setPointerCapture(e.pointerId);
 gesture={id:e.pointerId,mode,x,y,i,origin:i&&{...i},pts:[[x,y]],moved:false};
 if(mode==='pen'){gesture.base=J.layer(art.width,art.height);gesture.base.drawImage(art,0,0);gesture.brush=pen;gesture.ink=ink;gesture.opacity=+$('penOpacity').value/100;gesture.line=+$('lineSize').value}
 if(i){gesture.distance=Math.max(1,Math.hypot(x-i.x,y-i.y));gesture.angle=Math.atan2(y-i.y,x-i.x)}
}
wrap.onpointerdown=start;
wrap.onpointermove=e=>{
 const [x,y]=locate(e),g=gesture;
 if(!g){art.style.cursor=tab==='pen'?'crosshair':hit(x,y)?'grab':x>60&&x<610&&y<215?'pointer':'default';return}
 if(g.id!==e.pointerId||g.mode==='page')return;
 const dx=x-g.x,dy=y-g.y,i=g.i,o=g.origin;
 if(!g.moved&&Math.hypot(dx,dy)<4)return;
 if(!g.moved&&g.mode!=='pen')commit();g.moved=true;
 if(g.mode==='pen'){
  const c=art.getContext('2d'),last=g.pts.at(-1),p=[clamp(x,25,W-25),clamp(y,25,H-25)];g.pts.push(p);
  c.clearRect(0,0,art.width,art.height);c.drawImage(g.base.canvas,0,0);c.save();if(!sideKey&&!page().sheet)c.translate(J.frame.x,J.frame.y);c.globalAlpha=g.opacity;Brushes.draw(c,g.pts,g.line,g.ink,g.brush);c.restore();return
 }
 if(i.role)i.adjusted=true;
 if(g.mode==='move'){i.x=o.x+dx;i.y=o.y+dy}
 if(g.mode==='spin')i.r=Math.round(o.r+(Math.atan2(y-o.y,x-o.x)-g.angle)*180/Math.PI);
 if(g.mode==='resize')size(i,o.w,o.h,Math.hypot(x-o.x,y-o.y)/g.distance);
 bound(i);draw()
};
function finishGesture(e){
 const g=gesture;if(!g||g.id!==e.pointerId)return;gesture=null;
 if(g.mode==='page'){
  const [x,y]=locate(e);
  if(e.type==='pointerup'&&((g.x-x)*g.side>Math.max(45,18*W/wrap.clientWidth)&&Math.abs(g.x-x)>Math.abs(g.y-y)||g.y>900&&Math.hypot(g.x-x,g.y-y)<18))go(at+g.side);
  return
 }
 if(g.mode==='pen'&&g.moved){
  const pts=g.pts,xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]),pad=Math.max(14,Math.ceil(g.line*1.7+2)),left=Math.min(...xs)-pad,top=Math.min(...ys)-pad,w=Math.max(...xs)-left+pad,h=Math.max(...ys)-top+pad;
  change(()=>page().items.push({type:'drawing',pts:pts.map(([x,y])=>[(x-left)/w,(y-top)/h]),initial:w,x:left+w/2,y:top+h/2,w,h,r:0,line:g.line,opacity:g.opacity,color:g.ink,brush:g.brush}));return
 }
 if(g.moved){refresh();return}
 if(g.mode==='move'&&e.type==='pointerup'){
  const now=Date.now();if(lastTap&&lastTap.i===g.i&&now-lastTap.time<430){edit(g.i);lastTap=null}else lastTap={time:now,i:g.i}
 }
}
wrap.onpointerup=wrap.onpointercancel=wrap.onlostpointercapture=finishGesture;
// Share the same picker between the spread heading, captions and movable slips.
function typePicker(input,id,choose){
 const box=el('div','fontPicker');
 const apply=key=>{input.style.fontFamily=Lettering.family(key);choose(key)};
 input.style.fontFamily=Lettering.family(id);
 Lettering.mount(box,id||'',apply,()=>input.value);
 return box
}
function inkPicker(input,current,choose){
 const box=el('div','inkPalette'),head=el('div','inkHead'),grid=el('div','inkGrid');
 const name=el('output'),custom=el('input'),label=el('label','inkCustom','自选');
 const reset=button('默认',()=>update(undefined),'inkReset');
 custom.type='color';custom.setAttribute('aria-label','自选字色');label.append(custom);
 head.append(el('span','','字色'),name,reset,label);box.append(head,grid);
 grid.setAttribute('role','group');grid.setAttribute('aria-label','文字颜色');
 for(const [title,value] of textInks){
  const dot=button('',()=>update(value),'',null,title);
  dot.dataset.ink=value;dot.style.setProperty('--ink',value);grid.append(dot)
 }
 function update(value,notify=true){
  const hex=/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():'';
  for(const dot of grid.children)dot.setAttribute('aria-pressed',String(dot.dataset.ink===hex));
  reset.setAttribute('aria-pressed',String(!value));
  name.textContent=textInks.find(([,v])=>v===hex)?.[0]||(hex|| (value?'原色':'默认'));
  custom.value=hex||'#184f49';
  // Keep pale inks legible while typing. The proof retains the actual paper.
  const [r,g,b]=custom.value.slice(1).match(/../g).map(v=>parseInt(v,16));
  input.style.color=hex;
  input.style.backgroundColor=hex&&.213*r+.715*g+.072*b>133?'#23302f':'';
  if(notify)choose(value)
 }
 custom.oninput=()=>update(custom.value);update(current,false);return box
}
function notePicker(draft,apply,quick=false){
 const grid=el('div','notePicker');
 [6,7,8,0,1,2,3,4,5].forEach(n=>{const label=Papery.notes[n];
  const b=button(label,()=>{pick++;if(!quick&&(draft.memoId||(draft.noteStyle>=6)!==(n>=6)))draft.h=draft.w*(n>=6 ? .235 : 260/483);delete draft.memoId;draft.noteStyle=n;for(const t of grid.children)t.setAttribute('aria-pressed',String(t===b));apply(n)},'',null,label);
  const ctx=J.layer(520,304);ctx.translate(18,n>=6?96:30);
  Papery.note(ctx,{noteStyle:n,w:480,h:n>=6?112:248,text:'',face:J.font},J.palettes[page().theme],J.noteKit);
  b.prepend(ctx.canvas);if(quick)b.dataset.quickNote=n;else {b.dataset.noteStyle=n;b.setAttribute('aria-pressed',String(!draft.memoId&&n===(draft.noteStyle||0)))}grid.append(b)
 });
 let pick=0;
 for(const id of Edition.memos.keys()){
  const asset=Assets.get(id),b=button('',async()=>{
   if(quick)return newMemo(id);
   const seq=++pick;
   try{
    await Edition.load(id);
    if(seq!==pick||!grid.isConnected)return;
    draft.memoId=id;draft.noteStyle=0;draft.h=draft.w*asset.height/asset.width;
    for(const n of grid.children)n.setAttribute('aria-pressed',String(n===b));apply(0)
   }catch{toast('便签加载失败，请重试')}
  },'',null,asset.name);
  b.dataset.memo=id;b.setAttribute('aria-pressed',String(id===draft.memoId));
  const im=new Image();im.loading='lazy';im.alt=asset.name;im.src=asset.thumb||asset.src;b.append(im);grid.append(b)
 }
 return grid
}
async function newMemo(id){
 const original=page(),asset=Assets.get(id);
 try{await Edition.load(id)}catch{return toast('便签加载失败，请重试')}
 if(original!==page())return;
 Assets.use(id);writeEditor({type:'note',noteStyle:0,memoId:id,x:W*.55,y:H*.48,w:420,h:420*asset.height/asset.width,r:0,text:''},true)
}
// Values are artwork pixels; the slider and number field only change the draft.
function fontControl(value,max,apply){
 const bar=el('div','typeSize'),range=el('input'),number=el('input');
 range.type='range';number.type='number';number.inputMode='numeric';
 for(const input of [range,number]){
  input.min='8';input.max=String(max);input.step='1';input.value=String(clamp(Math.round(value),8,max))
 }
 range.setAttribute('aria-label','字号');number.setAttribute('aria-label','输入字号');
 range.oninput=()=>{number.value=range.value;apply(+number.value)};
 number.oninput=()=>{if(number.value&&number.validity.valid){range.value=number.value;apply(+range.value)}};
 number.onchange=()=>{
  if(!number.value){number.value=range.value;return}
  range.value=String(clamp(Math.round(+number.value),8,max));range.oninput()
 };
 bar.append(el('span','','字号'),range,number,el('span','','px'));
 return bar
}
function titleEditor(preselect){
 const forced=typeof preselect==='string'?preselect:'';
 if(isCover()){
  const i=page().items.find(v=>v.role);if(i)return writeEditor(i,false,forced);
  return writeEditor({...Wrapping.layout(album.packaging,album.pages[0].theme).title,text:''},true,forced)
 }
 if(isMap()){const h=page().anchors?.find(i=>i.role==='mapTitle');return h?writeEditor(h):viewAtlas()}
 const a=field('本页标题',page().title,Edition.titles.size?48:16),d=field('纪念日',page().date,null,0,'date');
 let {titleFont,titleSize,titleColor,titlePaper}=page();
 const original=page(),colors={},toneRow=el('div','titleInks'),headers=el('div','headerFields');
 const greeting=field('页眉小字',original.salutation??(original.sheet?(titlePaper?'Dear you':''):Edition.box(original)&&!titlePaper?'':'Dear diary'),32);
 greeting.input.id='headerText';greeting.input.placeholder='留空可隐藏';
 headers.append(d.box,greeting.box);
 const inkControls=[
  ['salutationColor','页眉','#28483e'],['dateColor','日期','#ae5937'],
  ['lineColor','下划线','#f3bc55'],['stampColor','印章','#ac422d']
 ];
 const inputs={};
 for(const [prop,name,initial] of inkControls){
  const label=el('label','',name),color=el('input');
  color.type='color';color.value=original[prop]||initial;color.id=prop;
  color.oninput=()=>{colors[prop]=color.value;if(prop==='salutationColor')greeting.input.style.color=color.value};
  inputs[prop]=color;label.append(color);toneRow.append(label)
 }
 toneRow.append(button('恢复配色',()=>{for(const [prop,,initial] of inkControls){inputs[prop].value=initial;colors[prop]=undefined}greeting.input.style.color=''}));
 const syncHeading=()=>{
  const sheetOnly=original.sheet&&!titlePaper;
  greeting.box.hidden=sheetOnly;headers.style.gridTemplateColumns=sheetOnly?'1fr':'';
  inputs.salutationColor.parentElement.style.display=sheetOnly?'none':'';
  inputs.lineColor.parentElement.style.display=original.sheet||titlePaper||Edition.box({...original,titlePaper})?'none':'';
  inputs.stampColor.parentElement.style.display=original.items.some(i=>i.kind==='stamp')?'':'none'
 };
 syncHeading();
 titlePaper=forced||titlePaper;syncHeading();
 const labels=Edition.titles.size?[Edition.picker(titlePaper,id=>{titlePaper=id;syncHeading()})]:[];
 const ink=inkPicker(a.input,titleColor,value=>titleColor=value);
 const faces=typePicker(a.input,titleFont,id=>titleFont=id);
 const size=fontControl(titleSize||(page().sheet?59:71),86,n=>{titleSize=n;a.input.style.fontSize=clamp(n*.45,16,38)+'px'});
 modal('标题和日期',a.box,headers,toneRow,...labels,size,ink,faces,actions(()=>{
  if(labels[0]?.hasAttribute('aria-busy'))return toast('标题纸正在载入');
  if(!a.val||!d.val)return toast('请写下标题并选择日期');
  change(()=>{page().plain=false;page().titlePaper=titlePaper;page().title=a.val;page().date=d.val;page().titleFont=titleFont;page().titleSize=titleSize;page().titleColor=titleColor;Object.assign(page(),colors);if(!greeting.box.hidden)page().salutation=greeting.val;page().titleEdited=true});close()
 }));a.input.select()
}
$('rename').onclick=$('editPage').onclick=titleEditor;
function writeEditor(i,add=false,forced=''){
 const ticket=i.kind==='ticket',note=i.type==='note',a=field(ticket?'票根标题':note?'便签内容':'文字',i.text,ticket?8:note?64:i.role?(Edition.titles.size?48:32):36,ticket?0:3);
 const opts=[],draft={...i};
 const proof=el('canvas','typeProof');
 const preview=()=>{
  if(draft.titlePaper&&draft.role==='coverTitle'){const v=Edition.titles.get(draft.titlePaper);if(v)draft.h=draft.w*v.canvas.height/v.canvas.width}else if(!ticket&&!note&&draft.size&&draft.size!==i.size){
   // Free text gets room to grow; fixed stationery keeps its footprint.
   const face=draft.fontId?Lettering.family(draft.fontId):draft.face||J.font;
   const c=proof.getContext('2d');
   c.font=(draft.bold?'650 ':'400 ')+draft.size+'px '+face;
   const rows=J.lines(c,a.val||'文字',draft.w).length;
   draft.h=Math.max(i.h,Math.min(H*.84,Math.ceil(rows*draft.size*1.37)))
  }else if(!note)draft.h=i.h;
  const pad=26,s=Math.min(850/(draft.w+pad*2),275/(draft.h+pad*2));
  proof.width=Math.ceil((draft.w+pad*2)*s);proof.height=Math.ceil((draft.h+pad*2)*s);
  proof.style.background=J.palettes[page().theme][1];
  const c=proof.getContext('2d');c.scale(s,s);
  J.item(c,{...draft,text:a.val||'写下想说的话',x:pad+draft.w/2,y:pad+draft.h/2,r:0},page())
 };
 if(i.role==='coverTitle'&&Edition.titles.size){
  const select=id=>{
   draft.titlePaper=id;
   const spec=Edition.titles.get(id);
   if(spec){
    draft.plate=null;
    const cfg=spec.cover,env=letterMode(),special=Edition.covers.has(album.packaging.coverId);
    const width=env?420:cfg.width;
    draft.w=width;draft.h=width*spec.canvas.height/spec.canvas.width;
    if(!env&&!special&&!i.adjusted){draft.x=cfg.centerX;draft.y=cfg.centerY}
   }else Object.assign(draft,{w:i.w,h:i.h,plate:i.plate})
  };
  if(forced)select(forced);
  opts.push(Edition.picker(draft.titlePaper,select,preview))
 }
 const initial=draft.size||(ticket?i.w*42/440:note?i.w*(i.noteStyle>=6 ? .064 : .07):i.h*.6);
 const max=ticket?Math.max(8,Math.floor(i.w*60/440)):note?112:160;
 const sizeBar=fontControl(initial,max,n=>{draft.size=n;preview()});
 const key=note?'ink':'color';
 const ink=inkPicker(a.input,draft[key],value=>{
  draft[key]=value;
  if(i.type==='text'){
   draft.literalInk=!!value;
   if(!value&&i.role==='coverTitle')draft.color=Wrapping.layout(album.packaging,album.pages[0].theme).title.color;
   if(!value&&i.role==='mapTitle')draft.color='#214942'
  }
  preview()
 });
 opts.push(sizeBar,proof,ink);
 a.input.addEventListener('input',preview);
 preview();
 if(note){
  const palette=J.palettes[page().theme],paperColors=el('div');
  const recolor=()=>{paperColors.hidden=!!draft.memoId;const current=Papery.noteColor(draft,palette);paperColors.replaceChildren(swatches([...new Set([current,'#fae3a5','#f9c4bc','#c3dfc5','#c5deea','#fff8ed','#f2dcff'])],current,v=>{draft.color=v;preview()}));preview()};
  const grid=notePicker(draft,()=>{draft.color=undefined;recolor()});
  opts.push(grid);recolor();opts.push(paperColors);paperColors.className='toneRow';paperColors.dataset.label='纸色'
 }
 opts.push(typePicker(a.input,i.fontId,id=>{draft.fontId=id;draft.face=undefined;preview()}));
 modal(ticket?'纪念票根':note?'写张便签':'写一行字',a.box,...opts,actions(()=>{
  if(body.querySelector('.titlePapers[aria-busy]'))return toast('标题纸正在载入');
  if(!a.val&&i.role==='coverTitle'){
   if(!add)change(()=>{page().noTitle=true;page().items=page().items.filter(v=>v!==i);album.packaging={...album.packaging,[coverKind()+'Title']:''}});
   close();return
  }
  if(!a.val)return toast('先写点什么吧');
  if(draft.size!==i.size&&draft.otherPose){
   draft.otherPose={...draft.otherPose,size:draft.size*draft.otherPose.w/draft.w}
  }
  if(draft.h!==i.h)bound(draft);
  draft.text=a.val;if(add&&i.role==='coverTitle')change(()=>{page().noTitle=false;album.packaging={...album.packaging,[coverKind()+'Title']:a.val};draft.adjusted=true;page().items.unshift(draft)});else if(add)insert(draft);else change(()=>{if(i.role==='coverTitle'){album.packaging={...album.packaging,[coverKind()+'Title']:a.val};draft.adjusted=true}Object.assign(i,draft)},true);close()
 }));a.input.focus()
}
function newSlip(noteStyle){Assets.use('note-'+noteStyle);writeEditor({type:'note',noteStyle,x:W*.61,y:H*.45,w:483,h:noteStyle>=6?114:260,r:noteStyle>=6?0:4,text:''},true)}
function slipShelf(){
 const box=$('slips');if(box.dataset.theme===String(page().theme))return;
 box.dataset.theme=page().theme;box.replaceChildren(el('h3','','便签纸'),notePicker({},newSlip,true))
}
$('addNote').onclick=()=>newSlip(6);
$('addText').onclick=()=>writeEditor({type:'text',x:473,y:528,w:532,h:134,size:53,r:-4,text:'',color:'#184f49'},true);
function photoEditor(i){
 const v={...i},canvas=J.layer(635,393).canvas;canvas.id='cropView';const c=canvas.getContext('2d');
 const a=field('照片下的小字',i.caption,20);
 const preview=()=>{
  const d=J.photoRect(v),s=Math.min(635/d.w,393/d.h);canvas.width=Math.max(1,Math.round(d.w*s));canvas.height=Math.max(1,Math.round(d.h*s));
  const mock={...v,x:v.w/2-d.x,y:v.h/2-d.y,r:0,tape:'none'};
  c.save();c.scale(s,s);J.paintPhoto(c,mock,page().theme);c.restore()
 };
 const opts=el('div','grid');
 const faces=typePicker(a.input,i.fontId,id=>{v.fontId=id;preview()});
 function toggle(label,key,values){
  const select=el('select');select.setAttribute('aria-label',label);
  for(const [k,t] of Object.entries(values)){const opt=el('option','',t);opt.value=k;select.append(opt)}
  select.value=v[key];select.onchange=()=>{v[key]=select.value;preview()};opts.append(select)
 }
 toggle('胶带','tape',{tape:'牛皮纸胶带',checks:'格纹胶带',none:'无胶带'});toggle('相框','frame',{white:'白边相纸',bare:'无边相纸'});
 const sliders=el('div');sliders.style.display='grid';sliders.style.gap='7px';
 for(const [n,k] of [['放大','zoom'],['左右','fx'],['上下','fy']])sliders.append(slider(n,k==='zoom'?100:0,k==='zoom'?300:100,Math.round(v[k]*100),t=>{v[k]=t/100;preview()}));
 a.input.oninput=()=>{v.caption=a.val;preview()};
 let drag;canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,v.fx,v.fy]};
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 canvas.onpointermove=e=>{
  if(!drag)return;v.fx=clamp(drag[2]-(v.mirror?-1:1)*(e.clientX-drag[0])/canvas.clientWidth*1.55,0,1);v.fy=clamp(drag[3]-(e.clientY-drag[1])/canvas.clientHeight*1.55,0,1);
  [v.fx,v.fy].forEach((value,j)=>{const row=sliders.children[j+1];row.querySelector('input').value=Math.round(value*100);row.querySelector('output').value=Math.round(value*100)+'%'});preview()
 };
 const caption=fontControl(v.captionSize||Math.min(32,v.w*.069),64,n=>{v.captionSize=n;preview()});
 const ink=inkPicker(a.input,v.captionColor,value=>{v.captionColor=value;preview()});
 modal('编辑照片',canvas,fine('放大并拖动照片即可裁剪，回到 100% 查看全图。'),sliders,a.box,caption,ink,faces,opts,actions(()=>{change(()=>Object.assign(i,v,{caption:a.val,customTape:true}),true);close()}));preview()
}
function blankLike(p){return {...blank(0,p.theme),titlePaper:p.titlePaper,editionInk:p.editionInk,paperId:p.paperId,sheet:!!p.sheet,otherStock:p.otherStock&&{...p.otherStock}}}
function newPage(){
 const p=blankLike(album.pages.at(-1));
 change(()=>{sideKey='';at=album.pages.length;album.pages.push(p)});
 switchTab('photo');setZoom(1)
}
$('newPage').onclick=newPage;
function deletePage(n){
 const last=album.pages.length===1,p=album.pages[n];
 if(!p)return;
 const title=last?'清空最后一页？':'删除第 '+(n+1)+' 页？';
 const hint=last?'这份作品需要保留一页。「'+p.title+'」会换成一张空白纸，配乐、书信和包装会保留。':'将删除「'+p.title+'」和这页关联的足迹。其他页面不受影响。';
 modal(title,thumb(pageThumb(p,n),p.title),fine(hint+' 之后可以撤销。'),actions(()=>{
  close();change(()=>{
   if(last)album.pages[0]=blankLike(p);
   else {album.pages.splice(n,1);at=Math.min(at-(at>n?1:0),album.pages.length-1)}
   if(!locations().length)album.includeMap=false;
  });setZoom(1);toast(last?'本页已清空，可撤销。':'已删除第 '+(n+1)+' 页，可撤销。')
 },last?'清空本页':'删除本页','main purge'));
 body.querySelector('img').className='pageProof'
}
$('deletePage').onclick=()=>isMap()?ask('移除足迹地图？','保留内页照片的地点记录和地图装饰，可重新勾选。',()=>change(()=>{album.includeMap=false;openInner()})):deletePage(at);
function manage(){
 modal('管理内页');album.pages.forEach((p,n)=>{
  const row=el('div','row'),open=button('',()=>{close();go(n)},'row grow'+(n===at?' current':''));open.append(thumb(pageThumb(p,n),''),el('b','',(n+1)+'. '+p.title));
  const swap=k=>()=>{change(()=>{album.pages.splice(n,1);album.pages.splice(n+k,0,p);at=n+k});manage()};
  const up=button('',swap(-1),'','up','向前移动'),down=button('',swap(1),'','lower','向后移动');
  up.disabled=!n;down.disabled=n===album.pages.length-1;
  const del=button('',()=>deletePage(n),'danger','trash',album.pages.length>1?'删除这一页':'清空本页');
  row.append(open,up,down,del);body.append(row)
 });
 body.append(button('添加一页',()=>{close();newPage()},'bordered','plus'))
}
$('pages').onclick=manage;
let trackAudio;
function stopUpload(){if(trackAudio){trackAudio.onended=null;trackAudio.pause();trackAudio.removeAttribute('src');trackAudio.load();trackAudio=null}}
function songName(){return album.song==='mp3'?album.upload?.name||'我的音乐':songs[album.song]||'静音'}
function audition(k,onend){
 stopUpload();
 const file=k==='mp3'?album.upload:Music.catalog[k];if(!Music.valid(file?.data))return Promise.reject(Error('请重新选择 MP3'));
 trackAudio=new Audio(file.data);trackAudio.volume=.55;trackAudio.onended=onend;return trackAudio.play()
}
let auditionId='',paused=false,playToken=0;
function reflectMusic(){
 const active=playing&&!paused;
 $('listen').replaceChildren(icon(active&&auditionId===album.song?'stop':'play'));
 $('listen').setAttribute('aria-label',active&&auditionId===album.song?'暂停':'试听配乐');
 for(const b of document.querySelectorAll('[data-audition]')){
  const on=active&&b.dataset.audition===auditionId;
  b.textContent=on?'Ⅱ':'▶';b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',(on?'暂停 ':'试听 ')+b.title)
 }
}
function stop(){playToken++;stopUpload();playing=false;paused=false;auditionId='';reflectMusic()}
async function toggleMusic(id){
 if(id!=='mp3'&&!Object.hasOwn(Music.catalog,id))return;
 const token=++playToken;
 try{
  if(auditionId===id&&playing){
   const result=paused?trackAudio.play():trackAudio.pause();
   paused=!paused;reflectMusic();await result;return
  }
  auditionId=id;playing=true;paused=false;reflectMusic();
  await audition(id,()=>{if(auditionId===id)stop()})
 }catch(e){if(token===playToken){stop();toast('试听失败，请重试')}}
}
DeskMusic.preview=toggleMusic;
$('listen').onclick=()=>toggleMusic(album.song);
$('song').onclick=()=>{
 stop();const list=el('div','tracks');
 const actions=el('div','musicFiles');
 const upload=button(album.upload?'更换 MP3':'上传 MP3',()=>$('mp3').click(),'bordered','upload');
 upload.id='uploadSong';actions.append(upload);
 if(album.upload)actions.append(button('移除',()=>{
  stop();change(()=>{if(album.song==='mp3')album.song='none';delete album.upload});close()
 },'danger','trash','移除上传的配乐'));
 modal('管理配乐',actions,list,fine('仅支持不超过 16 MB 的 MP3。选择不配乐后，音频仍保留在草稿中。'));
 sheet.addEventListener('close',stop,{once:true});
 for(const [k,v] of Object.entries(album.upload?{mp3:album.upload.name,...songs}:songs)){
  const row=el('div','musicRow'),choose=button(v,()=>{stop();change(()=>album.song=k);Assets.use('track-'+k);close()},k===album.song?'on':'');
  choose.dataset.track=k;row.append(choose);
  if(k!=='none'){const b=button('▶',()=>toggleMusic(k),'audition',null,v);b.dataset.audition=k;row.append(b)}
  list.append(row)
 }
 reflectMusic()
};
$('mp3').onchange=async e=>{
 const f=e.target.files[0],btn=$('uploadSong');e.target.value='';
 if(!f||!btn||btn.disabled)return;
 btn.disabled=true;btn.textContent='正在读取…';
 try{
  const upload=await Music.read(f);
  if(!sheet.open||!btn.isConnected)return;
  change(()=>{album.upload=upload;album.song='mp3'});
  close();toast('已选用《'+songName()+'》，点击播放试听。')
 }catch(err){
  if(!sheet.open||!btn.isConnected)return;
  btn.disabled=false;btn.textContent='重新选择 MP3';toast(err.message||'音频读取失败，请重试。')
 }
};
async function save(){
 if(working||bindingJob)return;busy('保存中…');
 const id=savedId||crypto.randomUUID(),record={id,title:Wrapping.displayTitle(album.packaging,album.pages[0].title),thumb:pageThumb(album.pages[0],0),at:Date.now(),data:snapshot().album};
 try{await IO.save(record);savedId=id;dirty=false;refresh();toast('已保存到这台设备的当前浏览器')}catch(e){toast(e.message)}finally{busy()}
}
$('save').onclick=save;
function reset(next,id){
 if(next.song==='mp3'?!Music.valid(next.upload?.data):!Object.hasOwn(Music.catalog,next.song))next.song='none';
 stop();supplier=null;history=[];future=[];album=next;sideKey="";mapIndex=0;at=0;savedId=id;dirty=false;selected=null;switchTab('photo');setZoom(1);refresh(true)
}
async function library(){
 modal('我的画匣',button('新建作品',()=>checkLeave(()=>{close();reset({pages:[blank(0)],packaging:{mode:'book'},to:'',from:'',message:'',song:'none'},null)}),'main','plus'),
  button('从模板新建作品',templateLibrary,'bordered','pages'),
  fine('草稿保存在当前浏览器。清理浏览器数据前，请先备份作品。'));
 try{
  if(sender)body.append(button('我发出的礼物 · 管理分享链接',sender.manage,'bordered','share'));
  const list=await IO.list();if(!sheet.open||$('sheetTitle').textContent!=='我的画匣')return;
  if(!list.length)body.append(fine('还没有草稿。点「保存草稿」就能回来接着做。'));
  for(const r of list){
   const row=el('div','row'),open=button('',()=>checkLeave(async()=>{
    close();busy('读取草稿…');try{const data=(await IO.read(r.id))?.data;if(!data)throw Error('这份草稿已移除');await Promise.all([J.ready(allPages(data)),Wrapping.prepare(data.packaging)]);reset(data,r.id)}catch(e){toast(e.message)}finally{busy()}
   }),'row grow');
   const t=el('span','grow');t.append(el('b','',r.title),el('small','',new Date(r.at).toLocaleString('zh-CN')));
   open.append(thumb(r.thumb,''),t);
   const del=button('',()=>ask('删除草稿？','「'+r.title+'」将从本机移除，删除后无法恢复。',async()=>{
    try{await IO.remove(r.id);if(savedId===r.id){savedId=null;dirty=true;refresh()}library()}catch(e){toast(e.message)}
   }),'danger','trash','删除草稿');row.append(open,del);body.append(row)
  }
 }catch(e){body.append(fine(e.message))}
}
$('library').onclick=library;
function clearExample(){
 const p=page();if(!p.demo)return;
 p.demo=false;p.items=p.items.filter(i=>i.type!=='photo'&&!i.demoCut&&!i.exampleBase);
 if(!p.titleEdited){p.title='我们的这一天';p.date=J.today()}
 const ticket=p.items.find(i=>i.kind==='ticket'&&i.auto);if(ticket)ticket.text='时光纪念券';
 const note=p.items.find(i=>i.primary);if(note?.text.includes('那天的海风'))note.text='和你在一起的日子，\n值得好好收藏。'
}
function pasteCut(item,original,fromFile=false,replacePerson=false){
 const p=page(),replacing=original&&p.items.includes(original);
 const primary=!sideKey&&fromFile&&!replacing&&untouched(p);
 const width=item.w||item.w0,height=item.h||item.h0;
 const s=Math.min((primary?547:394)/width,(primary?520:422)/height);
 const a={type:'cut',mirror:!!(replacing?original.mirror:item.mirror),paper:item.paper,src:item.src,asset:item.asset,name:item.name,scenery:!!item.scenery,builtin:!!item.builtin,w:width*s,h:height*s,x:primary?402:1150,y:primary?490:483,r:-4};
 if(sideKey||page().sheet){a.x=W/2;a.y=H/2}
 if(replacing){
  for(const k of (replacePerson?[]:['place','detail','lat','lng','personal']))if(original[k]!=null)a[k]=original[k];
  if(original.demoCut&&!replacePerson)a.demoCut=true;
  if(replacePerson)a.personal=true;
  const m=replacePerson?Math.min(535/width,506/height):Math.min(original.w/width,original.h/height);
  Object.assign(a,{x:replacePerson&&height<1.2*width?402:original.x,y:original.y,w:width*m,h:height*m,r:original.r})}
 change(()=>{
  if(primary){clearExample();reflow(p,false,true);J.layout(p);p.items=p.items.filter(i=>i.kind!=='boat'||!i.auto)}
  if(replacing)p.items.splice(p.items.indexOf(original),1,a);
  else if(primary)stagePortrait(p,a);
  else p.items.push(a);
  selected=a;
  if(!item.builtin){album.cuts=album.cuts||[];if(!album.cuts.some(i=>i.src===item.src))album.cuts.push({src:item.src,w:width,h:height})}
 });
 switchTab('sticker');toast('已贴到作品上，拖动调整位置')
}
const cutHashes=new WeakMap();
function myCuts(){
 const a=$('mine');a.replaceChildren();
 const mine=album.cuts||[],shown=new Set(mine.map(v=>v.src));
 for(const v of [...mine,...Favorites.photos().filter(x=>!shown.has(x.src))]){
  const card=el('article','myCut'),b=button('',async()=>{await J.load(v.src);pasteCut(v)},'',null,'再贴一张');
  b.append(thumb(v.src,'剪贴'));
  const star=button('☆',null,'cutCorner cutStar'),del=button('×',null,'cutCorner cutDel');
  del.title='删除照片贴纸';del.setAttribute('aria-label',del.title);
  star.disabled=true;card.append(b,del,star);a.append(card);
  const remove=()=>{if(album.cuts?.some(x=>x.src===v.src))change(()=>{album.cuts=album.cuts.filter(x=>x.src!==v.src)})};
  del.onclick=()=>ask('删除照片贴纸？','仅从当前作品的贴纸栏移除，已贴好的图案不受影响。',remove);
  if(!cutHashes.has(v))cutHashes.set(v,v.id?Promise.resolve(v.id):Favorites.identify(v).then(r=>r.id));
  cutHashes.get(v).then(id=>{
   if(!card.isConnected)return;
   const saved=Favorites.ids().includes(id);
   star.disabled=false;star.textContent=saved?'★':'☆';star.setAttribute('aria-pressed',String(saved));
   star.title=saved?'取消收藏':'收藏照片贴纸';star.setAttribute('aria-label',star.title);
   star.onclick=()=>{const save=()=>Favorites.toggle(id,v);
    if(saved)save();else ask('收藏这张照片贴纸？','登录后会把剪好的贴纸同步到账号，供其他设备使用。未登录时只收藏在本机。',save)};
   if(saved)del.onclick=()=>ask('删除照片贴纸？','同时取消收藏并从当前贴纸栏移除。已贴好的图案和其他作品不受影响。',async()=>{if(await Favorites.toggle(id,v,true))remove()})
  }).catch(()=>{star.title='请使用 HTTPS 网站收藏 PNG 贴纸'})
 }
}
window.addEventListener('favoriteschange',myCuts);
$('refreshStars').onclick=()=>Favorites.sync(true);
function cut(src,original=null,fromFile=false,replacePerson=false){
 modal('剪成贴纸');
 Cutout.open(body,src,async v=>{try{await Promise.all([J.load(v.src),J.load(poster.src)]);close();pasteCut(v,original,fromFile,replacePerson)}catch(e){toast(e.message)}},close)
}
function chooseCut(){
 if(selected?.type==='photo'){cut(selected.src,selected);return}
 const a=el('div','grid');a.id='choice';
 if(page().items.some(i=>i.demoCut)){
  const b=button('',()=>cut(media('travel'),page().items.find(i=>i.demoCut)),'',null,'试剪水手插画');b.append(thumb(media('travel'),'海边水手插画'));a.append(b)
 }
 for(const i of photos()){
  const b=button('',()=>cut(i.src,i),'',null,'剪这张照片');b.append(thumb(i.src,''));a.append(b)
 }
 modal('选一张照片',button('上传照片剪贴',()=>$('cutter').click(),'main','upload'),fine(untouched(page())?'上传后只放入剪好的贴纸，替换示例照片。也可以选一张示例试剪。':'新上传的照片只保留剪出的部分。选本页照片剪贴会替换原图，可以撤销。'),a)
}
$('cut').onclick=chooseCut;
$('person').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!selected)return;try{const a=await IO.photo(f);cut(a.src,selected,false,true)}catch(err){toast(err.message)}};
$('cutter').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const a=await IO.photo(f);cut(a.src,null,true)}catch(err){toast(err.message)}};
function chooseScene(i){
 const grid=el('div','grid');modal('换一张底画',grid);
 for(const [k,n] of Object.entries(window.DemoScenes)){
  const b=button('',async()=>{
   const v=await landscape(k);await J.load(v.src);change(()=>{i.src=v.src},true);close()
  },'',null,n);b.append(thumb(media(k),n));grid.append(b)
 }
 grid.classList.add('scenes')
}
function prints(){
 for(const [k,n] of Object.entries(window.DemoScenes)){
  const src=media(k),place=async()=>{
   if(k==='sea'||k==='xmas'){
    const v=await landscape(k);await J.load(v.src);
    const a={...v,type:'cut',x:426,y:487,w:650,h:453,r:-4};
    change(()=>{page().items.unshift(a);selected=a});toast('已铺在左页底层，可以拖动或缩放');return
   }
   const pic=await J.load(src),s=436/Math.max(pic.width,pic.height);
   const c=J.layer(pic.width*s+22,pic.height*s+22);c.fillStyle='#fffdf5';c.fillRect(0,0,c.canvas.width,c.canvas.height);c.drawImage(pic,11,11,pic.width*s,pic.height*s);
   const v={src:c.canvas.toDataURL('image/png'),w:c.canvas.width,h:c.canvas.height,builtin:true};await J.load(v.src);pasteCut(v)
  };originals.push({name:n,src,place})
 }
}
function locations(crop=false,all=false){
 const entries=[];
 album.pages.forEach((p,n)=>p.items.forEach(i=>{
  if(!i.src||i.scenery||i.builtin||i.asset||(!all&&!i.place&&!i.detail&&i.lat==null))return;
  entries.push({...i,src:crop?(i.mirror?J.asSeen(i):i.type==='photo'?J.cropResult(i,800):i.src):i.src,pageNo:n+1,original:i})
 }));
 return entries
}
function mapToggle(){
 const box=el('label','sharePlace'),input=el('input'),total=locations().length;
 input.type='checkbox';input.checked=!!(total&&album.includeMap);
 box.hidden=!total;box.append(input,el('span','','在礼物末尾加入足迹地图（含 '+total+' 张照片的地点和描述）'));
 return {box,input}
}
function locationEditor(i,then){
 modal('记录地点与故事');
 Atlas.open(body,i,v=>{
  change(()=>{Object.assign(i,v);if(!locations().length)album.includeMap=false},true);
  if(then)then();else {close();toast('已记录。可在「地点与足迹地图」预览。')}
 },then||close)
}
function viewAtlas(){
 const photos=locations(false,true),mapped=locations(true),btn=mapToggle(),list=el('div','placeList'),preview=el('div','maps');
 modal('足迹地图',fine(photos.length?'先选照片，再填城市、地点或当天的故事。地图页默认只留在本机作品里，勾选后才随礼物寄出。':'先上传一张照片，就能在这里记录足迹。'),list,btn.box,preview);
 btn.input.onchange=()=>change(()=>album.includeMap=btn.input.checked);
 photos.forEach((i,n)=>{
  const b=button('',()=>locationEditor(i.original,viewAtlas),'locationRow');
  const txt=el('span','grow');txt.append(el('b','',i.place||'添加地点与故事'),el('small','',i.detail||'第 '+i.pageNo+' 页'));
  b.append(thumb(i.src,''),txt,icon('rename'));list.append(b)
 });
 for(let n=0;n<mapped.length;n+=6){
  const slot=el('div');preview.append(slot);Atlas.render(mapped,n).then(cv=>{slot.append(cv)}).catch(()=>slot.textContent='地图未能打开，请重新选择照片。')
 }
}
$('atlas').onclick=viewAtlas;
if(!window.Accounts){
 $('cloud').onclick=()=>modal('注册 / 登录与云备份',fine('当前是离线文件。邮箱登录与云备份在网站内使用，本机草稿不会自动转移。'),button('保存本机草稿',()=>{close();save()},'bordered'));
}else{
 $('cloud').hidden=false;
 $('cloud').onclick=()=>Accounts.open({modal,body,button,fine,toast,ask,current:()=>album,dirty:()=>dirty,
  onLoad:data=>checkLeave(async()=>{close();busy('正在取回云备份…');try{await Promise.all([J.ready(allPages(data)),Wrapping.prepare(data.packaging)]);reset(data,null);toast('已打开云端作品，请按需保存本机副本。')}catch(e){toast(e.message)}finally{busy()}}),
  onLink:(id,revision,source,unchanged)=>{
   if(album!==source)return;
   album.cloudId=id;album.revision=revision;
   if(unchanged){dirty=false;if(savedId)save()}
  }
 });
}

async function getData(){
 await Wrapping.prepare(album.packaging);
 const layout=syncCover(),layer=J.layer(layout.w,layout.h);paintItems(layer,extraPage(coverKind()));
 const wrapping=Wrapping.render(album.packaging,album.pages[0].theme,album.to,album.from,album.pages[0].title,layer.canvas);
 // The combined image is for the confirmation screen. Parcel.giftData keeps
 // only the separate envelope layers needed to animate the recipient's copy.
 const mp3=(album.song==='mp3'?album.upload:Music.catalog[album.song])?.data||'';
 const book={wrapping,mp3,title:wrapping.title,from:album.from,to:album.to,message:album.message,song:mp3?'mp3':'none',
  pages:album.pages.map((p,n)=>({
   image:J.framed(p,n).toDataURL('image/webp',.84),frame:p.sheet?null:J.frame,pop:J.pop(p,n),sheet:!!p.sheet,
   photos:[]
  }))};
 if(album.includeMap){
  const list=locations(true);
  for(let offset=0;offset<list.length;offset+=6){
   const cv=await Atlas.render(list,offset,true,letterMode());
   const overlays=extraPage('map'+offset/6),c=cv.getContext('2d');atlasParts(overlays,cv);const pop=J.pop({...overlays,mapBase:cv},offset/6);paintAtlas(c,overlays,cv);paintItems(c,overlays);
   book.pages.push({type:'map',pop,sheet:letterMode(),image:cv.toDataURL('image/webp',.87),photos:[]})
  }
 }
 return book
}
async function preview(direct=false,payload){
 stop();try{
  busy('在装订书页…');const data=payload||await getData();busy();$('reader').hidden=false;$('editor').inert=true;
  clean=Parcel.mount($('host'),data,direct);$('exit').focus()
 }catch(e){busy();exit();toast(e.message)}
}
function exit(){clean?.();clean=null;$('reader').hidden=true;$('editor').inert=false}
$('preview').onclick=()=>preview();$('exit').onclick=exit;
function letter(pack=false){
 const to=field('送给',album.to,30),from=field('署名',album.from,30),msg=field(letterMode()?'附上一段留言（可选）':'随手帐附上一封信（可选）',album.message,650,4);
 to.input.id='to';from.input.id='from';msg.input.id='message';to.input.placeholder='朋友的名字';from.input.placeholder='你的名字';msg.input.placeholder='想把这一天，悄悄寄给你。';
 const row=el('div','grid');row.append(to.box,from.box);
 const include=mapToggle();
 const apply=()=>{
  if(!!album.includeMap!==include.input.checked||album.to!==to.val||album.from!==from.val||album.message!==msg.val)change(()=>Object.assign(album,{includeMap:include.input.checked,to:to.val,from:from.val,message:msg.val}));
  close();if(pack)exportGift()
 };
 const done=button(pack?'生成礼物':'保存这封信',apply,'main',pack?'gift':'check');done.id='pack';
 const note=album.pages.some(p=>p.demo)?'当前含示例素材。照片和贴纸可单独放大，包括叠在其他素材下的部分。':'照片和贴纸可单独放大，包括叠在其他素材下的部分。';
 modal(pack?'做成礼物':'写给朋友',row,msg.box,include.box,fine(album.pages.length+' 页 · '+songName()+' · '+(album.packaging?.mode==='book'?'手帐':'书信')+'　'+note),done)
}
$('writeLetter').onclick=()=>letter();$('gift').onclick=()=>letter(true);
function giftSource(){
 if(!supplier){
  let task;
  const get=async()=>{
   if(get!==supplier)throw Error('作品已更新，请重新装订。');
   if(!task)task=getData().catch(e=>{task=null;throw e});
   const result=await task;
   if(get!==supplier)throw Error('作品已更新，请重新装订。');
   return result
  };
  supplier=get
 }
 return supplier
}
async function portableGift(){
 close();busy('正在准备离线礼物…');
 try{
  const data=await giftSource()();IO.download(new Blob([Parcel.html(data)],{type:'text/html;charset=utf-8'}),IO.name(data.title)+'.html')
 }catch(e){toast(e.message)}finally{busy()}
}
function exportGift(){
 stop();const get=giftSource();
 const previewCanvas=el('canvas','boundArt');
 const controls=el('section','boundActions');
 const show=()=>modal('做成礼物',previewCanvas,controls,fine(!sender?'离线预览可以编辑、试读和保存图片。链接与二维码请使用网站版。':['localhost','127.0.0.1'].includes(location.hostname)?'本机预览的链接和二维码仅本机可用。请勿发给朋友。':'链接和二维码共用一份加密礼物，持有者均可阅读，7 天内可撤回。离线 HTML 文件可长期打开，发出后无法撤回。'));
 const route=kind=>()=>sender?sender[kind](get,show):toast('离线版无法创建链接，请在网站使用。');
 const saveImage=()=>{const cv=sideKey?art:J.framed(page(),at,1,true);
  cv.toBlob(b=>{if(b)IO.download(b,IO.name(page().title||'拾光作品')+'.jpg');else toast('图片未能保存，请重试')},'image/jpeg',.95)};
 for(const [id,name,symbol,action] of [
 ['viewGift','预览Ta收到的样子','eye',async()=>{close();busy('正在准备预览…');try{await preview(false,await get())}catch(e){busy();toast(e.message)}}],
 ['createGiftUrl','生成分享链接 · 7 天','share',route('link')],
 ['showQr','生成分享二维码','qr',route('qr')],
 ['savePicture','保存作品图片','photo',saveImage],
 ['downloadGift','下载离线礼物 · HTML','download',portableGift]]){
  const b=button(name,action,'bordered',symbol);b.id=id;controls.append(b)
 }
 show();specialDrawing(previewCanvas,true);Wrapping.prepare(album.packaging).then(()=>{if(get===supplier)specialDrawing(previewCanvas,true)}).catch(e=>toast(e.message))
}
document.addEventListener('keydown',e=>{
 if(working||sheet.open||gesture||e.defaultPrevented||document.querySelector('dialog[open]'))return;
 if(e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
 if(!$('reader').hidden){if(e.key==='Escape'&&!document.querySelector('#host dialog[open]'))exit();return}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();return}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();return}
 if(['PageUp','PageDown'].includes(e.key)){e.preventDefault();go(at+(e.key==='PageUp'?-1:1));return}
 if(e.key==='Escape'){pick(null);if(tab==='pen')switchTab('photo');return}
 if(!selected)return;
 if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();removeSelected()}
 if(e.key==='Enter'&&e.target===art)edit(selected);
 if(e.target.closest('button'))return;
 if(e.key.startsWith('Arrow')){e.preventDefault();const d=e.shiftKey?20:4;change(()=>{selected.x+=({'ArrowLeft':-d,'ArrowRight':d}[e.key]||0);selected.y+=({'ArrowUp':-d,'ArrowDown':d}[e.key]||0);bound(selected)},true)}
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
(async()=>{
 try{
  await J.init(media('stickers'));panels();prints();
 Cabinet.start({originals,toast,add:applySticker});
 Assets.start({modal,button,toast,apply:useAsset});Favorites.start(toast);
 switchTab('photo');await example();
 fit();busy();
 const id=new URLSearchParams(location.search).get('sticker');
 const requested=id&&Cabinet.db.find(v=>Assets.allowed(v)&&v.id===id);
 if(requested){
  switchTab('sticker');$('styles').value=requested.style;$('styles').dispatchEvent(new Event('change'));
  $('subjects').value=requested.name;$('subjects').dispatchEvent(new Event('change'))
 }
 }catch(e){$('veil').textContent='打开失败，'+e.message;console.error(e)}
})();
})();
