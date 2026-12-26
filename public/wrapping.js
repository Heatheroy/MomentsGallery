(() => {
'use strict';
const extra=window.JournalPacks.flatMap(p=>p.assets);
const seals=[...(window.SEAL_ART||[]),...extra.filter(a=>a.type==='seal')].filter(item=>item && typeof item.src==='string' && item.src);
const sealID=(item,index)=>String(item?.id??item?.name??index);
const names={
 cover:['远山旅记','睡莲花园','玫瑰誓言','潮声入梦','海岸邮局','云山墨卷','紫霞飞燕','弦月星河','紫藤长廊','圣诞雪夜钟声','敦煌莲华','鎏金天球','雏菊标本集'],
 envelope:['象牙笺','睡莲池','蔷薇蕾丝','海盐青波','航空邮简','江山一色','鸢尾金扇','月光信使','紫藤絮语','圣诞松风来信','藻井流金','星轨夜航','花田来信'],
 seal:seals.map((v,i)=>v.name||'火漆 '+(i+1))
};
const designs=[
 // fabric / envelope / paper flap / ink / trim / coverArt id / inscription
 ['#174c49','#efdcaf','#fcf2d6','#385442','#ac7934','pixel','FIELD NOTES'],
 ['#476650','#b9d0b6','#e4edcf','#305446','#7d8a4c','lily','LE JARDIN'],
 ['#ab605e','#efb3ab','#f9dacf','#763d43','#b5615b','crayon','WITH LOVE'],
 ['#244e73','#97c6cf','#deeff0','#184d6b','#3c7890','wave','TIDE & TIME'],
 ['#c1915b','#dbc096','#f1dbac','#6b3524','#943c2d','sea','PAR AVION'],
 ['#dad8c1','#ced3bc','#f1efdc','#324c44','#7d7c5c','ink','山川有信'],
 ['#593856','#b693b7','#ead7e3','#57354f','#905066','silk','LES AILES'],
 ['#182544','#22345c','#303f6a','#ffebc4','#efd08b','star','CLAIR DE LUNE'],
 ['#d7cdda','#cec6db','#f7eff1','#593d6a','#876188',null,'WISTERIA'],
 ['#164337','#eee2c9','#f5e9d4','#473426','#b2834b',null,'NOËL'],
 ['#b55b41','#983f2f','#dfa460','#fff0c9','#ffdb92',null,'飞天入梦'],
 ['#172a39','#172e44','#274d5a','#ffedc8','#eabd80',null,'ASTROLABE'],
 ['#476451','#e8e4c6','#fbf3dd','#354e37','#977b42',null,'HERBARIUM']
];
const π=Math.PI,τ=π*2,sin=Math.sin,cos=Math.cos;
const hand='"Kaiti SC",STKaiti,KaiTi,"Songti SC",serif',serif='"Songti SC",STSong,SimSun,Georgia,serif';
const coverArt=new Map(),sealImages=new Map();
const pictures=window.COVER_ART||window.MUSEUM||[];
async function loadImage(src,priority='auto'){
 const im=new Image();im.fetchPriority=priority;im.src=src;
 const timeout=setTimeout(()=>im.removeAttribute('src'),16000);
 try{await im.decode();return im}finally{clearTimeout(timeout)}
}
const ready=Promise.all(designs.map(async a=>{
 const v=pictures.find(x=>x.id===a[5])||window.MUSEUM?.find(x=>x.id===a[5]);
 if(!v)return;
 try {coverArt.set(v.id,{im:await loadImage(v.src),v})}catch{} // The printed ground can still be rendered.
}));
// Decode the selected stamp on demand. The catalogue can contain hundreds of
// transparent cutouts and only the selected one belongs in the exported file.
async function sealReady(k,priority){
 if(!seals[k])return;
 if(!sealImages.has(k)){
  const pending=loadImage(seals[k].src,priority).then(im=>{
   const c=page(320,320),scale=320/Math.max(im.naturalWidth,im.naturalHeight);
   const w=scale*im.naturalWidth,h=scale*im.naturalHeight;
   c.drawImage(im,(320-w)/2,(320-h)/2,w,h);
   return c.canvas;
  });
  sealImages.set(k,pending);
  pending.then(cv=>sealImages.set(k,cv),()=>sealImages.delete(k));
 }
 return sealImages.get(k)
}
const titleLimit=48;
const cleanTitle=s=>typeof s==='string'?Array.from(s.replace(/[\r\n\t]/g,' ')).slice(0,titleLimit).join(''):'';
function normalize(o){
 const opt=k=>Number.isInteger(o?.[k])&&o[k]>=0&&o[k]<names[k].length?o[k]:k==='envelope'?0:null;
 const found=o?.sealId!=null?seals.findIndex((item,i)=>sealID(item,i)===String(o.sealId)):-1;
 const seal=found>=0?found:opt('seal');
 return {coverId:o?.coverId,envelopeId:o?.envelopeId,mode:o?.mode==='book'?'book':'letter',cover:opt('cover'),envelope:opt('envelope'),seal,
  sealId:seals[seal]?sealID(seals[seal],seal):null,bookTitle:cleanTitle(o?.bookTitle),letterTitle:cleanTitle(o?.letterTitle)}
}
async function prepare(options){
 const o=normalize(options),book=o.mode==='book',id=book?o.coverId:o.envelopeId;
 const a=extra.find(v=>v.id===id);
 if(id&&!a)throw Error('未找到对应的装帧素材，请重新选择。');
 await Promise.all([
  Edition.envelopes.has(id)?loadParts(id):null,
  a?loadExtra(a,'high').catch(()=>{throw Error((book?'书皮':'信封')+'未加载成功，请重试。')}):ready,
  book?null:sealReady(o.seal,'high').catch(()=>{throw Error('火漆未加载成功，请重试。')})
 ])
}
function warm(a){
 if(!a.src||navigator.connection?.saveData||navigator.connection?.effectiveType?.includes('2g'))return;
 const req=a.type==='seal'?sealReady(seals.findIndex(v=>v.id===a.id),'low'):loadExtra(a,'low');
 req.catch(()=>{}) // A failed speculative decode never changes the selection.
}
function displayTitle(options,pageTitle=''){
 const o=normalize(options);
 return given(o[o.mode+'Title'],given(cleanTitle(pageTitle),'拾光作品'))
}
const coverNo=(o,t)=>o.cover??(Number.isInteger(t)&&t>=0&&t<names.cover.length?t:0);
const el=(t,k,s)=>{const e=document.createElement(t);if(k)e.className=k;if(s)e.textContent=s;return e};
function page(w,h,z=1){
 const cv=el('canvas');cv.width=Math.round(w*z);cv.height=Math.round(h*z);
 const c=cv.getContext('2d');c.scale(cv.width/w,cv.height/h);c.lineCap=c.lineJoin='round';c.imageSmoothingQuality='high';return c
}
function seeded(n){let seed=n;return ()=>((seed=seed*16807%2147483647)/2147483647)}
function gradient(c,x,y,u,v,...colors){const g=c.createLinearGradient(x,y,u,v);colors.forEach((clr,i)=>g.addColorStop(i/(colors.length-1),clr));return g}
const gold=(c,h=1050)=>gradient(c,0,0,270,h,'#ad7232','#f3cf89','#fff0af','#e1a956','#ffe4a4','#c6883f','#ffdf92');
function at(c,x,y,z,a,f){c.save();c.translate(x,y);c.scale(z,z);c.rotate(a);f();c.restore()}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function draw(c,p,f,s,w=1){
 if(typeof p==='string')p=new Path2D(p);
 if(f){c.fillStyle=f;c.fill(p)}
 if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(p)}return p
}
function band(c,x,y,w,h,r,f,s,b=1){const p=new Path2D();p.roundRect(x,y,w,h,r);return draw(c,p,f,s,b)}
function ring(c,x,y,r,f,s,b=1){const p=new Path2D();p.arc(x,y,r,0,τ);return draw(c,p,f,s,b)}
function rule(c,x,y,u,v,s,b=1){const p=new Path2D();p.moveTo(x,y);p.lineTo(u,v);draw(c,p,null,s,b)}
function text(c,s,x,y,fs,color,width,type=serif,weight=500,tracking=0){
 c.save();c.font=weight+' '+fs+'px '+type;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
 if('letterSpacing' in c)c.letterSpacing=tracking+'px';
 c.fillText(s,x+tracking*.5,y,width);c.restore()
}
function given(s,fallback=''){return String(s||'').trim()||fallback}
// A laid sheet has long fibres. The cloth has two uneven threads crossing
// over and under each other. Keep both textures deterministic across previews.
const stocks=new Map();
function stock(cloth){
 if(stocks.has(cloth))return stocks.get(cloth);
 const rnd=seeded(cloth?5283:9402),size=384,u=page(size,size),d=u.createImageData(size,size);
 const thread=()=>Array.from({length:size},()=>rnd());
 const warp=thread(),weft=thread();
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const col=Math.floor(x/4),row=Math.floor(y/4);
  const a=sin(π*(x%4)/2+.7*weft[row]),b=cos(π*(y%4)/2+.7*warp[col]);
  const over=(col+row)%2;
  const thread=cloth?(over?a*.72+b*.32:b*.72+a*.32)*.49+(warp[col]+weft[row]-1)*.24:0;
  const value=(rnd()-.5)*.95+(warp[x]+weft[y]-1)*.13+thread;
  const i=(size*y+x)*4;
  d.data[i]=value>0?255:51;d.data[i+1]=value>0?249:36;d.data[i+2]=value>0?229:22;
  d.data[i+3]=Math.abs(value)*(cloth?90:63);
 }
 u.putImageData(d,0,0);
 for(let i=0;i<(cloth?540:1510);i++){
  const x=rnd()*size,y=rnd()*size,a=cloth?π/2*(i%2):rnd()*τ,len=2+13*rnd()**2;
  const strand=new Path2D();strand.moveTo(x,y);
  strand.quadraticCurveTo(x+len*.45*cos(a)+rnd(),y+len*.5*sin(a)-rnd(),x+len*cos(a),y+len*sin(a));
  draw(u,strand,null,i%2?'#fff7d53e':'#52352126',rnd()*.93+.27)
 }
 stocks.set(cloth,u.canvas);return u.canvas
}
function grain(c,w,h,weave=false,opacity=.74){
 c.save();c.globalAlpha*=opacity;rect(c,0,0,w,h,c.createPattern(stock(weave),'repeat'));c.restore()
}
function art(c,id,p,x,y,w,h,alpha=1){
 const im=coverArt.get(id)?.im;
 c.save();c.clip(p);c.globalAlpha=alpha;
 if(im){
  const z=Math.max(w/im.naturalWidth,h/im.naturalHeight),iw=z*im.naturalWidth,ih=z*im.naturalHeight;
  c.drawImage(im,x+(w-iw)/2,y+(h-ih)/2,iw,ih)
 }else{
  rect(c,x,y,w,h,gradient(c,x,y,x,y+h,'#bfd3c6','#fff2c8','#6ca89a'));
  ring(c,x+.59*w,y+.32*h,w*.13,'#f1c671');
  for(let j=0;j<4;j++){
   const o=new Path2D();o.moveTo(x,y+h);
   for(let i=0;i<=w;i+=3)o.lineTo(x+i,y+h*(.56+.1*j+.095*sin(i/72+j*4)+.03*sin(i/18)));
   o.lineTo(x+w,y+h);draw(c,o,['#aec5b9','#6fa99c','#397777','#2d5c5c'][j])
  }
 }
 c.restore()
}
function glint(c,x,y,r,col){
 at(c,x,y,r,0,()=>draw(c,'M0 -1Q.14 -.1 .76 0Q.1 .08 0 1Q-.12 .08 -.76 0Q-.13 -.08 0 -1Z',col))
}
function sky(c,w,h,seed){
 const rand=seeded(seed+76);
 for(let i=0;i<510;i++){
  const x=rand()*w,y=rand()*h;ring(c,x,y,rand()*1.9+.55,i%2?'#d0e9ffb0':'#efd393a8');
  if(!(i%18))glint(c,x,y,rand()*13+6,'#ffe8b5')
 }
}
function spray(c,x,y,z,theta,ink,detail){
 at(c,x,y,z,theta,()=>{
  draw(c,'M0 0Q37 -56 7 -203',null,ink,2.7);
  for(let i=0;i<10;i++){
   const d=i%2?-1:1,t=.08+.083*i;at(c,74*t*(1-t)+7*t*t,-112*t-91*t*t,1-t*.36,d*.89-.14,()=>{
    draw(c,'M0 0C-21 -16 -7 -48 1 -64Q21 -19 0 0Z',ink);
    draw(c,'M0 1Q-4 -23 1 -54',null,detail,1.4)
   })
  }
  if(detail){for(let i=-1;i<=1;i++){rule(c,8,-189,i*22,-211+Math.abs(i)*9,ink,2);ring(c,i*22,-211+Math.abs(i)*9,6,detail,ink,1.2)}}
 })
}
function daisy(c,x,y,r,col,center,n=8){
 at(c,x,y,r,0,()=>{for(let i=0;i<n;i++){c.rotate(τ/n);draw(c,'M0 0C-1 -1.2 1 -1.2 0 0',col)}ring(c,0,0,.24,center)})
}
function snow(c,x,y,r,col){
 at(c,x,y,r,.15,()=>{for(let i=0;i<6;i++){c.rotate(π/3);draw(c,'M0 0V-1M-.21 -.83L0 -.61L.21 -.83M-.22 -.55L0 -.35L.22 -.55',null,col,.066)}})
}
function pine(c,x,y,size,a,green){
 at(c,x,y,size,a,()=>{
  for(let j=-1;j<=1;j++)at(c,0,0,j?.8:1,j*.46,()=>{
   draw(c,'M0 0Q5 -53 0 -168',null,green,4);
   for(let k=0;k<23;k++)for(const d of [-1,1]){
    const y=-6.4*k,x=(30+9*sin(k*23))*(1-k/33)*d;
    draw(c,'M0 '+y+'q'+x*.55+' -8 '+x+' '+(-27-10*cos(k*11)),null,k%2?green:'#658051',3)
   }
  });
  for(const [u,v] of [[1,-36],[-24,-54],[24,-51]]){
   ring(c,u,v,16,'#b4342b','#6a3628',2);ring(c,u-5,v-5,5,'#f79669')
  }
 })
}
function wisteria(c,x,y,z){
 const rnd=seeded(205+Math.round(x));
 at(c,x,y,z,0,()=>{
  draw(c,'M0 0Q15 86 -4 188',null,'#6c7852',2);
  for(let i=0;i<20;i++){
   const d=i%2?-1:1;at(c,(7-4*i/20)+rnd()*7-4,i*8.1,(1.9-i*.065),-d*.72+.15*rnd(),()=>{
    const clr=['#9071b2','#694683','#cfadde','#9d7db9','#b795d1'][Math.floor(rnd()*5)];
    draw(c,'M0 -2C9 1 14 25 0 21C-10 24 -10 2 0 -2',clr,'#704a8780',.7);
    draw(c,'M-4 8Q-2 11 1 10',null,'#fff4fb82',1.6)
   })
  }
  spray(c,0,8,.61,-1.72,'#698960','#b7bd83')
 })
}
function petalWheel(c,x,y,r,fill,outline,n=12,ornate=true){
 at(c,x,y,r,0,()=>{
  for(let i=0;i<n;i++){
   c.rotate(τ/n);
   draw(c,'M0 0C-.05 -.44 -.38 -.65 0 -1C.38 -.65 .05 -.43 0 0Z',fill,outline,.012);
   draw(c,'M0 -.25Q-.25 -.59 0 -.86Q.25 -.59 0 -.25Z',null,outline,.009);
   if(ornate){ring(c,0,-.71,.04,outline);glint(c,0,-.49,.15,outline)}
  }
 })
}
function lotus(c,x,y,r){
 const sand='#f8d791',jade='#20635d',wine='#9d422f',rust='#dc8854';
 at(c,x,y,r,0,()=>{
  ring(c,0,0,1.04,jade,sand,.024);
  for(let i=0;i<60;i++){c.rotate(τ/60);ring(c,.995,0,.015,sand)}
  ring(c,0,0,.93,wine,sand,.01);petalWheel(c,0,0,.91,rust,sand,16);
  ring(c,0,0,.58,jade,sand,.02);petalWheel(c,0,0,.58,'#367c74',sand,10);
  ring(c,0,0,.25,wine,sand,.018);daisy(c,0,0,.22,sand,jade)
 })
}
function rose(c,x,y,r){
 at(c,x,y,r,0,()=>{
  for(let i=0;i<11;i++){c.rotate(2.27);c.scale(.93,.93);draw(c,'M-.76 .2Q-1 -1.17 .23 -.87Q.94 -.64 .73 .28Q.39 -.82 -.76 .2',i%2?'#f4ae97':'#eb817b','#803638',.05)}
 })
}
function tides(c,x,y,w,h,size,clr,bg){
 const p=new Path2D();p.rect(x,y,w,h);c.save();c.clip(p);
 for(let j=0;j<h/size*3+4;j++)for(let i=-1;i<w/size+1;i++){
  const u=x+i*size+(j%2)*size/2,v=y+j*size*.37;
  ring(c,u,v,size*.56,bg);for(let a=0;a<5;a++)ring(c,u,v,size*(.52-a*.09),null,clr,size*.018)
 }
 c.restore()
}
function stars(c,x,y,r){
 const t='#f6d49d',l='#dda55d';
 at(c,x,y,r,0,()=>{
  ring(c,0,0,1,null,t,.012);ring(c,0,0,.91,null,t,.006);
  for(let i=0;i<96;i++){c.rotate(τ/96);rule(c,0,-.985,0,i%4?-.951:-.92,t,.005)}
  for(let i=-3;i<=3;i++){
   const p=new Path2D();p.ellipse(0,i*.21,.79*Math.sqrt(1-(i*.21/.79)**2),.042,0,0,τ);draw(c,p,null,l,.004)
  }
  for(let i=1;i<=4;i++){
   const p=new Path2D();p.ellipse(0,0,i*.1975,.79,0,0,τ);draw(c,p,null,l,.005)
  }
  c.rotate(-.49);
  for(let i=0;i<2;i++){
   const p=new Path2D();p.ellipse(0,0,1.13,.38+i*.055,0,0,τ);draw(c,p,null,t,.012)
  }
  for(let i=0;i<64;i++){const t=i*τ/64;ring(c,1.13*cos(t),.404*sin(t),.009,l)}
  for(const [a,b] of [[.05,.56],[-.44,-.15],[.39,-.35],[-.45,.31],[.2,-.67]])glint(c,a,b,.115,t)
 })
}
function stripes(c,x,y,w,h,n){
 const p=new Path2D();p.rect(x,y,w,h);c.save();c.clip(p);
 for(let i=-1;i<Math.max(w,h)/n+2;i++){
  const v=i*n;rule(c,x+(w>h?v:0),y+(w>h?0:v),x+(w>h?v+h:w),y+(w>h?h:v+w),i%2?'#a94c3d':'#2c5a71',n*.31)
 }
 c.restore()
}
// A deckled paper cut and the bevel of a pasted-in print.
function deckle(x,y,w,h,seed,fray=1){
 const rng=seeded(seed+99),p=new Path2D();
 p.moveTo(x,y);
 for(const [dx,dy] of [[w,0],[0,h],[-w,0],[0,-h]]){
  const n=Math.ceil((Math.abs(dx)+Math.abs(dy))/4);
  for(let i=1;i<n;i++)p.lineTo(x+dx*i/n+(dy?(rng()-.5)*fray:0),y+dy*i/n+(dx?(rng()-.5)*fray:0));
  x+=dx;y+=dy;p.lineTo(x,y);
 }
 p.closePath();return p
}
function paste(c,x,y,w,h,col,trim,seed=0){
 const paper=deckle(x,y,w,h,seed,2.9),z=c.getTransform().a;
 c.save();c.shadowColor='#28170777';c.shadowOffsetY=4*z;c.shadowOffsetX=1.7*z;c.shadowBlur=8*z;
 draw(c,paper,col);c.restore();
 draw(c,paper,gradient(c,x,y,x+w*.6,y+h,'#ffffff32','#fff4cd08','#72311713'),'#fff7da63',1);
 c.save();c.translate(x,y);grain(c,w,h,false,.92);c.restore();
 if(trim){
  band(c,x+12,y+12,w-24,h-24,2,null,trim,1.6);
  band(c,x+18,y+18,w-36,h-36,1,null,trim+'91',1)
 }
}
function plate(c,id,x,y,w,h,mat='#f6ecd4'){
 paste(c,x-16,y-16,w+32,h+32,mat,null,223);
 const mount=band(c,x,y,w,h,1);
 art(c,id,mount,x,y,w,h);
 draw(c,mount,gradient(c,x,y,x+w,y+h,'#fff1ca16','#fff3d801','#321f1721'),'#4c331c7d',1.4);
 rule(c,x,y,x+w,y,'#38250876',2.8);rule(c,x,y+h+1,x+w,y+h+1,'#fffaf192',2);
}
function titleLines(c,value,x,y,width,limit,ink){if(value===null)return;
 // Split a long title at a space or between CJK glyphs before reducing size.
 const letters=Array.from(value);
 const measure=(s,fs)=>{c.font='600 '+fs+'px '+hand;return c.measureText(s).width};
 c.save();
 const tracking=letters.length>12?1.1:2.8;
 if('letterSpacing' in c)c.letterSpacing=tracking+'px';
 let lines=[value];
 if(measure(value,limit*.77)>width && letters.length>6){
  const middle=letters.length/2;
  let best=Math.ceil(middle),cost=Infinity;
  for(let i=1;i<letters.length;i++){
   const left=letters.slice(0,i).join(''),right=letters.slice(i).join('');
   const word=/[a-z0-9]/i.test(letters[i-1])&&/[a-z0-9]/i.test(letters[i]);
   const n=Math.abs(measure(left,limit)-measure(right,limit))+(word?limit*3:0);
   if(n<cost){cost=n;best=i}
  }
  lines=[letters.slice(0,best).join('').trim(),letters.slice(best).join('').trim()]
 }
 const size=Math.min(lines.length>1?limit*.76:limit,...lines.map(s=>limit*width/Math.max(1,measure(s,limit))));
 lines.forEach((s,i)=>text(c,s,x,y+(i-(lines.length-1)/2)*size*1.21,size,ink,width,hand,600,tracking));
 c.restore()
}
function dedication(c,x,y,w,to,from,ink){
 if(!to&&!from)return;
 const words=[to?'致 '+to:'',from?from+' 亲制':''].filter(Boolean);
 if(words.join('').length>16 && words.length===2){
  words.forEach((s,i)=>text(c,s,x,y-14+i*30,24,ink,w,serif,500,1))
 }else text(c,words.join('　·　'),x,y,26,ink,w,serif,500,1.6)
}
function binding(c,k,color){
 const metal=gold(c),front=72;
 // The long shallow highlight and the narrow dark channel separate the two boards.
 rect(c,0,0,front,1050,color);
 rect(c,0,0,104,1050,gradient(c,0,0,104,0,'#180d15bd','#fff7da48','#ffe9b911','#140d113f','#0003','#19100e95','#fff4cd22','#ffffff00'));
 rect(c,53,0,31,1050,gradient(c,53,0,84,0,'#150a0e00','#17080742','#130e108c','#2919102f','#ffefd830','#f5ebc300'));
 rule(c,71,0,71,1050,'#08030448',2.4);rule(c,76,0,76,1050,'#fff8dc36',2);
 const stitch=k===5;
 if(stitch){
  for(const y of [63,294,525,756,987]){
   ring(c,40,y,8,'#201d15','#f2eace65',3);
   for(const [dy,col] of [[3,'#20130d85'],[0,'#fff6d6'],[-2,'#c4ac83']]){
    rule(c,0,y+dy,40,y+dy,col,dy===-2?1.5:6);
    if(y>63)rule(c,40+dy,y-231,40+dy,y,col,dy===-2?1.5:5.5)
   }
  }
 }else{
  for(const y of [72,939]){
   rule(c,4,y,47,y,metal,4);rule(c,4,y+9,47,y+9,'#ffe1a6a8',1.5);
   rule(c,4,y+33,47,y+33,metal,3)
  }
  for(let i=0;i<89;i++){const y=12+i*11.6;rule(c,58,y,58,y+5,'#f0ce9880',1.5)}
 }
 grain(c,800,1050,true,.65);
 rect(c,0,0,800,1050,gradient(c,22,0,780,1050,'#fffceb26','#ffeedd00','#2a181015'));
 rect(c,786,0,14,1050,gradient(c,786,0,800,0,'#fff8c400','#fffce634','#3e28164f','#210b0ba6'));
 rect(c,0,0,800,11,gradient(c,0,0,0,11,'#1e110c70','#fffce96f','#fff9cb00'));
 rect(c,0,1037,800,13,gradient(c,0,1037,0,1050,'#341b1100','#32181450','#1d0b10b3'))
}
// Two hand-printed sets. Everything is drawn in print coordinates, including
// the paper, so cut-outs stay sharp when the same artwork is exported.
function meadow(c,x,y,z,a=0){
 at(c,x,y,z,a,()=>{
  const rng=seeded(113);
  for(let i=0;i<7;i++){
   const u=(i-3)*41+9*rng(),v=-83-136*rng();
   const stem=i%2?'#677353':'#324f48';
   draw(c,'M0 0Q'+[u*.35,v*.77,u,v].join(' '),null,stem,2.9);
   for(let j=2;j<5;j++){
    const t=j/5;
    at(c,u*(.7*t+.3*t*t),v*(1.54*t-.54*t*t),1.6-t,(j%2?.8:-.8)+.13*i-.4,()=>{
     draw(c,'M0 0Q-4 -38 1 -49Q14 -20 0 0Z',stem);
     rule(c,1,-38,1,0,'#cdba79',.8)
    })
   }
   at(c,u,v,14+rng()*26,i,()=>{
    for(let p=0;p<17;p++){
     c.rotate(τ/17);
     const t=.73+rng()*.35;
     draw(c,'M0 0Q-.29 -'+t+' 0 -'+t+'Q.19 -'+t+' 0 0',p%2?'#fff9e9':'#fffae0','#c497575d',.026)
    }
    ring(c,0,0,.23,'#bc7128');
    for(let p=0;p<30;p++){const r=.21*rng(),a=τ*rng();ring(c,r*cos(a),r*sin(a),.039,p%2?'#efb038':'#f6cf66')}
   })
  }
 })
}
function bee(c,x,y,z){
 at(c,x,y,z,-.37,()=>{
  draw(c,'M-3 8C-51 -3 -45 -36 -24 -29Q-10 -26 -3 8M1 5C-9 -19 1 -49 15 -38Q32 -28 1 5','#fff9ddcb','#9d7543',1.5);
  draw(c,'M-31 -23L-3 6L11 -34M-24 -13L-34 -14M-10 0L-12 -17M8 -19L14 -22',null,'#958351',.9);
  draw(c,'M-27 2C-12 -10 15 -7 11 12Q-3 27 -27 2','#f5bb46','#4b342b',1.2);
  draw(c,'M-18 -1Q-12 7 -18 10M-9 -3Q-3 5 -10 15M0 -3Q7 4 1 15',null,'#4b342b',4.2);
  ring(c,11,4,9,'#3b3024');ring(c,13,2,1.4,'#fff1bd');rule(c,14,-1,22,-12,'#453017',1.5)
 })
}
function fir(c,x,y,h,seed){
 const r=seeded(seed+478),green=['#163f39','#23544b','#3b6454','#749178'];
 at(c,x,y,h/250,0,()=>{
  rule(c,0,0,0,-245,'#4d4331',5);
  for(let i=0;i<19;i++)for(const d of [-1,1]){
   const w=(63-3.1*i)*(.7+.38*r()),yy=-20-i*12+r()*6;
   c.save();c.translate(0,yy);c.scale(d,1);
   const b=new Path2D();b.moveTo(0,-18);
   for(let j=1;j<13;j++)b.lineTo(w*j/12,-18+2.8*j+7*r());
   for(let j=12;j>=0;j--)b.lineTo(w*j/12,5+1.25*j+r()*9);
   draw(c,b,green[i%3]);
   for(let j=1;j<=10;j++){
    const xx=w*j/10,y=-12+j*2.8+4*r();
    rule(c,xx,y,xx+6*r()-1,y+6+9*r(),green[j%4],2.5);
    rule(c,xx-5,y-2,xx+1,y+.7,j%3?'#fff5e0':'#ced8c6',2+4*r())
   }
   c.restore()
  }
 })
}
function cottage(c,x,y,s,church=false){
 at(c,x,y,s,0,()=>{
  const trim='#5f3728';
  if(church){
   rect(c,-19,-96,38,65,'#f6dfaf');rect(c,-19,-96,10,65,'#b98865');
   draw(c,'M-24 -91L0 -157L24 -91Z','#24493f',trim,1.5);
   draw(c,'M-24 -93L0 -157L-12 -92Z','#e8f2db');
   ring(c,0,-157,3,'#e6ba54');ring(c,0,-81,8,trim);ring(c,0,-81,6,'#ffdc76')
  }else rect(c,39,-72,10,35,trim);
  draw(c,'M-35 0V-36L0 -61L35 -36V0Z',church?'#fbebc1':'#ac493e',trim,2);
  rect(c,35,-37,41,37,church?'#c29768':'#863834');
  for(let i=1;i<7;i++)rule(c,-34,-i*5,75,-i*5,'#4728204a',1.1);
  draw(c,'M-41 -33L0 -68H44L84 -33H34L0 -56Z','#5a3829',trim,2);
  draw(c,'M-43 -36L0 -74H44L84 -36L36 -36L0 -63Z','#f6f7e6','#b9c2b7',1.4);
  rect(c,-7,-24,14,24,trim);
  for(const xx of [-22,21,50,64]){
   rect(c,xx-5,-25,10,15,'#ffe089');rule(c,xx,-25,xx,-10,trim,.9);rule(c,xx-5,-18,xx+5,-18,trim,1.2);
   const glow=c.createRadialGradient(xx,-18,2,xx,-18,16);glow.addColorStop(0,'#ffd4698f');glow.addColorStop(1,'#ffc04300');rect(c,xx-16,-34,32,32,glow)
  }
  draw(c,'M-48 -3Q-8 1 32 -3T96 -6L86 4L-34 2Z','#fff8ec')
 })
}
function village(c,x,y,z){
 at(c,x,y,z,0,()=>{
  const r=seeded(520);
  draw(c,'M0 0Q110 -90 335 -45T800 -71V120H0Z','#a5b9a8');
  for(let j=0;j<42;j++){
   const u=r()*800,v=-17-16*cos(u/110),h=24+75*r();
   draw(c,'M'+u+' '+(v-h)+'l'+[h*.24,h,-h*.48,0].join(' ')+'Z',j%2?'#687f74':'#58796c')
  }
  draw(c,'M0 -15Q70 -36 291 -15T800 -39V170H0Z','#eeeedd');
  cottage(c,315,-10,.74);cottage(c,458,13,1.1,true);
  fir(c,561,10,135,11);cottage(c,599,29,.79);
  draw(c,'M0 3Q125 -1 360 23T800 -13V205H0Z','#d1dfd6');
  cottage(c,214,44,1.23);fir(c,151,54,194,12);fir(c,321,40,96,8);
  draw(c,'M0 25Q239 81 495 46T800 26V204H0Z','#fffae8');
  draw(c,'M495 30Q333 49 438 80T404 186L268 186Q509 122 394 84T495 30Z','#c2d3cb');
  fir(c,65,91,337,31);fir(c,720,102,389,37);fir(c,659,109,221,72);
  draw(c,'M0 70Q195 124 232 164L0 201ZM800 82Q678 145 468 151L800 186Z','#cfdcd2')
 })
}
// One 800 x 1050 leaf. The renderer mirrors the second leaf in a spread.
function printedLeaf(c,k,side,sheet){
 const winter=k===9,ink=winter?'#97423a':'#416555',gilt='#ae864f';
 c.save();
 rect(c,0,0,800,1050,gradient(c,0,0,600,1050,winter?'#ead5b8':'#eddcbf','#fff9e9',winter?'#f6e6d0':'#e9edd7'));
 grain(c,800,1050,false,.65);
 for(const [d,color] of [[30,ink],[36,gilt]])band(c,d,d,800-d*2,1050-d*2,6,null,color+'af',d===30?2:1);
 if(!side)for(let y=223;y<910;y+=49)rule(c,85,y,715,y,ink+'38',1.05);
 if(winter){
  if(side){
   village(c,38,905,.91);pine(c,56,51,.84,2.08,'#356149');
   for(let i=1;i<9;i++)snow(c,90*i,86+(i%3)*28,7+(i%4)*3,'#a57a41ad')
  }else{
   pine(c,742,49,.52,-2.1,'#28553f');pine(c,63,52,.4,2.48,'#28553f');
   rule(c,86,933,332,933,gilt);rule(c,468,933,714,933,gilt);
   if(sheet){cottage(c,394,948,.62,true);fir(c,355,952,68,27);fir(c,451,955,92,9)}
   else snow(c,400,933,30,ink)
  }
 }else{
  const z=side ? .97 : .52;
  meadow(c,147,1012,z,-.08);
  spray(c,759,49,.57,-2.05,'#76805d',gilt);
  bee(c,side?271:219,side?781:907,.64)
 }
 c.restore()
}
function book(k,title,to,from,z=1){
 const [bg,,,,,id,caption]=designs[k],c=page(800,1050,z),metal=gold(c),cream='#ffefce',x=434;
 const frame=(col,inset=37,r=4)=>{
  band(c,75+inset,inset,725-2*inset,1050-2*inset,r,null,col,2.5);
  band(c,83+inset,inset+8,709-2*inset,1034-2*inset,Math.max(1,r-8),null,col,1)
 };
 const legend=(y,ink=cream)=>text(c,caption,x,y,22,ink,558,serif,500,6);
 const taped=(y,ink='#384f43',paper='#f7f0d9',trim='#a18a5d',width=552)=>{
  if(title===null){if(to||from){paste(c,x-width/2,y+58,width,87,paper,trim,k);dedication(c,x,y+101,width-64,to,from,ink)}return}
  const byline=to||from,h=byline?232:179;
  paste(c,x-width/2,y-h/2,width,h,paper,trim,k);
  titleLines(c,title,x,y-(byline?29:0),width-79,63,ink);
  if(byline)dedication(c,x,y+62,width-90,to,from,ink);
 };
 const foil=(y,ink=cream)=>{
  c.save();c.shadowColor='#210d08a3';c.shadowOffsetY=2*z;
  titleLines(c,title,x,y,567,66,ink);
  dedication(c,x,y+102,555,to,from,ink);
  c.restore()
 };
 const whole=(opacity=1)=>art(c,id,band(c,0,0,800,1050,0),0,0,800,1050,opacity);
 const ground=()=>rect(c,0,0,800,1050,bg);
 ground();
 switch(k){
  case 0:
   frame(metal,35);legend(121);
   for(const side of [-1,1])rule(c,x+side*175,120,x+side*255,120,metal,2);
   plate(c,id,164,206,540,372);
   taped(790,'#183e37','#ebe4c7','#8f784c');
   glint(c,x,960,17,metal);break;
  case 1:
   rect(c,0,0,800,1050,gradient(c,0,0,800,1050,'#2d5446','#648170','#4a5a4e'));
   art(c,id,band(c,0,395,800,655,0),0,395,800,655);
   rect(c,0,395,800,655,gradient(c,0,395,0,1050,'#1036290c','#0b2f1a00','#0e2d277d'));
   rule(c,0,395,800,395,metal,2.6);frame('#ffe9a5b3',24,65);
   at(c,x,200,1,-.014,()=>{c.translate(-x,-200);taped(200,'#274c3e','#faf4df','#9d865b',526)});
   legend(351);break;
  case 2:{
   rect(c,0,0,800,1050,'#a76058');
   for(let j=0;j<21;j++)rule(c,92+j*36,0,92+j*36,1050,'#f7ccc030',11);
   frame('#f0cdaf',31,33);
   const q=new Path2D();q.ellipse(x,345,230,255,0,0,τ);
   draw(c,q,'#f5ddb9',metal,31);draw(c,q,null,'#6e4437',13);
   art(c,id,q,x-230,90,460,510);draw(c,q,null,'#f3d9aa',7);
   for(const side of [-1,1])spray(c,x+side*158,619,.61,side*.92,'#f8debb','#9f675b');
   taped(794,'#623730','#faebd4','#b88165',539);legend(953);break
  }
  case 3:{
   const inset=band(c,0,0,800,645,0);
   art(c,id,inset,0,0,800,645);
   rect(c,0,645,800,405,'#183854');
   for(let i=0;i<2;i++)rule(c,0,648+6*i,800,648+6*i,metal,1.8);
   tides(c,69,947,731,103,71,'#acc0ca61','#193958');
   legend(717);foil(812);break
  }
  case 4:
   rect(c,0,0,800,1050,'#d7bb8c');grain(c,800,1050,false,.65);
   for(let j=0;j<35;j++)rule(c,75,j*31,800,j*31,'#54331120',1);
   stripes(c,111,32,652,14,30);stripes(c,111,1003,652,14,30);
   legend(126,'#684638');
   at(c,x,391,1,-.059,()=>{
    plate(c,id,-261,-176,522,352);
    draw(c,deckle(-79,-219,163,52,516,5),'#ede1b9ab','#bd956863',1)
   });
   at(c,644,557,1,.16,()=>{
    const ink='#7c311cc7';
    for(let i=-2;i<=2;i++)draw(c,'M-177 '+(i*13)+'q34 10 65 0t65 0',null,ink,3);
    for(const r of [63,73])ring(c,0,0,r,null,ink,3);
    text(c,'POST',0,-17,26,ink,96,serif,600,2);text(c,'旅 途',0,16,21,ink,90,serif,600)
   });
   taped(798,'#50352a','#f7e9c9','#947554');break;
  case 5:{
   whole(.97);
   rect(c,0,0,800,1050,gradient(c,0,0,0,1050,'#fbefc848','#fff6dd24','#e2d7b459'));
   if(/^[一-龯々〇]{1,8}$/.test(title)){
    const chars=Array.from(title),size=Math.min(60,501/chars.length);
    const h=Math.max(268,chars.length*size*1.14+94);
    paste(c,569,61,145,h,'#f6f1dd','#536054',67);
    chars.forEach((s,i)=>text(c,s,642,61+h/2+(i-(chars.length-1)/2)*size*1.14,size,'#30392d',100,hand,600));
    if(to||from){paste(c,163,860,538,113,'#eee9d5','#736e58',44);dedication(c,432,917,484,to,from,'#384134')}
   }else taped(233,'#354639','#f6f1dd','#797c60');
   break
  }
  case 6:
   whole();
   rect(c,0,0,800,1050,gradient(c,0,0,0,1050,'#31194421','#31194400','#26203e50'));
   frame('#fff2babb',27);
   rect(c,0,629,800,273,'#2c163855');
   rect(c,0,626,800,269,'#f2e9d4');
   for(const yy of [640,881])rule(c,0,yy,800,yy,'#795c4b',2);
   legend(669,'#624767');titleLines(c,title,x,to||from?749:783,557,62,'#362945');
   dedication(c,x,841,558,to,from,'#5f4167');break;
  case 7:{
   rect(c,0,0,800,1050,gradient(c,0,0,0,1050,'#17213d','#254563','#191e36'));
   sky(c,800,1050,91);frame(metal);
   const moon=ring(c,x,369,241,null,metal,5);
   art(c,id,moon,x-241,128,482,482);
   ring(c,x+68,223,40,'#f7db91d6','#fff0cabb',2);
   ring(c,x,369,254,null,'#f3d080b0',2);
   for(let j=0;j<12;j++)glint(c,x+263*cos(τ*j/12),369+263*sin(τ*j/12),j%3?7:19,metal);
   legend(706);foil(813);break
  }
  case 8:
   rect(c,0,0,800,1050,gradient(c,80,60,740,1010,'#fdf2df','#ece0ef','#978fb8'));
   for(let j=0;j<10;j++)wisteria(c,75+80*j,6,1.4+.73*cos(j*2.25)+.2*(j%3));
   frame('#826987ad',27,95);
   taped(534,'#513a52','#fff5e3','#907457');legend(714,'#543453');
   for(let j=-1;j<=1;j+=2)for(let i=0;i<3;i++)spray(c,x+j*106,933,.8+.12*i,j*(.41+.51*i),'#68785d','#c2caa9');
   daisy(c,x,890,43,'#81679c','#fbdfa2',6);break;
  case 9:{
   rect(c,0,0,800,1050,gradient(c,0,0,40,1000,'#113e35','#1e554c','#446b5e','#dae4d4'));
   sky(c,800,760,512);
   c.save();c.clip(band(c,98,31,681,988,6));
   village(c,94,819,.93);
   rect(c,94,1007,686,16,'#e1e3d5');
   c.restore();
   frame(metal,21,5);frame(metal,30,3);
   for(const d of [-1,1]){
    pine(c,x+d*304,64,.92,-d*2.06,'#9b9b61');
    pine(c,x+d*303,986,.78,-d*.86,'#1a483c')
   }
   snow(c,x,79,31,cream);
   for(const [u,v,r] of [[221,350,21],[531,397,15],[627,273,33],[350,467,17]])glint(c,u,v,r,'#ffe6a9');
   if(title)titleLines(c,title,x,223,524,59,cream);
   dedication(c,x,933,500,to,from,'#304837');break
  }
  case 12:{
   frame(metal,29,26);frame('#eac984',42,17);
   const plate=new Path2D();plate.ellipse(x,404,231,259,0,0,τ);
   draw(c,plate,gradient(c,0,160,0,710,'#f3e5c5','#f9f2d8','#bdc398'),metal,14);
   c.save();c.clip(plate);
   meadow(c,429,652,1.68,-.07);bee(c,520,277,1.36);bee(c,309,376,.74);
   c.restore();draw(c,plate,null,'#51472e',2);
   for(const d of [-1,1])spray(c,x+d*157,674,.8,d*.88,'#bda563','#e9d08e');
   legend(110);taped(817,'#344c37','#f9efd4','#c68e51',533);glint(c,x,962,16,metal);break
  }
  case 10:
   frame('#f5d29c',30);
   for(let j=0;j<22;j++)for(let i=0;i<18;i++)glint(c,120+i*36,63+j*44,5,'#ffd79863');
   ring(c,x,363,261,'#783c28',metal,4);lotus(c,x,363,242);
   for(let i=0;i<4;i++)glint(c,x+271*cos(π/2*i),363+271*sin(π/2*i),15,metal);
   taped(796,'#ffe5ae','#18483f','#c6ac77');break;
  case 11:
   sky(c,800,1050,211);frame(metal,32,58);
   rule(c,x,47,x,635,'#c8aa7585',2);rule(c,115,369,758,369,'#c8aa7591',2);
   ring(c,x,369,261,bg,metal,2);stars(c,x,369,246);glint(c,x,369,38,'#ffe6a8');
   legend(710);foil(808);break
 }
 const spine=['#134744','#234936','#733d3a','#102e47','#704533','#3f5345','#452f4a','#141e34','#66587a','#103932','#164846','#132737','#2d4a3c'];
 binding(c,k,spine[k]);return c.canvas
}
function airmail(c){
 for(const y of [7,671])stripes(c,9,y,1182,21,50);
 for(const x of [7,1172])stripes(c,x,31,21,638,50)
}
function botanical(c,key){
 for(const d of [-1,1]){const x=600+494*d;
  if(d===1&&key!==9){if(key===1)daisy(c,984,606,24,'#fff9e1','#d09a48');continue}
  if(key===0||key===2){
   const ink=key===0?'#878956':'#8c8460';
   spray(c,x,606,.86,d*.05,ink,'#e1cf98');spray(c,x,612,.87,-d*1.24,ink,'#f1dfa7');
   if(key===2){rose(c,x-d*58,575,54);rose(c,x,521,38)}
  }else if(key===1){
   at(c,x-d*70,552,1,d*.06,()=>{
    for(let j=0;j<6;j++){
     const p=new Path2D();p.ellipse(0,0,52+j*17,16+j*7,0,.28+j*.3,τ-.71);draw(c,p,null,j%2?'#42796fa5':'#fff1c7',2.7)
    }
    for(let j=-3;j<=3;j++)at(c,0,8,1,j*.48,()=>{
     draw(c,'M0 0Q-34 -17 0 -87Q34 -17 0 0Z',j%2?'#f5d3d0':'#fff8e6','#ab7779',1.5)
    });
    for(let j=-2;j<=2;j++)at(c,0,8,.57,j*.5,()=>{
     draw(c,'M0 0Q-25 -14 0 -59Q25 -14 0 0Z','#ffe0a2','#c68748',1.5)
    })
   })
  }else if(key===9){
   pine(c,x,631,1.12,d*.18,'#284a34');pine(c,x,631,.99,-d*1.36,'#234635')
  }
 }
}
function body(c,k,to,from){
 const [,paper,,ink,trim,id]=designs[k],dark=[7,11].includes(k);
 rect(c,0,0,1200,700,paper);
 const side=new Path2D('M0 3L630 443L0 700Z M1200 3L570 443L1200 700Z');
 if(id&&k!==7)art(c,id,side,0,0,1200,700,k===5 ? .43 : .18);
 if(k===9)rect(c,0,0,1200,700,gradient(c,0,90,0,620,'#eae2cd','#94ac9e','#e8edde'));
 if(k===12){meadow(c,198,691,1.37,.14);bee(c,380,433,1.1)}
 if(dark)sky(c,1200,700,398+k);
 draw(c,side,gradient(c,0,0,1200,0,'#ffefd41a','#4d2a1159','#fff9de20'));
 // Outside pocket. Its bevels and shadow are part of the base below the flap.
 const z=c.getTransform().a;
 const p=new Path2D('M-3 700L549 258Q600 216 651 258L1203 700Z');
 c.save();c.shadowColor='#3420129c';c.shadowBlur=11*z;c.shadowOffsetY=-4*z;draw(c,p,k===9?'#fcf3e848':k===12?'#f9f1d5ac':paper);c.restore();
 draw(c,p,gradient(c,534,236,560,700,'#301a101b','#fffbe818','#fff9ef21'),dark?'#ffecc950':'#fffbecbf',3);
 if(k===9)village(c,0,526,1.5);
 if(k===3)tides(c,0,639,1200,61,78,'#e3ebd8aa','#3b687e');
 if(k===4)airmail(c);
 if(k===7||k===11){
  const x=151;
  if(k===7)at(c,x,476,.8,0,()=>{draw(c,'M0 -88A87 87 0 1 0 83 19Q-37 52 0 -88Z',trim);glint(c,37,-35,33,trim)});
  else stars(c,x,459,89)
 }
 if(k===10){lotus(c,161,459,94);spray(c,1121,632,.91,-.93,'#dcb565','#ffe9a9')}
 if(k===12)spray(c,1127,622,.79,-.52,'#758558','#cc9c46');
 if(k===8)for(let j=0;j<3;j++)wisteria(c,1165-j*64,185+j*47,j?1.14:1.74);
 if(k===6)for(let n=0;n<12;n++)rule(c,65,651,65+207*sin(n*π/22),651-207*cos(n*π/22),trim,2);
 if(k!==9)botanical(c,k);
 // Fold highlights, impressed seam and lifted paper at the pocket corners.
 draw(c,'M0 694L545 256Q600 214 655 256L1200 694',null,'#57372240',1.6);
 draw(c,'M0 701L548 261Q600 219 652 261L1200 701',null,'#fff7e59c',2);
 rect(c,0,0,1200,700,gradient(c,0,0,0,700,'#38221117','#fff8eb1c','#fff5d500','#442b161d'));
 const inset=k===4?41:21;
 band(c,inset,inset,1200-2*inset,700-2*inset,6,null,trim+'d6',1.6);
 if(k!==9&&given(to)&&(!from || given(from).length<8))for(const d of [-1,1])rule(c,600+170*d,608,600+268*d,608,trim,1.5);
 if(k===9&&given(to)){
  c.save();c.shadowColor='#fffaec';c.shadowBlur=9;
  text(c,given(to)+'　亲启',600,from?572:606,52,ink,603,hand,600,3.8);c.restore()
 }else text(c,given(to)?given(to)+'　亲启':'',600,from?526:545,59,ink,614,hand,600,3.8);
 if(from)text(c,'来自 '+given(from),600,k===9?640:604,29,ink,483,serif,500,1.4);
 grain(c,1200,700,false,.98);
 rect(c,0,0,1200,700,gradient(c,31,0,1075,700,'#fffcee1f','#fffcef00','#5c321720'));
 for(const [x,y,u,v] of [[0,0,10,0],[1200,0,1190,0],[0,700,0,687]]){
  rect(c,0,0,1200,700,gradient(c,x,y,u,v,'#381c1346','#fff7d71d','#f6efdf00'))
 }
}
function lid(c,k,title){
 const [,,paper,ink,trim,id]=designs[k],z=c.getTransform().a;
 const flap=new Path2D('M0 0H1200V5L641 389Q600 417 559 389L0 5Z');
 c.save();c.shadowColor='#31140980';c.shadowOffsetY=9*z;c.shadowBlur=19*z;draw(c,flap,paper);c.restore();
 c.save();c.clip(flap);
 if(id){
  art(c,id,flap,0,0,1200,413,k===0 ? .62 : k===5 ? .64 : .83);
  rect(c,0,0,1200,426,gradient(c,112,0,20,408,'#fffaf016',paper+'30',paper+'c7'))
 }
 if(k===4)airmail(c);
 if(k===11){sky(c,1200,410,162);stars(c,600,-108,395)}
 if(k===8)for(let i=0;i<12;i++)wisteria(c,118+i*85,-24,.84+.34*sin(i*2.34));
 if(k===10)for(let j=0;j<7;j++)lotus(c,j*135+194,0,95);
 if(k===9){
  for(const d of [-1,1])for(let i=0;i<3;i++)pine(c,600+d*(471-i*84),12,.66+i*.08,-d*(2.26+i*.14),'#214438');
  snow(c,600,301,38,'#b18b4a');
  for(const d of [-1,1])glint(c,600+d*56,299,10,'#ba8141')
 }
 if(k===12){
  spray(c,825,7,.75,-2.12,'#587153','#b8a561');bee(c,423,89,.78);
  meadow(c,854,-18,.77,3.35)
 }
 if(k===7)for(const [x,y] of [[857,121],[811,99],[748,153],[709,194],[660,189]])glint(c,x,y,12,trim);
 if(k===10)rect(c,0,0,1200,412,gradient(c,0,0,0,412,'#f9d68a28','#bd6a2b34','#83421c85'));
 grain(c,1200,421,false,.94);
 const edge=k===4?41:17;
 draw(c,'M0 '+edge+'H1200M60 12L571 361Q600 383 629 361L1140 12',null,'#fff4d9c4',2.1);
 rect(c,0,0,1200,427,gradient(c,0,0,48,427,'#fffdf518','#ffe6bc09','#39100f27'));
 if(title)titleLines(c,title,600,125,520,52,[7,10,11].includes(k)?'#ffefcc':ink);
 draw(c,flap,null,'#fff5ded1',4);c.restore()
}
function letter(k,stamp,title,to,from,z,layers=false){
 const b=page(1200,700,z),f=page(1200,700,z);
 body(b,k,to,from);lid(f,k,title);
 const parts=layers?{base:image(b.canvas),flap:image(f.canvas),seal:stamp?image(stamp):''}:null;
 b.drawImage(f.canvas,0,0,1200,700);
 if(stamp){
  b.shadowColor='#30100a77';b.shadowOffsetX=z*3;b.shadowOffsetY=z*7;b.shadowBlur=z*9;
  b.drawImage(stamp,492,235,216,216)
 }
 return {cv:b.canvas,parts}
}
function image(cv){
 if(!cv.toDataURL){
  const layer=document.createElement('canvas');
  layer.width=cv.naturalWidth||cv.width;layer.height=cv.naturalHeight||cv.height;
  layer.getContext('2d').drawImage(cv,0,0);cv=layer
 }
 return cv.toDataURL('image/webp',.94)}
function render(options,theme,_recipient,_sender,pageTitle='',overlay){
 // Letter metadata stays inside. Only explicit cover layers are printed.
 const to='',from='';
 const o=normalize(options),mode=o.mode,isBook=mode==='book',k=isBook?coverNo(o,theme):o.envelope;
 const rec=coverArt.get(designs[k][5])?.v,title=displayTitle(o,pageTitle);
 const pack=window.JournalPacks.find(p=>p.assets.some(a=>a.id===(isBook?o.coverId:o.envelopeId)));
 const credit=pack?[pack.name,pack.author,pack.license].join(' · '):rec?['装帧 · '+rec.title,rec.artist,rec.credit,rec.source].filter(Boolean).join(' · '):'';
 if(overlay){
  const a=surface(options,theme,to,from),c=page(a.front.width,a.front.height);
  c.drawImage(a.front,0,0);c.drawImage(overlay,0,0);
  if(!isBook&&a.stamp instanceof HTMLCanvasElement)c.drawImage(a.stamp,492,235,216,216);
  if(isBook)return {mode,title,image:image(c.canvas),credit};
  const b=page(1200,700),f=page(1200,700);
  b.drawImage(a.b,0,0);f.drawImage(a.f,0,0);
  const clip=new Path2D('M0 0H1200V5L641 389Q600 417 559 389L0 5Z');
  f.clip(clip);f.drawImage(overlay,0,0);b.save();b.beginPath();b.rect(0,0,1200,700);
  const inv=new Path2D();inv.rect(0,0,1200,700);inv.addPath(clip);b.clip(inv,'evenodd');b.drawImage(overlay,0,0);b.restore();
  return {mode,title,image:image(c.canvas),...(a.parts?{inside:image(a.parts.inside),back:image(a.parts.back)}:{}),base:image(b.canvas),flap:image(f.canvas),seal:a.stamp?image(a.stamp):'',credit}
 }
 if(isBook)return {mode,title,image:image(book(k,title,to,from)),credit};
 const stamp=sealImages.get(o.seal);
 if(o.seal!==null && seals.length && !(stamp instanceof HTMLCanvasElement))throw Error('正在准备火漆图像，请稍后再试。');
 const {cv,parts}=letter(k,stamp,title,to,from,1,true);
 return {mode,title,image:image(cv),credit,...parts}
}
const external=new Map(),loading=new Map();
function loadExtra(a,priority){
 if(external.has(a.id))return Promise.resolve();
 if(!loading.has(a.id)){
  const request=loadImage(a.src,priority).then(im=>{external.set(a.id,im)}).finally(()=>loading.delete(a.id));
  loading.set(a.id,request)
 }
 return loading.get(a.id)
}
const envParts=new Map();
async function loadParts(id){
 if(envParts.has(id))return;
 const config=Edition.envelopes.get(id);
 const parts=await Promise.all(['back','inside','flap','pocket','shadow'].map(async key=>[key,await loadImage(Edition.url(config.layers[key]),'high')]));
 envParts.set(id,Object.fromEntries(parts))
}
function layout(opts,theme){
 const o=normalize(opts),isBook=o.mode==='book',k=coverNo(o,theme);
 const night=[3,7,9,10,11].includes(k);
 const plate=isBook&&(![3,6,7,9,11].includes(k)||o.coverId);
 const w=isBook?800:1200,h=isBook?1050:700;
 const title={center:true,role:'coverTitle',type:'text',x:isBook?434:600,y:isBook?(o.coverId?780:[770,175,768,812,770,208,752,813,502,223,771,808,817][k]):125,
 w:isBook?520:469,h:isBook?135:110,size:isBook?58:48,r:0,bold:true,face:hand,
 color:(isBook?night&&!o.coverId:!o.envelopeId&&[7,10,11].includes(o.envelope))?'#ffedc7':'#353b30',plate:plate?(isBook&&night&&!o.coverId?'#194b42':'#fff6e0'):null};
 const config=isBook?Edition.covers.get(o.coverId):Edition.envelopes.get(o.envelopeId);
 if(config){const [x,y,width,height]=config.title;Object.assign(title,{x:x+width/2,y:y+height/2,w:width,h:height,color:config.ink||title.color,plate:null})}
 return {w,h,title}
}
let last;
function surface(opts,theme){
 const to='',from='';
 const o=normalize(opts),isBook=o.mode==='book',k=isBook?coverNo(o,theme):o.envelope;
 const ext=external.get(isBook?o.coverId:o.envelopeId),stamp=sealImages.get(o.seal);
 const key=JSON.stringify([k,o.mode,to,from,o.coverId,o.envelopeId,!!ext,envParts.has(o.envelopeId),o.seal,stamp instanceof HTMLCanvasElement,coverArt.size]);
 if(last?.key===key)return last;
 if(isBook){
  const front=ext?page(800,1050).canvas:book(k,null,to,from);
  if(ext){const c=front.getContext('2d');c.drawImage(ext,0,0,800,1050);const spec=Edition.covers.get(o.coverId);
   if(spec){const [x,y,w,h]=spec.author;if(to||from)text(c,[to&&('致 '+given(to)),from&&('来自 '+given(from))].filter(Boolean).join('  ·  '),x+w/2,y+h/2,Math.min(30,h*.65),spec.ink,w,hand,500)}
   else dedication(c,434,910,540,to,from,'#40382e')}
  return last={key,front}
 }
 const b=page(1200,700),f=page(1200,700),c=page(1200,700);
 const parts=envParts.get(o.envelopeId);
 if(parts){
  const config=Edition.envelopes.get(o.envelopeId);
  for(const ctx of [b,f]){ctx.beginPath();ctx.roundRect(0,0,1200,700,config.radius||24);ctx.clip()}
  b.drawImage(parts.pocket,0,0,1200,700);
  f.drawImage(parts.shadow,0,0,1200,700);f.drawImage(parts.flap,0,0,1200,700);
  c.drawImage(parts.back,0,0,1200,700);
  for(const [val,pos] of [[to,config.recipient],[from,config.sender]])if(val){
   const [x,y,w,h]=pos;text(config.onFlap?f:b,given(val),x+w/2,y+h/2,h*.63,config.ink||'#40382e',w,hand,500)
  }
 }else if(ext){
  b.drawImage(ext,0,0,1200,700);
  text(b,given(to)?given(to)+'  亲启':'',600,545,50,'#40382e',600,hand,600);
  if(from)text(b,'来自 '+given(from),600,609,30,'#40382e',540,hand,500);
  f.clip(new Path2D('M0 0H1200V5L641 389Q600 417 559 389L0 5Z'));f.drawImage(ext,0,0,1200,700)
 }else{body(b,k,to,from);lid(f,k,null)}
 c.drawImage(b.canvas,0,0);c.drawImage(f.canvas,0,0);
 if(stamp instanceof HTMLCanvasElement){c.shadowColor='#30100a77';c.shadowOffsetY=6;c.shadowBlur=9;c.drawImage(stamp,492,235,216,216)}
 return last={key,front:c.canvas,parts,b:b.canvas,f:f.canvas,stamp}
}
const instances=new WeakMap();
const button=(str,fn,attr,key)=>{
 const b=el('button','',str);b.type='button';b.addEventListener('click',fn);
 if(attr)b.dataset[attr]=key;
 return b
};
const pressed=(b,value)=>b.setAttribute('aria-pressed',String(value));
function mount(target,options,theme,onChange){
 const root=el('div','wr-shop'),modes=el('div','wr-tabs'),tabs=el('div','wr-tabs wr-category'),grid=el('div','wr-choices');
 let o=normalize(options),t=theme,category='envelope',key='';
 for(const [mode,name] of [['book','手帐'],['letter','书信']])modes.append(button(name,()=>{
   category='envelope';
   if(o.mode!==mode)onChange({mode});else target.onSurface(false)
 },'wrapMode',mode));
 for(const [kind,name] of [['cover','书皮'],['envelope','信封'],['paper','纸张'],['seal','火漆']]){
  tabs.append(button(name,()=>{if(kind==='envelope'||kind==='seal')category=kind;target.onSurface(kind==='paper')},'wrapKind',kind))
 }
 root.append(modes,tabs,grid);target.replaceChildren(root);
 const update=(opts,num)=>{
  o=normalize(opts);t=num;
  const isBook=o.mode==='book',kind=target.dataset.inner==='true'?'paper':isBook?'cover':category;
  root.dataset.mode=o.mode;
  for(const b of modes.children)pressed(b,b.dataset.wrapMode===o.mode);
  for(const b of tabs.children){
   const k=b.dataset.wrapKind;
   b.hidden=k==='cover'?!isBook:k==='paper'?false:isBook;
   if(k==='paper')b.textContent=isBook?'纸张':'信纸';
   pressed(b,k===kind)
  }
  grid.hidden=kind==='paper';if(grid.hidden)return;
  const signature=kind+Assets.holiday;
  if(key!==signature){
   key=signature;grid.replaceChildren();grid.dataset.kind=kind;
   for(const a of Assets.items(kind)){
    const choose=()=>onChange({mode:o.mode},a,b);
    const b=button('',choose,'wrap'+kind[0].toUpperCase()+kind.slice(1),a.n??a.id);
    if(a.src){
     b.addEventListener('pointerenter',()=>warm(a),{once:true});
     b.addEventListener('focus',()=>warm(a),{once:true});
     b.addEventListener('pointerdown',()=>warm(a),{once:true})
    }
    b.dataset.key=a.id;b.dataset.festive=Assets.festive(a);
    b.title=a.name;b.setAttribute('aria-label',a.name);
    if(a.src){const im=new Image();im.alt='';im.loading='lazy';im.src=a.thumb||a.src;b.append(im)}
    else b.append(kind==='cover'?book(a.n,null,'','',.24):letter(a.n,null,null,'','',.22).cv);
    grid.append(b)
   }
   Assets.group(grid);
   // Warm only the first visible row of small wax cutouts. Full-size covers
   // and envelopes are fetched on intent, not whenever the grid opens.
   if(kind==='seal')for(const b of [...grid.querySelectorAll('button')].slice(0,3))warm(Assets.get(b.dataset.key))
  }
  const id=o[kind+'Id']||'builtin-'+kind+'-'+(isBook?coverNo(o,t):o[kind]);
  for(const b of grid.querySelectorAll('button'))pressed(b,b.dataset.key===id)
 };
 instances.set(target,update);update(o,t)
}
function update(target,...data){instances.get(target)?.(...data)}
window.Wrapping={seals,printedLeaf,prepare,surface,thumb:(type,i)=>type==='cover'?book(i,null,'','',.24):letter(i,null,null,'','',.22).cv,layout,render,mount,update,names,normalize,displayTitle,
 // Legacy callers await the entire catalogue. The editor only needs prepare().
 get ready(){return Promise.all([ready,...seals.map((_,i)=>sealReady(i))])}
}
})();
