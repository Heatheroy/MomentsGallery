// No personal material leaves the editor until the maker requests a link.
// Only a sanitized parcel is shared. Never upload the portable HTML or draft.
(()=>{
'use strict';
const store='journal-gift-receipts-1',hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
const list=()=>{try{return JSON.parse(localStorage.getItem(store)||'[]').filter(x=>x.expires>Date.now()&&/^[a-f0-9]{64}$/.test(x.id))}catch{return []}};
const save=items=>{try{localStorage.setItem(store,JSON.stringify(items));return true}catch{return false}};
const titleDate=x=>new Date(x.expires).toLocaleString('zh-CN',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});
const api='/api/gift',headers={'X-Journal':'1'};
const E=(name,cls='',s='')=>{const e=document.createElement(name);e.className=cls;e.textContent=s;return e};
const link=x=>location.origin+'/receive#'+x.id+'.'+x.read;
async function create(data){
 if(!window.isSecureContext||!crypto.subtle)throw Error('请使用安全连接打开拾光画匣。');
 const bytes=await window.GiftCodec.pack(Parcel.giftData(data));
 if(bytes.length+28>32*1024*1024)throw Error('礼物超过 32 MB，请减少照片或音乐后再试。');
 const key=rand(32),iv=rand(12);
 const k=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['encrypt']);
 const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,bytes));
 const body=new Uint8Array(iv.length+encrypted.length);body.set(iv);body.set(encrypted,iv.length);
 const r=await fetch(api,{method:'POST',credentials:'omit',redirect:'error',headers:{...headers,'X-Journal-Size':String(body.length),'Content-Type':'application/octet-stream'},body});
 const info=await r.json().catch(()=>({}));
 if(!r.ok||!Number.isFinite(info?.expires)||![info.id,info.removeKey].every(v=>/^[a-f0-9]{64}$/.test(v)))throw Error(info?.error||'分享链接没有生成，请稍后重试。');
 const receipt={id:info.id,expires:info.expires,removeKey:info.removeKey,read:hex(key),title:data.title};
 receipt.stored=save([receipt,...list()]);return receipt
}
async function revoke(x){
 const r=await fetch(api+'?id='+x.id,{method:'DELETE',credentials:'omit',redirect:'error',headers:{...headers,'X-Remove-Key':x.removeKey}});
 if(!r.ok)throw Error('未能撤回，请检查网络后再试。');
 save(list().filter(a=>a.id!==x.id))
}
// Keep the quiet zone clean. All decoration is painted before the opaque code tile.
const papers=[
 ['雏菊园','#edf0d9','#174939','#6c8855'],
 ['月光曲','#182d50','#182e55','#f5d282'],
 ['樱花笺','#fff0e8','#702f43','#c07a74'],
 ['蓝海岸','#cae9eb','#0b3956','#35869a'],
 ['初雪夜','#21514c','#174439','#e7bc78'],
 ['柠檬茶','#ffefc4','#524018','#b78430'],
 ['青山远','#e1eee4','#183f42','#59837e'],
 ['旧胶片','#322b2a','#2d2521','#e2ac6a'],
 ['猫邮局','#f8dfb5','#4e3128','#aa5235'],
 ['莓果糖','#ffe8e2','#762642','#c15b69']
];
function drawCard(i,code,when,thumb=false){
 const c=E('canvas'),g=c.getContext('2d'),scale=thumb?1/6:1;
 c.width=1080*scale;c.height=1260*scale;g.scale(scale,scale);
 const [,paper,ink,accent]=papers[i],dark=[1,4,7].includes(i),text=dark?'#fff5d9':ink;
 const rect=(x,y,w,h,col,r=0)=>{g.fillStyle=col;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
 const oval=(x,y,w,h,col,a=0)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()};
 const path=(d,col,w)=>{const p=new Path2D(d);if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke(p)}else{g.fillStyle=col;g.fill(p)}};
 const at=(x,y,s,a,fn)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);fn();g.restore()};
 const label=(str,y,size,color,face='serif')=>{g.font='600 '+size+'px '+face;g.fillStyle=color;g.textAlign='center';g.fillText(str,540,y,760)};
 const spark=(x,y,n,color)=>at(x,y,n,0,()=>path('M0 -1 Q.1 -.1 .8 0Q.1 .1 0 1Q-.1 .1 -.8 0Q-.1 -.1 0 -1',color));
 const sprig=(x,y,s,angle,col)=>at(x,y,s,angle,()=>{
  path('M0 0 Q-40 -88 8 -210',col,4);
  for(let n=0;n<4;n++){
   const X=[-10,-15,-11,0][n],Y=-37-39*n;
   oval(X-18,Y-19,12,31,col,-.82);oval(X+17,Y-15,11,29,col,.84)
  }
 });
 const flower=(x,y,s,petals,col,core)=>at(x,y,s,.19,()=>{
  for(let j=0;j<petals;j++)at(0,0,1,Math.PI*2*j/petals,()=>{
   oval(0,-30,petals>6?13:23,27,col);
   path('M0 -9 Q2 -21 0 -38','#a76c4536',2)
  });
  oval(0,0,14,14,core);oval(-3,-4,6,4,'#ffefae')
 });
 let seed=3721+i;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 g.lineCap='round';g.lineJoin='round';
 rect(0,0,1080,1260,paper);
 if(i===0){
  for(let x=0;x<1080;x+=56)rect(x,0,2,1260,'#92b29533');
  for(let y=0;y<1260;y+=56)rect(0,y,1080,2,'#92b29533');
  for(const [x,y,s,a] of [[6,290,1.2,.39],[117,34,.85,1.52],[1056,1099,1.5,-.52],[958,1258,1.16,-1.68],[25,1156,1.3,.6],[1080,80,1,-1.9],[90,800,.8,-.4],[984,551,.98,.12]])sprig(x,y,s,a,accent);
  for(const [x,y,s] of [[105,121,1.26],[202,56,.73],[48,448,.72],[72,930,1.04],[176,1112,1.46],[84,1190,.63],[1004,127,.92],[992,355,.85],[1012,648,1.04],[946,1132,1.38],[845,1186,.64]])flower(x,y,s,10,'#fffef6','#d3a32d')
 }else if(i===1){
  for(let j=0;j<180;j++)oval(random()*1080,random()*1260,2,2,'#faedcfac');
  for(const [x,y,s] of [[231,132,22],[88,408,32],[50,625,13],[978,563,27],[867,47,18],[938,188,15],[1030,278,34],[1017,887,15],[235,1084,18],[164,1160,32],[953,1161,26]])spark(x,y,s,accent);
  oval(102,105,68,68,accent);oval(134,80,63,63,paper);
  for(let n=0;n<3;n++)path('M-50 '+(920+n*24)+' C260 1180 720 800 1110 '+(48+n*30),'#a7bdd565',3);
  for(let n=0;n<9;n++)oval(110*n+58,1267+random()*43,119,79,'#3d577b')
 }else if(i===2){
  for(let n=0;n<3;n++)path('M-80 '+(290+n*10)+'Q108 106 294 '+(37+n*4),'#805748',6);
  path('M1160 907Q976 1021 998 1245M1143 899Q893 1204 756 1194M0 1260Q174 1150 164 1037','#966551',8);
  for(let j=0;j<62;j++)oval(random()*1080,random()*1260,7,16,'#f4b5ac8c',random()*3);
  [[65,190],[147,110],[208,137],[259,62],[992,140],[1000,1000],[934,1119],[879,1191],[65,1181],[122,1142],[103,1104]].forEach(([x,y],j)=>flower(x,y,.6+random()*.68,5,['#fcc9c4','#ee9d9f','#f5acad'][j%3],'#98434c'))
 }else if(i===3){
  oval(917,108,65,65,'#f7a369');
  for(const [x,y,s] of [[97,95,1.2],[205,141,.8],[252,57,.68],[940,323,.9]])at(x,y,s,0,()=>path('M-43 -11Q-20 -13 0 8Q17 -15 47 -13',ink,5));
  for(let n=0;n<7;n++){
   const y=770+90*n;
   path('M0 '+y+'q80 -64 160 0t160 0t160 0t160 0t160 0t160 0t160 0v600H0Z',['#acd9df','#7bc0cd','#4398ae','#317890'][n%4]);
   path('M0 '+y+'q80 -64 160 0t160 0t160 0t160 0t160 0t160 0t160 0','#fff7e4',9)
  }
  at(138,1136,1,-.15,()=>{path('M-87 0H85L53 37H-49Z',ink);path('M-8 -12V-155L-82 -12Z','#fffcec');path('M6 -13V-118L68 -13Z','#e47649')});
  rect(246,1035,588,168,'#fffcefed',9)
 }else if(i===4){
  for(let n=0;n<125;n++){const s=2+random()*6;oval(random()*1080,random()*1260,s,s,'#fffbefcf')}
  for(const [x,y,s] of [[87,104,31],[926,86,45],[1006,170,16],[196,135,17],[109,874,26],[991,612,30]])spark(x,y,s,accent);
  for(const [x,y,s] of [[82,1262,1.4],[170,1260,.72],[22,1060,.88],[993,1256,1.7],[879,1270,.73],[1072,831,1.18],[80,521,.74]]){
   at(x,y,s,0,()=>{
    rect(-7,-50,14,73,accent);
    for(let j=0;j<4;j++)at(0,-110-47*j,1-j*.13,0,()=>{
     path('M0 -60L-84 64Q0 77 84 64Z','#76aa98');path('M0 -60L-63 32L-18 14L10 31L28 17L58 31Z','#fff9ec')
    });
    spark(0,-295,21,accent)
   })
  }
 }else if(i===5||i===9){
  const col=i===5?'#edae3730':'#e26a7736',leaf=i===5?'#478462':'#528164';
  for(let t=0;t<1280;t+=92){rect(t,0,46,1260,col);rect(0,t,1080,46,col)}
  const fruit=()=>{
   if(i===5){
    path('M-84 0C-82 -5 -70 -4 -64 -17Q-46 -74 32 -48C71 -33 60 -12 82 0C80 15 69 8 60 33Q-20 88 -62 24Q-66 9 -84 0','#f8cd42');
    path('M-45 -22Q-27 -45 2 -39','#fff1ad',9);
    oval(44,-62,18,47,leaf,.97);path('M25 -49L71 -77','#9fc883',3)
   }else{
    path('M0 -45C34 -79 80 -44 59 5C42 55 18 74 0 74C-23 74 -52 32 -60 2C-75 -45 -39 -74 0 -45Z','#d74f58');
    path('M0 -44Q-39 -42 -52 -76Q-17 -75 -10 -61Q-15 -79 0 -93Q20 -79 10 -58Q25 -78 52 -71Q38 -48 9 -44L29 -24L0 -34L-28 -20Z',leaf);
    for(let n=0;n<3;n++)for(let m=0;m<4-n;m++)oval(24*m-36+n*12,n*23-9,3,5,'#ffd88f')
   }
  };
  for(const [x,y,s] of [[109,112,1.02],[981,115,.92],[70,478,.63],[1008,789,.67],[123,1133,1.34],[945,1135,1.1]])at(x,y,s,random()*1.55-.76,fruit);
  for(const [x,y,s] of [[225,65,.6],[857,147,.54],[1001,467,.8],[75,877,.67],[212,1057,.72],[852,1198,.66]])flower(x,y,s,6,'#fffdf8','#d9a825');
  rect(264,49,552,113,'#fffdf5e6',56);rect(264,1035,552,168,'#fffdf5ea',36)
 }else if(i===6){
  oval(882,115,68,68,'#c96349');
  for(let n=0;n<7;n++){
   const base=476+n*139;
   g.beginPath();g.moveTo(0,base);
   for(let x=0;x<=1080;x+=6)g.lineTo(x,base+Math.sin(.009*x+n)*116+Math.cos(.032*x-n*.6)*34+random()*18);
   g.lineTo(1080,1260);g.lineTo(0,1260);g.fillStyle='#365e6031';g.fill()
  }
  sprig(39,78,1.06,2.1,'#3c675b');sprig(95,15,.97,1.69,'#7b9182');
  rect(218,1042,644,158,'#e1eee4ee',4);rect(911,1084,66,83,'#b64f38',4);
  at(943,1144,1,-.04,()=>{g.textAlign='center';g.fillStyle='#fff6e0';g.font='48px serif';g.fillText('忆',0,0)})
 }else if(i===7){
  for(let y=20;y<1250;y+=64)for(const x of [20,1009])rect(x,y,48,36,'#ede4cf',5);
  for(const x of [93,984])rect(x,0,3,1260,'#ab755a');
  for(let n=0;n<7;n++)path('M100 '+(175*n)+'L979 '+(175*n),'#ffd4af19',2);
  for(const x of [167,913]){spark(x,113,33,accent);path('M'+(x-33)+' 1104h66l-33 48Z',accent)}
  rect(117,191,846,846,'#ba7952',20)
 }else{
  for(let x=-40;x<1080;x+=90){
   path('M'+x+' 0h41l-22 23h-41Z',x%180===-40?'#b6493c':'#3f6873');
   path('M'+x+' 1260h41l22 -23h-41Z',x%180===-40?'#b6493c':'#3f6873')
  }
  path('M0 659L540 1106L1080 659V1237H0Z','#edc48a');
  path('M0 1237L540 869L1080 1237Z','#ffe8c3');
  at(920,157,1,-.12,()=>{
   path('M-77 37L-70 -90L-26 -59Q0 -66 29 -55L73 -89L80 37Z','#d38244');
   path('M-10 38L-9 -27L-38 40M0 38L27 -14L26 38','#fff3d6');
   oval(-34,-21,5,8,ink);oval(35,-21,5,8,ink);
   path('M-11 -6Q0 4 11 -6M-5 -12H5L0 -7Z',ink,4);
   for(const x of [-1,1])path('M'+(x*51)+' -11l'+(x*44)+' -7M'+(x*49)+' 1l'+(x*44)+' 9',ink,3)
  });
  for(const [x,y,a] of [[112,112,.6],[67,397,-.22],[1004,685,.27],[106,923,-.37],[879,1117,.5],[982,1058,.11]])at(x,y,1,a,()=>{
   oval(0,8,28,21,accent);for(let n=0;n<4;n++)oval(n*21-31,Math.abs(n-1.5)*13-37,8,13,accent)
  })
 }
 for(let n=0;n<3800;n++)rect(random()*1080,random()*1260,random()*3+1,1.6,n%2?'#fffefa40':'#482d2020');
 const gold=dark?'#eec985':'#ae7943';
 g.save();g.letterSpacing='7px';
 label('一份礼物送给你',133,64,text,'"Songti SC","STSong",serif');
 g.restore();
 for(const x of [278,802])spark(x,110,17,gold);
 g.save();g.letterSpacing='3px';label('扫码拆开这份礼物',1102,44,text);g.restore();
 label('拾光画匣  ·  '+when+' 到期',1162,32,text,'sans-serif');
 g.save();g.shadowColor='#38201232';g.shadowOffsetY=10;g.shadowBlur=24;
 rect(125,200,830,830,accent,45);g.restore();
 rect(129,204,822,822,'#fff',42);
 g.save();g.strokeStyle=gold;g.lineWidth=2;g.setLineDash([4,8]);
 g.beginPath();g.roundRect(142,217,796,796,34);g.stroke();g.restore();
 for(const x of [158,922])for(const y of [233,997])spark(x,y,12,gold);
 const count=code.getModuleCount(),m=Math.floor(800/(count+8)),side=m*count;
 const startX=540-Math.floor(side/2),startY=615-Math.floor(side/2);
 const on=(r,c)=>r>=0&&c>=0&&r<count&&c<count&&code.isDark(r,c);
 g.fillStyle=ink;g.beginPath();
 for(let r=0;r<count;r++)for(let c=0;c<count;c++){
  if(!on(r,c)||(r<7&&(c<7||c>=count-7))||(r>=count-7&&c<7))continue;
  const top=on(r-1,c),right=on(r,c+1),bottom=on(r+1,c),left=on(r,c-1);
  const radii=[left||top,right||top,right||bottom,left||bottom].map(joined=>joined?0:m*.28);
  g.roundRect(startX+m*c,startY+m*r,m,m,radii)
 }
 g.fill();
 for(const [x,y] of [[startX,startY],[startX+side-7*m,startY],[startX,startY+side-7*m]]){
  rect(x,y,7*m,7*m,ink,m*1.42);rect(x+m,y+m,5*m,5*m,'#fff',m*.75);
  rect(x+2*m,y+2*m,3*m,3*m,ink,m*.65)
 }
 return c.toDataURL('image/png')
}
// The binding dialog gives all three actions the same lazy book supplier.
const sessions=new WeakMap(),revoked=new Set();
function session(getData){
 if(!sessions.has(getData))sessions.set(getData,{style:0});
 return sessions.get(getData)
}
function valid(x){
 return x&&x.expires>Date.now()&&!revoked.has(x.id)&&(!x.stored||list().some(item=>item.id===x.id))
}
async function obtain(getData){
 const s=session(getData);
 if(valid(s.receipt))return s.receipt;
 if(!s.pending)s.pending=Promise.resolve().then(getData).then(create)
  .then(x=>s.receipt=x).finally(()=>{s.pending=null});
 return s.pending
}
const alive=panel=>panel.isConnected&&document.getElementById('sheet').open;
const status=()=>{const el=E('p','deliveryStatus');el.setAttribute('role','status');return el};
const failure=e=>e instanceof TypeError?'网络暂时无法连接，请稍后重试。':e.message||'操作没有完成，请再试一次。';

function ui({toast,modal,button,fine}){
 const btn=(label,fn,cls='bordered',symbol,id)=>{
  const b=button(label,fn,cls,symbol);if(id)b.id=id;return b
 };
 function actions(...items){const a=E('div','deliveryActions');a.append(...items);return a}
 function del(x,back,cancel){
  const note=status(),submit=btn('确认撤回',async()=>{
   submit.disabled=true;
   try{
    await revoke(x);revoked.add(x.id);
    if(alive(submit)){back();toast('链接和二维码已失效。')}
   }catch(e){note.textContent=failure(e);submit.disabled=false}
  },'main','trash');
  modal('撤回这份礼物？',fine('撤回后，链接和二维码都会失效。已经保存的图片或副本不会消失。'),note,actions(btn('取消',cancel),submit))
 }
 function manage(){
  const box=E('div','receiptList');
  const items=list();
  if(!items.length)box.append(fine('还没有有效的分享链接。'));
  for(const x of items){
   const getData=async()=>{throw Error('这份礼物已到期或被撤回。')};
   session(getData).receipt=x;
   const row=E('div','receipt'),b=btn('',()=>showLink(getData,manage),'grow');
   b.append(E('b','',x.title||'拾光作品'),E('small','',titleDate(x)+' 到期'));
   row.append(b,btn('撤回',()=>del(x,manage,manage),'danger','trash'));box.append(row)
  }
  modal('我发出的礼物',fine('这里仅记录当前浏览器的有效链接。清除浏览器数据前，请先撤回不再需要的礼物。'),box)
 }
 async function prepare(title,getData,back,render){
  const s=session(getData),panel=E('section','deliveryPanel');
  const message=status();message.textContent=valid(s.receipt)?'正在打开礼物…':'正在加密并上传礼物…';
  panel.append(message,btn('返回',back));modal(title,panel);
  try{
   const x=await obtain(getData);
   if(!alive(panel))return;
   panel.replaceChildren();
   render(x,panel);
   if(x.stored===false)panel.append(fine('浏览器无法保存撤回凭据。离开本页后可能无法撤回。'))
  }catch(e){
   if(!alive(panel))return;
   message.textContent=failure(e);
   panel.replaceChildren(message,actions(btn('返回',back),btn('重试',()=>prepare(title,getData,back,render),'main')))
  }
 }
 function showLink(getData,back){
  return prepare('分享链接',getData,back,(x,panel)=>{
   const url=link(x),field=E('textarea','deliveryUrl'),note=status();
   field.readOnly=true;field.rows=4;field.value=url;field.setAttribute('aria-label','完整礼物链接');field.onfocus=()=>field.select();
   const copy=btn('复制链接',async()=>{
    if(!valid(x)){note.textContent='这条链接已失效，请重新生成。';return}
    try{await navigator.clipboard.writeText(url);note.textContent='链接已复制，可以发给收礼人。'}
    catch{field.focus();field.select();note.textContent='请长按或按复制键，复制选中的完整链接。'}
   },'main','copy','copyGiftUrl');
   const card=E('div','deliverySlip');card.append(E('strong','',x.title||'拾光作品'),fine(titleDate(x)+' 到期 · 持有完整链接的人都能阅读'),field);
   panel.append(card,copy,note,
    actions(btn('返回',back),btn('查看二维码',()=>showQr(getData,()=>showLink(getData,back))),btn('撤回链接',()=>del(x,back,()=>showLink(getData,back)),'danger')))
  })
 }
 function showQr(getData,back){
  return prepare('分享二维码',getData,back,(x,panel)=>{
   const s=session(getData),code=qrcode(0,'M');
   code.addData(link(x),'Byte');code.make();
   const poster=E('div','deliveryPoster'),img=new Image(),picker=E('div','deliveryStyles');
   picker.setAttribute('role','group');picker.setAttribute('aria-label','二维码卡片风格');
   const note=status();
   const pick=i=>{
    s.style=i;
    img.src=drawCard(i,code,titleDate(x));img.alt=papers[i][0]+' · 礼物分享二维码';
    Array.from(picker.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
   };
   papers.forEach(([name],i)=>{
    const choice=btn('',()=>pick(i),'deliveryChoice'),thumb=new Image();
    thumb.src=drawCard(i,code,titleDate(x),true);thumb.alt='';
    choice.append(thumb,E('span','',name));picker.append(choice)
   });
   pick(s.style);
   const saveQr=btn('保存二维码 · PNG',()=>{
    if(!valid(x)){note.textContent='二维码已失效，请重新生成。';return}
    const a=E('a');a.download='拾光画匣-'+papers[s.style][0]+'-收礼码.png';a.href=img.src;a.click();
    note.textContent='如果浏览器没有开始下载，可长按上图保存。'
   },'main','download','saveGiftQr');
   poster.append(img,picker);
   panel.append(poster,fine(titleDate(x)+' 到期。拿到二维码的人都能阅读，请只发给收礼人。'),
    actions(btn('返回',back),saveQr),note)
  })
 }
 return {link:showLink,qr:showQr,manage}
}
window.Sender={ui}
})();
