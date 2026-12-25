/* Edition metadata is optional. Persistent work always refers to stable asset IDs. */
(()=>{
 'use strict';
 const cfg=window.EditionData||{},by=new Map(JournalPacks.flatMap(p=>p.assets).map(a=>[a.id,a]));
 const url=path=>cfg.blobs?.[path]||path;
 const albums=(cfg.albums||[]).filter(a=>a?.name&&Array.isArray(a.sets)&&a.sets.length&&a.sets.every(s=>s.items&&s.stickers&&
  [...Object.values(s.items),...s.stickers,...(s.bookStickers||[]),...(s.letterStickers||[])].every(id=>!id||by.has(id))));
 const latest=albums.find(a=>a.id===cfg.latest),sets=latest?.sets||[];
 const index=key=>new Map(albums.flatMap(a=>a[key]||[]).map(i=>[i.id,i]));
 const letters=index('letters'),papers=index('papers'),envelopes=index('envelopes'),covers=index('covers');
 const memos=index('memos'),titles=new Map((cfg.titles||[]).filter(i=>by.has(i.id)).map(i=>[i.id,i]));
 const positions=new Map(),cache=new Map(),loads=new Map();
 for(const a of albums)for(const [n,set] of a.sets.entries()){
  for(const id of [...Object.values(set.items),...set.stickers])if(id)positions.set(id,{album:a.id,n,mode:set.mode})
 }
 function group(grid){
  if(grid.id!=='paperGrid'&&!grid.classList.contains('wr-choices'))return;
  grid.querySelectorAll('.albumLabel').forEach(n=>n.remove());
  const buckets=new Map();
  for(const node of grid.children){
   const id=node.dataset.key||node.dataset.paper,series=positions.get(id);
   const name=series?.album||albums.find(a=>id?.startsWith(a.id+':'))?.id||
    (node.dataset.festive==='true'?'christmas':'daily');
   if(!buckets.has(name))buckets.set(name,[]);
   buckets.get(name).push(node)
  }
  const label=(text,key)=>{const h=document.createElement('strong');h.className='albumLabel';h.dataset.section=key;h.textContent=text;grid.append(h)};
  const rank=b=>{const id=b.dataset.key||b.dataset.paper;
   if(positions.has(id))return positions.get(id).n;
   const n=['fox-mail','snow-lodge','winter-botany','nordic-stitch','ballet','express','icing','skaters'].findIndex(k=>id?.includes('-'+k+'-'));return n<0?50:n};
  const append=(id,section,heading)=>{
   if(!buckets.has(id))return;
   const rows=buckets.get(id);buckets.delete(id);
   label(heading,section);
   if(id!=='daily')rows.sort((a,b)=>rank(a)-rank(b));
   grid.append(...rows)
  };
  if(latest)append(latest.id,'latest','最新专辑 · '+latest.name.replace(/专辑$/,''));
  append('daily','daily','日常专辑');
  const order=albums.map(a=>a.id);
  for(const id of [...buckets.keys()].sort((a,b)=>order.indexOf(b)-order.indexOf(a))){
   const name=albums.find(a=>a.id===id)?.name||'圣诞';
   append(id,'archive','过往专辑 · '+name.replace(/专辑$/,''))
  }
 }
 async function load(id){
  if(!id||cache.has(id))return cache.get(id);
  const a=by.get(id);
  if(!a||!titles.has(id)&&!memos.has(id))return;
  if(!loads.has(id))loads.set(id,Journal.load(a.src).then(img=>{cache.set(id,img);return img}).finally(()=>loads.delete(id)));
  return loads.get(id)
 }
 function ready(pages){
  return Promise.all(pages.flatMap(p=>[p.titlePaper,...p.items.map(i=>i.titlePaper||i.memoId)]).filter(Boolean).map(load))
 }
 function picker(initial,onChange,refresh){
  const panel=document.createElement('div');panel.className='titlePapers';
  const header=document.createElement('b');header.textContent='标题纸';panel.append(header);
  let seq=0;
  for(const [id,it] of [['',{name:'无底纸'}],...titles]){
   const b=document.createElement('button');b.type='button';b.title=it.name;b.dataset.labelPaper=id;
   b.setAttribute('aria-label',it.name);b.setAttribute('aria-pressed',String(id===(initial||'')));
   if(id){const a=by.get(id),im=new Image();im.loading='lazy';im.src=a.thumb||a.src;im.alt=it.name;b.append(im)}
   else b.textContent=it.name;
   b.onclick=async()=>{
    const epoch=++seq;panel.setAttribute('aria-busy','true');
    try{
     await load(id);
     if(epoch!==seq||!panel.isConnected)return;
     panel.querySelectorAll('button').forEach(other=>other.setAttribute('aria-pressed',String(other===b)));
     onChange(id);refresh?.()
    }catch{if(epoch===seq)header.textContent='标题纸暂时无法加载，点击重试'}
    finally{if(epoch===seq)panel.removeAttribute('aria-busy')}
   };
   panel.append(b)
  }
  return panel
 }
 function fit(c,box,str,face,size,color,weight='400',align='left'){
  const [x,y,w,h]=Array.isArray(box)?box:[box.x,box.y,box.width,box.height];
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
  size=Math.min(size,h*.84);c.font=weight+' '+size+'px '+face;
  const len=c.measureText(str).width;
  // Prefer a balanced two-line title to squeezing long names into tiny print.
  if(len>w&&h>=70&&size*w/len<Math.min(32,h*.38)){
   const chars=Array.from(str);
   let best;
   for(let j=1;j<chars.length;j++){
    const left=chars.slice(0,j).join('').trim(),right=chars.slice(j).join('').trim();
    if(!left||!right||/^[，。、！？：；）]/.test(right))continue;
    const span=Math.max(c.measureText(left).width,c.measureText(right).width);
    const score=span*(/[a-z0-9]/i.test(chars[j-1])&&/[a-z0-9]/i.test(chars[j])?1.55:1);
    if(!best||score<best.score)best={left,right,score,span}
   }
   if(best){
    const px=Math.min(size,.39*h,size*w/best.span);
    if(px>size*w/len*1.07){
     c.font=weight+' '+px+'px '+face;
     for(const [n,line] of [best.left,best.right].entries())c.fillText(line,x+(align==='center'?w/2:align==='right'?w:0),y+h*(.25+.5*n),w);
     c.restore();return
    }
   }
  }
  if(len>w)c.font=weight+' '+Math.max(8,size*w/len)+'px '+face;
  c.fillText(str,x+(align==='center'?w/2:align==='right'?w:0),y+h*.5,w);c.restore()
 }
 function box(p){
  if(titles.has(p.titlePaper)){
   const t=titles.get(p.titlePaper),w=t.canvas.width,h=t.canvas.height;
   return [p.sheet?(1000-w)/2:t.spread.centerX-w/2,p.sheet?34:t.spread.centerY-h/2,w,h]
  }
  if(p.sheet&&letters.has(p.paperId))return [40,30,920,175];
  return papers.get(p.paperId)?.zones.header
 }
 function heading(c,p,face){
  const region=box(p);
  if(!region)return false;
  const [x,y,w,h]=region,t=titles.get(p.titlePaper),im=cache.get(p.titlePaper),date=p.date.replaceAll('-',' . ');
  c.save();
  if(t&&im){
   c.drawImage(im,x,y,w,h);c.translate(x,y);
   fit(c,t.title,p.title,face,p.titleSize||60,p.titleColor||t.ink,'600');
   fit(c,t.date,date,'Georgia,serif',21,p.dateColor||t.accent);
   fit(c,t.salutation,p.salutation??(p.sheet?'Dear you':'Dear diary'),'Georgia,serif',22,p.salutationColor||t.accent,'italic','right')
  }else if(p.sheet&&letters.has(p.paperId)){
   const l=letters.get(p.paperId);
   fit(c,l.title,p.title,face,p.titleSize||59,p.titleColor||p.editionInk||'#28483e','600');
   fit(c,l.date,date,'Georgia,serif',26,p.dateColor||p.editionInk||'#28483e','italic','right')
  }else if(papers.has(p.paperId)){
   fit(c,[x+20,y+50,w-40,h-50],p.title,face,p.titleSize||69,p.titleColor||p.editionInk||'#28483e','600');
   fit(c,[x+22,y+8,p.salutation?w*.5:w-44,37],date,'Georgia,serif',23,p.dateColor||p.editionInk||'#28483e');
   if(p.salutation)fit(c,[x+w*.55,y+8,w*.45-22,37],p.salutation,'Georgia,serif',24,p.salutationColor||p.editionInk||'#28483e','italic','right')
  }else{c.restore();return false}
  c.restore();return true
 }
 function cover(c,i,face){
  const t=titles.get(i.titlePaper),im=cache.get(i.titlePaper);
  if(!t||!im)return false;
  c.save();c.scale(i.w/t.canvas.width,i.h/t.canvas.height);c.drawImage(im,0,0,t.canvas.width,t.canvas.height);
  fit(c,t.coverTitle,i.text,face,(i.size||56)*t.canvas.width/i.w,i.literalInk?i.color:t.ink,'600','center');
  c.restore();return true
 }
 function memo(c,i,write){
  const t=memos.get(i.memoId),im=cache.get(i.memoId);
  if(!t||!im)return false;
  const [x,y,w,h]=t.textBox;c.save();c.drawImage(im,0,0,i.w,i.h);
  c.translate(i.w*x,i.h*y);c.beginPath();c.rect(0,0,w*i.w,h*i.h);c.clip();
  write(c,i.text||'',w*i.w,h*i.h,{size:i.size||i.w*.067,color:i.ink||'#453630',face:i.face,weight:400});
  c.restore();return true
 }
 function choices(){
  return sets.flatMap(s=>['book','letter'].map(mode=>[s[mode+'Id']||latest.id+'/'+s.key+'/'+mode,mode==='book'?'手帐':'书信',s.name,s.mode,s]))
 }
 async function template(key,blank,pieces){
  const [,kind,title,,s]=choices().find(t=>t[0]===key),sheet=kind==='书信',m=s.items;
  const date=new Date(),year=date.getFullYear()+(date.getMonth()>5?1:0);
  const p={...blank(0,0),sheet,title,plain:false,editionInk:s.ink,items:[],paperId:sheet?m.letter:m.journal,
   date:s.mode==='新年计划'?year+'-01-01':(year-1)+'-12-31'};
  const pack={mode:sheet?'letter':'book',coverId:m.cover,envelopeId:m.envelope,sealId:m.seal};
  const text=(str,x,y,w,h,size)=>({type:'text',text:str,x,y,w,h,size,r:0,color:s.ink,literalInk:true});
  const [first,second,third,fourth]=(sheet?s.letterStickers:s.bookStickers)||s.stickers;
  if(sheet){
   const [x,y,w,h]=letters.get(m.letter).body;
   const str=s.letter.match(/.{1,15}(?:[。，、！？]|$)|.{1,15}/gu)?.join('\n')||s.letter;
   p.items.push(text('亲爱的你，',x+w*.26,y+h*.09,w*.51,h*.135,49),text(str,x+w*.5,y+h*.39,w*.96,h*.40,48),
    text(s.mode==='新年计划'?'愿新岁，如愿。':'谢谢这一年的陪伴。',x+w*.63,y+h*.73,w*.7,h*.12,40),
    ...await pieces([[first,x+w*.83,y+h*.05,143,7],[second,x+w*.22,y+h*.93,234,-6]]))
  }else{
   const {left:[x,y,w,h],right:[a,b,u,v]}=papers.get(m.journal).zones;
   const chunks=s.journal.match(/.{1,12}/gu)?.join('\n')||s.journal;
   p.items.push(text(s.question,x+w*.50,y+h*.16,w*.96,h*.30,42),text(chunks,a+u*.49,b+v*.46,u*.94,v*.46,42),
    ...await pieces([[first,x+w*.40,y+h*.64,320,-6],[second,a+u*.67,b+v*.84,205,6],
      ...(third?[[third,x+w*.80,y+h*.76,148,8]]:[]),...(fourth?[[fourth,a+u*.76,b+v*.10,140,6]]:[])]))
  }
  return {pages:[p],packaging:pack,song:'none',to:'',from:'',message:''}
 }
 window.Edition={latest,albums,sets,titles,memos,positions,letters,papers,envelopes,covers,url,group,load,ready,picker,heading,box,cover,memo,choices,template,
  special:id=>titles.has(id)||memos.has(id),compatible:(id,sheet)=>sheet?!papers.has(id):!letters.has(id),
  counterpart:(id,sheet)=>albums.flatMap(a=>a.sets).find(s=>s.items.journal===id||s.items.letter===id)?.items[sheet?'letter':'journal']};
})();
