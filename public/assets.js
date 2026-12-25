// JournalPacks is generated from explicitly installed packages only.
(()=>{
 const $=id=>document.getElementById(id),names={sticker:'贴纸',decoration:'装饰',paper:'纸张',cover:'书封',envelope:'信封',seal:'火漆',packaging:'包装配件',note:'便签',track:'配乐'};
 const list=new Map(),paper=new Map(),packs=JournalPacks.flatMap(p=>p.assets);
 const read=(key,d)=>{try{return JSON.parse(localStorage.getItem(key))??d}catch{return d}};
 const save=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{}};
 let theme='daily',recent=read('sg-used',[]);
 function use(id){if(!id)return;recent=[id,...recent.filter(k=>k!==id)].slice(0,80);save('sg-used',recent)}
 const festive=a=>a?.themes?.includes('christmas')||/圣诞|冬枝红果|姜饼|驯鹿|雪人|christmas|xmas/i.test([a?.id,a?.style,a?.name,a?.keywords,a?.tags].join(' '));
 const matches=a=>theme==='christmas'?festive(a):a.themes?.includes('daily')??true;
 function group(grid){
  if(grid.id!=='paperGrid'&&!grid.classList.contains('wr-choices'))return;
  grid.querySelectorAll('.albumLabel').forEach(n=>n.remove());
  const entries=[...grid.children],special=entries.filter(n=>n.dataset.festive==='true');
  const regular=entries.filter(n=>n.dataset.festive!=='true');
  if(!special.length)return;
  // Keep the matching book, envelope and paper in the same slot.
  const order=['fox-mail','snow-lodge','winter-botany','nordic-stitch','ballet','express','icing','skaters'];
  const position=n=>{
   const id=n.dataset.key||n.dataset.paper||'';
   const index=order.findIndex(k=>id.includes('-'+k+'-'));
   return index<0?order.length:index
  };
  if(grid.dataset.kind!=='seal')special.sort((a,b)=>position(a)-position(b));
  const label=s=>{const h=make('strong',s);h.className='albumLabel';return h};
  grid.append(label('圣诞专辑'),...special,...(regular.length?[label('日常'),...regular]:[]))
 }
 // Archive resolution remains available for old drafts. New selections use the filtered view.
 const retired=new Set(["f055", "f126", "a125229", "a98454", "a111705", "a111703", "a680766", "tin042", "tin192", "k071", "k073", "k079", "k081", "k100", "k106", "wax-16-3"]);
 const allowed=a=>!!a&&!retired.has(a.id);
 function shuffle(items){
  for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}
  return items
 }
 const sorted=rows=>rows.filter(allowed);
 const stickerPack=packs.filter(a=>['sticker','decoration','packaging'].includes(a.type)).map(a=>({...a,paper:true,keywords:[a.category,a.subject,...a.tags].join(' ')}));
 async function loadPaper(id){const a=list.get(id);if(a?.type==='paper'&&a.src&&!paper.has(id))paper.set(id,await Journal.load(a.src))}
 const make=(t,text)=>{const n=document.createElement(t);n.textContent=text||'';return n};
 function start({modal,button,toast,apply}){
  function add(a){if(!a.id||list.has(a.id))throw Error('素材编号重复');list.set(a.id,a)}
  const picks=new Set(['old0','old1','old3','old4','old6','k001','k003','k005','k007','tin022','tin028','tin038','m436528','a136510','a95272','c01','c02','c04','c07','f001','f003']);
  Cabinet.db.forEach(v=>add({...v,type:v.type||'sticker',featured:v.featured??picks.has(v.id)}));
  for(const a of packs)if(!list.has(a.id)&&a.type!=='seal')add(a);
  const seals=Wrapping.seals;
  for(const kind of ['cover','envelope','seal'])Wrapping.names[kind].forEach((name,n)=>{
   const seal=kind==='seal'?seals[n]:null;
   add(seal?.type==='seal'?seal:{id:seal?.id||'builtin-'+kind+'-'+n,name,n,src:seal?.src,type:kind,featured:n===0||n===1})
  });
  Journal.palettes.forEach(([name],n)=>add({id:'builtin-paper-'+n,n,name,type:'paper',featured:n<2}));
  for(const [k,t]of Object.entries(Music.catalog))add({id:'track-'+k,k,name:t.title,style:t.style,type:'track',featured:k==='plane'||k==='water'});
  Papery.notes.forEach((name,n)=>add({id:'note-'+n,type:'note',n,name,featured:n===0||n===3}));
  function open(initial=''){
   const panel=make('div'),tabs=make('div'),q=make('input'),type=make('select'),bar=make('div'),grid=make('div'),more=button('更多素材',()=>{limit+=32;show()}),count=make('small');
   panel.className='assetPanel';bar.className='assetBar';grid.className='assetGrid';tabs.className='assetTabs';
   q.type='search';q.placeholder='全局搜索 · 风格、物件、关键词';q.setAttribute('aria-label','全局搜索');type.setAttribute('aria-label','素材分类');
   type.add(new Option('全部分类',''));for(const [id,label] of Object.entries(names))if([...list.values()].some(a=>a.type===id))type.add(new Option(label,id));
   type.value=initial;
   const group=make('select');group.add(new Option('全部风格与类别',''));group.setAttribute('aria-label','风格与类别');
   for(const v of new Set([...list.values()].flatMap(a=>[a.category,a.style]).filter(Boolean)))group.add(new Option(v,v));
   const layout=shuffle(sorted([...list.values()]));
   let mode='全部',limit=32;
   for(const label of ['全部','分类','收藏','最近使用']){
    const b=button(label,()=>{mode=label;limit=32;if(label==='全部'){q.value=type.value=group.value=''}show()});tabs.append(b)
   }
   function show(){
    group.hidden=mode!=='分类';for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.textContent===mode));
    const stars=new Set(Favorites.ids()),terms=q.value.trim().toLowerCase().split(/\s+/);
    let rows=mode==='最近使用'?recent.map(id=>list.get(id)).filter(allowed):layout;
    rows=rows.filter(a=>(!type.value||a.type===type.value)&&(mode!=='分类'||!group.value||[a.category,a.style].includes(group.value))&&(mode!=='收藏'||stars.has(a.id))&&terms.every(t=>[a.name,a.subject,a.category,a.style,a.keywords,a.tags,a.artist,a.title,names[a.type],a.themes?.includes('christmas')?'圣诞':''].join(' ').toLowerCase().includes(t)));
    if(mode==='收藏'&&(!type.value||type.value==='sticker'))rows=[...Favorites.photos().map(photo=>({photo,id:photo.id,name:'我的照片贴纸',src:photo.src,type:'sticker'})),...rows];
    count.textContent=rows.length+' 项';grid.replaceChildren();more.hidden=limit>=rows.length;
    if(!rows.length)grid.append(make('p','暂无匹配的素材'));
    for(const a of rows.slice(0,limit)){
     const card=make('article'),pick=button('',async()=>{pick.disabled=true;try{await apply(a);if(!a.photo)use(a.id)}catch(e){toast(e.message)}finally{pick.disabled=false}}),pin=button(stars.has(a.id)?'★':'☆',()=>{
      Favorites.toggle(a.id,a.photo).then(show)
     });
     pin.title='收藏 · '+a.name;pick.title=names[a.type]+' · '+a.name;pick.dataset.asset=a.id;
     let v;
     if(a.src){v=new Image();v.loading='lazy';v.src=a.thumb||a.src;v.alt=''}
     else if(a.type==='paper')v=Journal.paperSample(a.n);
     else if(['cover','envelope'].includes(a.type))v=Wrapping.thumb(a.type,a.n);
     else v=make('strong',a.type==='track'?'♫':'✎');
     pick.append(v,make('span',a.name),make('small',a.style||names[a.type]));card.append(pick,pin);grid.append(card)
    }
   }
   type.onchange=group.onchange=()=>{limit=32;show()};q.oninput=()=>{if(q.value){mode='全部';type.value=''}limit=32;show()};
   bar.append(q,type,group);panel.append(bar,tabs,count,grid,more);modal('素材库',panel);show();q.focus();
   const update=()=>{if(panel.isConnected)show();else window.removeEventListener('favoriteschange',update)};
   window.addEventListener('favoriteschange',update);Favorites.sync()
  }
  $('allAssets').onclick=()=>open();
  Cabinet.sync();Assets.open=open
 }
 window.Assets={allowed,shuffle,group,festive,get holiday(){return theme==="christmas"},items:type=>[...list.values()].filter(v=>allowed(v)&&v.type===type),start,use,sorted,stickerPack,get:id=>list.get(id),loadPaper,paper:id=>paper.get(id)}
})();
