/* One coordinate system for the desk, album thumbnails and exported spreads. */
(()=> {
'use strict';
const W=1600,H=1050, PI=Math.PI, font='"Kaiti SC","STKaiti","楷体_GB2312","KaiTi","Songti SC",serif';
const serif='"Songti SC","STSong","SimSun",serif';
const nightTheme=t=>t===7||t===11;
const typeface=(id,fallback=font)=>id?Lettering.family(id):fallback;
const palettes=[
 ['旅途米白','#fffbee','#1e4c49','#225450','#f7e2a6','#b2c8ac'],
 ['春日浅绿','#f4f6e6','#325242','#668868','#fbebd2','#eabda1'],
 ['晚霞淡粉','#fff2ed','#713d40','#8a514f','#f9ddce','#accac7'],
 ['海盐蓝灰','#f2f7f8','#223f61','#284661','#fcf2d6','#90bad2'],
 ['牛皮邮笺','#eed6a7','#542e1d','#7e4730','#f4e7c4','#b46a47'],
 ['水墨宣纸','#f4f2e7','#284643','#3b5149','#e6ebdc','#95ad9e'],
 ['鸢尾织锦','#f6f0fa','#573955','#80598b','#f1dfef','#baa3ce'],
 ['星河深蓝','#172946','#fff1c6','#101934','#f7dfa0','#d2a961'],
 ...Papery.palettes,
 ['雏菊浅笺','#fcf4e5','#2f533f','#476451','#f4df9c','#b7c49c']
];
const shapes={
 cup:[27,37,313,329,'热咖啡'],boat:[362,112,355,245,'小纸船'],tree:[730,13,355,355,'树枝'],cabin:[1082,65,358,295,'小木屋'],
 flower:[36,402,278,390,'波斯菊'],lotus:[329,436,376,303,'睡莲'],swallow:[727,413,327,321,'飞燕'],orange:[1061,399,375,348,'柿子'],
 dots:[8,845,352,165,'点点胶带'],letter:[389,809,316,230,'信封'],tag:[741,811,366,202,'粉色标签'],spark:[1135,771,251,285,'红星']
};
const sizes={ticket:[440,151,'纪念票根'],stamp:[182,182,'纪念邮戳'],postage:[145,182,'海景邮票'],clip:[65,165,'回形针'],tape:[196,48,'纸胶带'],checks:[196,48,'格纹胶带'],heart:[120,100,'手绘爱心'],stars:[140,100,'星光']};
for(const [k,a] of Object.entries(shapes))sizes[k]=a.slice(2);
function layer(w=W,h=H){
 const v=document.createElement('canvas');v.width=Math.round(w);v.height=Math.round(h);
 const c=v.getContext('2d');c.imageSmoothingQuality='high';return c
}
function fill(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function shadow(c,b,y,color='#33261040',x=0){c.shadowBlur=b;c.shadowColor=color;c.shadowOffsetY=y;c.shadowOffsetX=x}
function path(c,d,f,s,l=1){const p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s){c.lineWidth=l;c.strokeStyle=s;c.stroke(p)}return p}
function linear(c,x,y,x2,y2,...stops){const g=c.createLinearGradient(x,y,x2,y2);stops.forEach(([a,b])=>g.addColorStop(a,b));return g}
function noise(){
 const g=layer(300,260),data=g.getImageData(0,0,300,260);let seed=87;
 const rnd=()=>((seed=16807*seed%2147483647)/2147483647);
 for(let i=0;i<data.data.length;i+=4){const a=rnd();data.data[i]=a<.5?68:255;data.data[i+1]=a<.5?44:254;data.data[i+2]=a<.5?17:236;data.data[i+3]=rnd()*21}
 g.putImageData(data,0,0);
 for(let i=0;i<690;i++){const x=rnd()*300,y=rnd()*260;g.strokeStyle=rnd()>.5?'#fff8d838':'#4c44240d';g.lineWidth=rnd()*1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+6*rnd(),y+5*rnd()-2.5);g.stroke()}
 return g.canvas
}
const texture=noise(),papers=new Map();
function grain(c,w,h,alpha=.6){c.save();c.globalAlpha=alpha;c.fillStyle=c.createPattern(texture,'repeat');c.fillRect(0,0,w,h);c.restore()}
function stipple(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
}
function star(c,x,y,r,color){
 c.save();c.translate(x,y);c.scale(r,r);
 path(c,'M0 -1Q.08 -.12 .82 0Q.1 .06 0 1Q-.1 .09 -.82 0Q-.09 -.1 0 -1Z',color);c.restore()
}
// Mirror the outside margin on each leaf. Keep the drawing deterministic so
// the texture never flickers while dragging objects or exporting a gift.
function pageTexture(c,theme,side,sheet=false){
 c.save();c.lineJoin='round';c.lineCap='round';
 let seed=1717+side*2467;
 const rnd=()=>((seed=16807*seed%2147483647)/2147483647);
 const rule=(x,y,u,v,color,width=1)=>path(c,'M'+x+' '+y+'L'+u+' '+v,null,color,width);
 if(theme===9||theme===12)Wrapping.printedLeaf(c,theme,side,sheet);
 else if(theme>=8)Papery.paper(c,theme,side);
 if(theme===0){
  for(let yy=48;yy<1008;yy+=25)for(let xx=57;xx<800;xx+=25)stipple(c,xx,yy,1.2,'#7964483a')
 }
 if(theme===1){
  for(let y=229;y<972;y+=49)rule(68,y,739,y,'#83977544',1.2);
  rule(78,62,78,938,'#71906940',1.6);
  function sprig(x,y,z,a){
   c.save();c.translate(x,y);c.scale(z,z);c.rotate(a);
   path(c,'M0 0Q43 -57 19 -173',null,'#4e764474',2.4);
   for(let i=0;i<7;i++){
    c.save();c.translate(i<2?14+i*6:27, -24-i*20);c.rotate(i%2 ? .8:-.92);
    path(c,'M0 0Q-17 -20 0 -53Q24 -12 0 0Z',i%2?'#75965f61':'#8ea76969','#4666435c',1.3);
    path(c,'M0 2Q1 -14 0 -42',null,'#54794873',1.3);c.restore()
   }
   c.restore()
  }
  sprig(58,931,1.16,.22);sprig(95,959,.81,.88);
  if(side)sprig(47,188,.78,.35)
 }
 if(theme===2){
  for(let i=0;i<25;i++){
   for(const [width,col] of [[16,'#e8938817'],[1.1,'#c45d6032']]){
    const q=50+i*42;
    rule(30,q,790,q,col,width);if(q<780)rule(q,20,q,1015,col,width)
   }
  }
  c.setLineDash([6,8]);rule(56,42,56,978,'#af5a5d86',2.2);rule(56,978,744,978,'#af5a5d86',2.2);c.setLineDash([]);
  for(let x=120;x<770;x+=129){
   c.save();c.translate(x,967);c.rotate(-.21);
   path(c,'M0 6Q-19 -5 -10 -11Q-5 -14 0 -8Q7 -16 12 -9Q16 -4 0 6Z','#db8c8b78');c.restore()
  }
 }
 if(theme===3){
  for(let x=70;x<760;x+=49)rule(x,45,x,1000,'#4283a324');
  for(let y=73;y<1001;y+=49)rule(43,y,786,y,'#4283a324');
  for(let j=0;j<4;j++){
   let d='M20 1012';
   for(let x=22;x<=820;x+=4){
    const y=922+j*16+10*Math.sin(x/66+j*.81)+9*Math.sin(x/121-2*j);
    d+='L'+x+' '+y
   }
   path(c,d+'L820 1022Z',['#79bcc33f','#63a3b449','#3e8ba366','#216e875c'][j],'#2e7b9b3b',1.8)
  }
  c.translate(684,916);
  path(c,'M-36 -8L30 -6L19 5L-27 3Z','#38698292');
  path(c,'M-4 -14L-4 -54L-34 -16Z','#528ea597');path(c,'M2 -14L2 -46L23 -14Z','#bf705986')
 }
 if(theme===4){
  fill(c,linear(c,0,0,738,962,[0,'#b17b3f3b'],[.4,'#f5dc9d28'],[1,'#a35d3218']),0,0,800,H);
  for(let j=0;j<5500;j++){
   const x=rnd()*800,y=rnd()*1030;
   rule(x,y,x+2+rnd()*7,y+4*rnd()-2,j%2?'#58361220':'#fff0b931',.5+1.7*rnd())
  }
  for(let j=0;j<28;j++){
   const col=j%2?'#94452eaa':'#36586699',y=38+j*36,x=50+j*36;
   rule(47,y+17,56,y+4,col,6);
   if(x<710){rule(x,43,x+11,35,col,6);rule(x,984,x+11,976,col,6)}
  }
  for(let j=0;j<3;j++){c.beginPath();c.arc(747,87,71+j*5,0,PI*2);c.strokeStyle='#91573123';c.lineWidth=2;c.stroke()}
 }
 if(theme===5){
  for(let j=0;j<3900;j++){
   const x=rnd()*800,y=rnd()*1020;
   rule(x,y,x+rnd()*21-8,y+rnd()*21-8,j%3?'#9877511b':'#93846a20',.5+rnd())
  }
  // Three washes of ridgelines meeting a gold horizon.
  for(let j=0;j<3;j++){
   let d='M20 1025';
   for(let x=26;x<=834;x+=3){
    const y=963+j*18-(Math.sin(x/75+j)+1)*32-79*Math.exp(-(((x-179*j-90)/88)**2))+3*Math.sin(x/5)+rnd()*4;
    d+='L'+x+' '+y
   }
   path(c,d+'L834 1025Z',linear(c,0,742,0,1007,[0,'#3e615f61'],[.72,'#4e716842'],[1,'#dee0d746']))
  }
  for(let j=0;j<51;j++)stipple(c,42+720*rnd(),906+76*rnd(),.6+2.2*rnd(),'#b88b419b');
  if(side){
   stipple(c,144,813,40,'#bf553748');
   path(c,'M91 745Q103 741 109 749Q120 740 130 744M132 726Q139 724 143 730Q149 724 157 724',null,'#3c5c59a2',2.5)
  }
 }
 if(theme===6){
  for(let i=-1050;i<830;i+=43){
   rule(i,0,i+1050,1050,'#916dac24',1.25);rule(i,1050,i+1050,0,'#916dac24',1.25)
  }
  for(let x=60;x<760;x+=86)for(let y=34;y<1030;y+=86)star(c,x,y,5,'#9c79ae60');
  for(let j=0;j<2;j++){
   c.save();if(j){c.translate(0,1013);c.scale(1,-1)}
   path(c,'M56 325L56 102Q108 102 108 47L646 47M65 243L65 112Q119 112 119 56L320 56',null,'#ad814f92',2);
   c.translate(75,67);c.rotate(.76);
   for(let k=0;k<8;k++){c.rotate(PI/4);path(c,'M0 0Q-14 -15 0 -27Q15 -15 0 0Z','#bc9aca92','#77558a78',1.3)}
   stipple(c,0,0,6,'#ad794a');c.restore()
  }
 }
 if(theme===7){
  fill(c,linear(c,143,14,506,997,[0,'#203a63'],[.59,'#142845'],[1,'#101837']),0,0,820,H);
  for(let j=0;j<550;j++){
   const x=32+766*rnd(),y=29+980*rnd();
   if(j%29===0)star(c,x,y,4+rnd()*7,'#ffdf8abe');
   else stipple(c,x,y,.42+1.44*rnd(),j%4?'#dceaff69':'#ffe7a7ad')
  }
  for(const group of [[[72,560],[118,615],[71,679],[168,696],[228,726]],[[64,852],[143,924],[248,901],[349,968],[440,918],[486,925],[557,963]],[[627,314],[747,253],[691,151],[739,84]]]){
   group.forEach(([x,y],j)=>{
    if(j)rule(...group[j-1],x,y,'#e6c78488',1.35);
    stipple(c,x,y,4.5,'#efd692de');if(!(j%3))star(c,x,y,13,'#ffe5ab')
   })
  }
  if(side){
   path(c,'M81 78A36 36 0 1 0 130 125Q77 128 81 78Z','#f9d696');star(c,119,90,15,'#ffebc6')
  }
  rule(53,52,53,972,'#f4ca7e6f',1.7);rule(53,977,733,977,'#f4ca7e6f',1.7)
 }
 c.restore()
}
function base(theme){
 if(papers.has(theme))return papers.get(theme);
 const c=layer(),[,paper,ink,cover]=palettes[theme];
 if(theme===9){
  for(let side=0;side<2;side++){
   c.save();if(side){c.translate(W,0);c.scale(-1,1)}pageTexture(c,theme,side);c.restore()
  }
  fill(c,linear(c,751,0,849,0,[0,'#592e1400'],[.47,'#592e1431'],[.5,'#592e146e'],[.53,'#fffce47d'],[1,'#592e1400']),751,0,98,H);
  papers.set(theme,c.canvas);return c.canvas
 }
 c.lineJoin='round';
 c.beginPath();c.roundRect(1,6,1598,1038,30);c.fillStyle=cover;c.fill();
 c.save();c.clip();
 const night=nightTheme(theme);
 fill(c,linear(c,0,0,0,H,[0,'#fffadd35'],[.5,'#fffbea00'],[1,'#19141540']),0,0,W,H);
 if([1,2,6].includes(theme)){
  for(let x=0;x<W;x+=5)fill(c,'#fffbda20',x,0,1,H);
  for(let y=0;y<H;y+=5)fill(c,'#1208121f',0,y,W,1);
 }
 grain(c,W,H,.9);c.restore();
 c.strokeStyle='#feedd078';c.lineWidth=1.4;c.beginPath();c.roundRect(12,17,1576,1016,23);c.setLineDash([8,5]);c.stroke();c.setLineDash([]);
 if(night||theme===6||theme===4){
  c.strokeStyle=night?'#f0c582':'#deb46f';c.lineWidth=2;c.beginPath();c.roundRect(6,11,1588,1027,27);c.stroke()
 }
 for(let i=0;i<2;i++){
  c.save();if(i){c.translate(1600,0);c.scale(-1,1)}
  for(let j=0;j<=9;j++){
   const x=17+j*1.72,y=26+j*.28,b=1025-j*2.5;
   const d='M800 47 Q754 21 622 22 L'+(x+17)+' '+y+' Q'+x+' '+y+' '+x+' '+(y+18)+' L'+x+' '+(b-17)+' Q'+x+' '+b+' '+(x+16)+' '+b+' C360 '+(b-3)+' 710 '+(b-14)+' 800 '+(1035-j*1.86)+'Z';
   if(!j)shadow(c,7,5,'#1309008a');
   const edge=night?(j%2?'#a48153':'#dbbb80'):(j%2?'#eee6d3':'#d8cbb7');
   path(c,d,j===9?paper:edge,night?'#736241':'#bcae91',1);shadow(c,0,0,'transparent');
   if(j===9){c.clip(new Path2D(d));
    pageTexture(c,theme,i);grain(c,W,H,night ? .37 : .68);
    fill(c,linear(c,0,0,800,0,[0,'#62452419'],[.035,'#f8f5df00'],[.80,'#fff8d900'],[.87,night?'#a0c8ff0d':'#fffefa55'],[.93,'#5033140a'],[.981,'#402c1924'],[1,'#1b0b0040']),0,0,800,H);
   }
  }
  c.restore()
 }
 c.save();c.strokeStyle='#5b422237';c.lineWidth=2;c.beginPath();c.moveTo(800,48);c.lineTo(800,1016);c.stroke();c.restore();
 if(papers.size>=4)papers.delete(papers.keys().next().value);
 papers.set(theme,c.canvas);return c.canvas
}
function paperSample(theme){
 const c=layer(170,112);
 if(theme===9){c.drawImage(base(theme),0,0,170,112);return c.canvas}
 c.save();c.scale(.10625,112/1050);
 const [,paper,,cover]=palettes[theme];
 c.beginPath();c.roundRect(0,0,W,H,53);c.fillStyle=cover;c.fill();
 for(let side=0;side<2;side++){
  c.save();if(side){c.translate(W,0);c.scale(-1,1)}
  c.beginPath();c.roundRect(58,59,742,928,36);c.clip();fill(c,paper,0,0,800,H);
  pageTexture(c,theme,side);c.restore()
 }
 fill(c,linear(c,670,0,930,0,[0,'#36201600'],[.5,'#36201644'],[1,'#36201600']),670,72,260,895);
 c.restore();return c.canvas
}
const cache=new Map();
function load(src){
 if(cache.has(src))return Promise.resolve(cache.get(src));
 return new Promise((ok,fail)=>{const im=new Image();im.onload=()=>{cache.set(src,im);ok(im)};im.onerror=()=>fail(Error('图片读取失败，请换一张照片。'));im.src=src})
}
async function ready(pages){await Edition.ready(pages);await Promise.all(pages.filter(p=>p.paperId).map(p=>Assets.loadPaper(p.paperId)));
 const fonts=new Set(pages.flatMap(p=>[p.titleFont,...p.items.map(i=>i.fontId),...(p.anchors||[]).map(i=>i.fontId)]).filter(Boolean));
 await Promise.all([...fonts].map(id=>Lettering.ensure(id)));
 await Promise.all([...new Set(pages.flatMap(p=>p.items.filter(i=>i.src).map(i=>i.src)))].map(load));
}
function trim(pages){
 const keep=new Set(pages.flatMap(p=>p.items.map(i=>i.src)));
 for(const key of cache.keys())if(!keep.has(key))cache.delete(key)
}
let sheet;
async function init(url){sheet=await load(url)}
function bit(c,kind,w,h,info){
 const a=shapes[kind];if(a)c.drawImage(sheet,...a.slice(0,4),0,0,w,h);
 else PaperBits.draw(c,kind,w,h,info)
}
function deco(kind,x,y,width,r=0,extra={}){const [w,h]=sizes[kind];return {type:'deco',kind,x,y,w:width,h:width*h/w,r,...extra}}
function lines(c,text,max){
 const a=[];
 for(const s of text.split('\n')){
  let line='';
  for(const ch of s){
   if(line&&c.measureText(line+ch).width>max&&!/^[，。？！、：；’”）》」』,.!?:;]$/.test(ch)){a.push(line);line=''}
   line+=ch
  }
  a.push(line)
 }
 return a
}
function write(c,s,w,h,opts){
 const {face=font,weight=400,color='#253938',size=38,center=false}=opts;
 let fs=size,a;
 do{c.font=weight+' '+fs+'px '+face;a=lines(c,s,w);if(a.length*fs*1.37<=h)break;fs--}while(fs>7);
 const leading=fs*1.37;
 c.fillStyle=color;c.textAlign=center?'center':'left';c.textBaseline='middle';
 a.forEach((v,j)=>c.fillText(v,center?w/2:0,h/2+(j-(a.length-1)*.5)*leading+fs*.035,w));
}
function photoRect(i){
 const b=i.frame==='bare'?0:Math.min(i.w,i.h)*.036;
 const cap=i.caption?Math.min(i.h*.38,Math.max(i.h*.115,(i.captionSize||0)*1.4)):0;
 return {x:b,y:b,w:i.w-b*2,h:i.h-b*2-cap,cap}
}
function crop(c,i,d){
 const im=cache.get(i.src);if(!im)return;
 // Legacy photos keep their original crop. New imports start uncropped.
 if(i.fitPhoto && (i.zoom||1)===1){
  const k=Math.min(d.w/im.width,d.h/im.height),w=im.width*k,h=im.height*k;
  d={x:d.x+(d.w-w)/2,y:d.y+(d.h-h)/2,w,h}
 }
 const k=Math.max(d.w/im.width,d.h/im.height)*(i.zoom||1),sw=d.w/k,sh=d.h/k;
 c.save();if(i.mirror){c.translate(2*d.x+d.w,0);c.scale(-1,1)}
 c.drawImage(im,(im.width-sw)*(i.fx??.5),(im.height-sh)*(i.fy??.5),sw,sh,d.x,d.y,d.w,d.h);c.restore()
}
function cropResult(i,side=1250){
 const d=photoRect(i),a=side/Math.max(d.w,d.h);
 const c=layer(d.w*a,d.h*a);if(i.fitPhoto)fill(c,'#fffdf6',0,0,c.canvas.width,c.canvas.height);crop(c,i,{x:0,y:0,w:c.canvas.width,h:c.canvas.height});
 return c.canvas.toDataURL('image/jpeg',.92)
}
// Shrink the paper frame within its layout slot to the native image ratio.
function fitPhoto(i,newLayout=false){
 // A new layout assigns its own slot, even when the image is cropped.
 if(newLayout)delete i.photoSlot;
 if(!i.fitPhoto||i.zoom!==1||!i.w0||!i.h0)return i;
 // Fit replacements into the original slot, scaled with the user's resize.
 // Fitting inside the last photo would compound the shrink on every swap.
 const slot=i.photoSlot;
 if(slot&&[slot.w,slot.h,slot.fw,slot.fh].every(v=>Number.isFinite(v)&&v>0)){
  const scale=Math.min(i.w/slot.fw,i.h/slot.fh);
  i.w=slot.w*scale;i.h=slot.h*scale
 }
 const {w,h}=i;
 const ratio=i.w0/i.h0,b=i.frame==='bare'?0:.072;
 const outer=ratio>=1?ratio*(1-b)+b:ratio/(1-b+b*ratio);
 if(i.w/i.h>outer)i.w=i.h*outer;else i.h=i.w/outer;
 i.photoSlot={w,h,fw:i.w,fh:i.h};
 return i
}
function photo(c,i,theme){
 const {w,h}=i,d=photoRect(i);
 if(i.backing){
  // A separate coloured mat, tipped the other way. Render it inside the
  // same hinge as the photo so the two sheets never pass through each other.
  c.save();c.translate(w/2,h/2);c.rotate((i.r>0?-1:1)*.13);c.translate(-w/2,-h/2);
  shadow(c,11,5,'#39261045',2);fill(c,palettes[theme][5],-7,-7,w+14,h+14);
  shadow(c,0,0,'transparent');grain(c,w,h,.65);
  c.setLineDash([8,6]);c.strokeStyle='#fff8e9a8';c.lineWidth=2;c.strokeRect(2,2,w-4,h-4);c.restore()
 }
 c.save();shadow(c,13,9,'#2a190e38',2);fill(c,'#fffdf6',0,0,w,h);shadow(c,3,2,'#32150337',1);fill(c,'#fffdf6',0,0,w,h);c.restore();
 grain(c,w,h,.38);crop(c,i,d);
 if(i.caption){
  c.save();c.translate(w*.04,h-d.cap-(h-d.cap-d.h)/4);
  write(c,i.caption,w*.92,d.cap,{size:i.captionSize||Math.min(32,w*.069),color:i.captionColor,center:true,face:typeface(i.fontId,'"Bradley Hand",'+font)});c.restore()
 }
 if(i.sequence){
  c.save();c.translate(-8,12);
  path(c,'M0 0H59L49 16L59 33H0Z',palettes[theme][3]);
  c.font='bold 21px Georgia,serif';c.fillStyle='#fff9ea';c.fillText(String(i.sequence).padStart(2,'0'),11,23);c.restore()
 }
 if(i.tape&&i.tape!=='none'){
  const tw=Math.min(207,w*.43),th=tw*.236;
  c.save();c.translate(w*.51,0);c.rotate((i.r<0?2:-4)*PI/180);c.translate(-tw/2,-th/2);
  c.globalAlpha=.92;bit(c,i.tape,tw,th,{color:i.tape==='checks'?palettes[theme][5]:'#dfbb7d'});c.restore()
 }
}
function item(c,i,p){
 const {x,y,w,h,r}=i,style=palettes[p.theme];
 c.save();c.translate(x,y);c.rotate(r*PI/180);if(i.mirror&&i.type!=='photo')c.scale(-1,1);c.translate(-w/2,-h/2);
 if(i.type==='photo')photo(c,i,p.theme);
 if(i.type==='cut'){
  const im=cache.get(i.src);
  if(im){shadow(c,i.paper?3:6,i.paper?3:5,'#32240745',1);c.drawImage(im,0,0,w,h)}
 }
 if(i.type==='deco'){
  if(nightTheme(p.theme)&&!(i.kind==='stamp'&&p.stampColor)&&['stamp','heart'].includes(i.kind))c.filter='brightness(1.8) saturate(.78)';
  if(!['stamp','heart','stars','checks','tape'].includes(i.kind))shadow(c,5,4,'#30190638',1);
  bit(c,i.kind,w,h,{text:i.text,size:i.kind==='ticket'&&i.size?i.size*440/w:undefined,face:i.fontId?typeface(i.fontId):null,date:p.date.replaceAll('-','.'),color:i.kind==='stamp'?p.stampColor||i.color:i.color})
 }
 if(i.type==='note')Papery.note(c,{...i,face:typeface(i.fontId,i.face||font)},style,{shadow,linear,fill,path,grain,write,bit,font});
 if(i.type==='text'&&!(i.role==='coverTitle'&&Edition.cover(c,i,typeface(i.fontId,i.face||font)))){
  let color=i.color||style[2];
  if(i.plate){c.save();c.shadowColor='#2f200e66';c.shadowBlur=6;c.shadowOffsetY=4;fill(c,i.plate,-18,-10,w+36,h+20);c.shadowColor='transparent';c.strokeStyle='#b397646e';c.lineWidth=2;c.strokeRect(-11,-4,w+22,h+8);c.restore()}
  if(!i.literalInk&&!i.role&&nightTheme(p.theme)&&/^#[0-9a-f]{6}$/i.test(color)){
   const [r,g,b]=color.slice(1).match(/../g).map(v=>parseInt(v,16));
   if(.213*r+.715*g+.072*b<142)color='rgb('+[r,g,b].map(v=>Math.round(152+.4*v)).join(',')+')'
  }
  write(c,i.text,w,h,{size:i.size||h*.6,color,face:typeface(i.fontId,i.face||font),center:!!i.center,weight:i.bold?650:400});
 }
 if(i.type==='drawing'){
  c.globalAlpha=Math.max(0,Math.min(1,i.opacity??1));
  if(window.Brushes)Brushes.draw(c,i.pts.map(([x,y])=>[x*w,y*h]),i.line*w/i.initial,i.color,i.brush||0);
  else{
   c.strokeStyle=i.color;c.lineWidth=i.line*w/i.initial;c.lineCap='round';c.lineJoin='round';c.beginPath();
   i.pts.forEach(([x,y],j)=>j?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));c.stroke()
  }
 }
 c.restore()
}
function heading(c,p,pageIndex,part='all'){
 const [,paper,ink]=palettes[p.theme];
 if(part!=='numbers'&&!Edition.heading(c,p,typeface(p.titleFont))){
 c.save();c.translate(89,85);
 c.fillStyle=p.dateColor||(nightTheme(p.theme)?'#efc480':p.theme===4?'#803e26':'#ae5937');c.font='600 22px Menlo,monospace';c.letterSpacing='2px';
 c.fillText(p.date.replaceAll('-',' . '),0,12);c.letterSpacing='0px';
 c.fillStyle=p.salutationColor||ink;c.font='italic 36px "Snell Roundhand","Brush Script MT",cursive';
 c.textAlign='right';c.fillText(p.salutation??'Dear diary',487,15,230);
 const title=p.title||'今天的故事';
 c.textAlign='left';c.font=(p.titleFont?'400':'bold')+' '+(p.titleSize||71)+'px '+typeface(p.titleFont);
 const n=Math.min(c.measureText(title).width,492);
 c.save();c.translate(0,104);c.scale(n/340,1);
 path(c,'M1 7 Q130 -5 345 10 M24 13 Q181 6 322 15',null,p.lineColor||'#f3bc5580',9);c.restore();
 c.fillStyle=p.titleColor||ink;c.fillText(title,0,97,493);c.restore();
 }
 if(part==='title')return;
 c.save();c.fillStyle=nightTheme(p.theme)?'#eed4a3':'#765938ad';c.textBaseline='middle';c.font='19px Georgia,serif';
 c.fillText(String(pageIndex*2+1).padStart(2,'0'),78,964);c.textAlign='right';c.fillText(String(pageIndex*2+2).padStart(2,'0'),1520,964);c.restore()
}
// Keep all saved positions in book coordinates. Transparent margins belong
// only to the output canvas, so old drafts open without rescaling their items.
const frame=Object.freeze({x:120,y:100});
const stationery=new Map();
function sheetBase(theme){
 if(stationery.has(theme))return stationery.get(theme);
 const c=layer(1000,1500),[,stock,ink]=palettes[theme];
 fill(c,stock,0,0,1000,1500);
 c.save();c.scale(1.25,1500/1050);pageTexture(c,theme,0,true);c.restore();
 grain(c,1000,1500,.62);
 c.strokeStyle=ink+'45';c.lineWidth=1.5;c.strokeRect(34,34,932,1432);
 c.strokeStyle=ink+'29';c.strokeRect(40,40,920,1420);
 stationery.set(theme,c.canvas);return c.canvas
}
function sheetSample(n){
 const c=layer(120,180);c.drawImage(sheetBase(n),0,0,120,180);return c.canvas
}
function letter(canvas,p,n,scale){
 const c=canvas.getContext('2d');canvas.width=1000*scale;canvas.height=1500*scale;
 c.scale(scale,scale);c.imageSmoothingQuality='high';
 const bg=window.Assets?.paper(p.paperId);
 if(bg)c.drawImage(bg,0,0,Edition.letters.has(p.paperId)&&bg.width*3===bg.height*2?bg.width:bg.width/2,bg.height,0,0,1000,1500);
 else c.drawImage(sheetBase(p.theme),0,0);
 if(!p.plain&&!p.paperOnly){
 if(!Edition.heading(c,p,typeface(p.titleFont))){
 c.fillStyle=p.titleColor||palettes[p.theme][2];c.font='bold '+(p.titleSize||59)+'px '+typeface(p.titleFont);
 c.fillText(p.title||'',85,148,605);c.fillStyle=palettes[p.theme][2];
 c.fillStyle=p.dateColor||palettes[p.theme][2];c.font='italic 26px Georgia,serif';c.textAlign='right';c.fillText(p.date.replaceAll('-',' . '),906,140,208)}
 c.textAlign='center';c.font='italic 24px Georgia,serif';c.fillText('—  '+String(n+1).padStart(2,'0')+'  —',500,1435)}
 for(const i of p.items)item(c,i,p);
 return canvas
}
function render(canvas,p,idx,scale=1,extend=false,desk=false){
 if(p.sheet)return letter(canvas,p,idx,scale);
 const x=extend?frame.x:0,y=extend?frame.y:0;
 const c=canvas.getContext('2d'),w=Math.round((W+x*2)*scale),h=Math.round((H+y*2)*scale);
 if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
 c.save();c.clearRect(0,0,w,h);c.scale(scale,scale);c.translate(x,y);c.imageSmoothingQuality='high';
 if(desk){
  fill(c,'#e9e0cb',-x,-y,W+2*x,H+2*y);
  c.save();c.translate(-x,-y);grain(c,W+2*x,H+2*y,.95);c.restore();
  c.save();shadow(c,32,19,'#49362162',5);c.drawImage(base(p.theme),0,0);c.restore()
 }else c.drawImage(base(p.theme),0,0);
 const background=window.Assets?.paper(p.paperId);if(background)c.drawImage(background,0,0,W,H);
 if(!p.plain&&!p.paperOnly)heading(c,p,idx);
 for(const i of p.items)item(c,i,p);c.restore();return canvas
}
function spread(p,idx,s=1){return render(layer(W*s,H*s).canvas,p,idx,s)}
function framed(p,idx,s=1,desk=false){return render(document.createElement('canvas'),p,idx,s,true,desk)}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
// Spread coordinates are deliberately asymmetric. The reserved illustrated
// slot is always the first item and disappears in the desk after layout().
function layout(p,which=p.layout){
 const photos=p.items.filter(i=>i.type==='photo');
 const reserved=!!photos[0]?.placeholder, n=photos.length;
 const note=p.items.find(i=>i.primary);
 const extra=p.items.filter(i=>i.type!=='photo'&&!i.auto&&!i.primary);
 const oldTicket=p.items.find(i=>i.kind==='ticket'&&i.auto);
 const titleTicket=oldTicket?.text??p.ticketText??'时光纪念券';
 if(oldTicket){p.ticketSize=oldTicket.size;p.ticketFont=oldTicket.fontId;p.ticketColor=oldTicket.color}
 p.ticketText=titleTicket;
 const A=[];
 const push=(...args)=>A.push({...deco(...args),auto:true});
 const jot=(x,y,w,h,r)=>{if(note)A.push({...note,x,y,w,h,r})};
 const ticket=(x,y,w,r)=>push('ticket',x,y,w,r,{text:titleTicket,size:p.ticketSize,fontId:p.ticketFont,color:p.ticketColor});
 const place=(j,x,y,w,h,r,tape='none',backing=false)=>{
  const i=photos[j];if(!i)return;
  const value={...i,x,y,w,h,r,tape:i.customTape?i.tape:tape,backing,sequence:which===0&&n>1&&!reserved&&!p.demo?j+1:0};
  A.push(fitPhoto(value,true))
 };
 const leftPortrait=photos[0]?.h0>photos[0]?.w0;
 const compact=n>3&&!reserved;
 const many=n>=5&&!reserved;
 p.layout=which;
 push('stamp',671,135,141,which===1?0:12);

 if(which===1){
  // Quiet contact sheet with a separate writing block, no tilted photos.
  if(compact){
   place(0,404,398,514,318,0);
   place(1,404,750,514,318,0);
   push('clip',657,272,51,0);
  }else{
   place(0,406,472,leftPortrait?349:544,leftPortrait?460:386,0);
   ticket(404,842,395,0);
   if(!reserved)push('clip',leftPortrait?572:669,leftPortrait?275:316,47,0)
  }
  const start=compact?2:1, count=n-start;
  if(count<=0){
   push('swallow',1152,281,171,0);
   push('stars',1284,264,95,0);
   jot(1184,635,538,369,0)
  }else if(count===1){
   place(start,1186,317,537,395,0);
   jot(1186,752,537,346,0)
  }else{
   const h=count===2?383:262;
   place(start,1039,count===2?314:211,268,h,0);
   place(start+1,1333,count===2?314:211,268,h,0);
   if(count===3)place(start+2,1186,501,562,262,0);
   if(count===4){
    place(start+2,1039,501,268,262,0);
    place(start+3,1333,501,268,262,0)
   }
   jot(1186,count===2?758:815,562,count===2?341:247,0)
  }
 }else if(which===2){
  // Tipped-in print on a second sheet, then smaller foreground keepsakes.
  // Leave the centre and lower caption strip clear on captioned prints.
  const singleLeft=n<=1||reserved||n===3;
  if(singleLeft){
   place(0,404,487,leftPortrait?406:561,leftPortrait?444:375,-6,'checks',true);
   ticket(365,851,423,4);push('flower',640,815,134,17)
  }else if(n===6){
   place(0,391,406,485,300,-5,'checks',true);
   const y=photos[0].caption?737:675;
   place(1,246,y,305,290,8,'tape');place(2,537,y+49,312,301,-7,'checks');
  }else{
   place(0,354,451,480,343,-7,'checks',true);
   const caption=!!photos[0].caption;
   place(1,523,caption?805:716,359,caption?211:288,8,'tape');
   push('flower',198,778,140,-12)
  }
  const start=singleLeft?1:n===6?3:2, count=n-start;
  if(count<=0){
   push('letter',1069,342,394,-11);
   push('postage',1365,243,193,11);push('stars',1384,406,116,7);
   jot(1196,606,574,307,5);push('heart',1392,798,111,-13)
  }else if(count===1){
   place(start,1185,364,489,437,7,'checks',true);
   jot(1100,808,446,228,-6);push('postage',1434,825,140,9)
  }else if(count===2){
   const caption=!!photos[start].caption;
   place(start,1120,284,484,caption?304:355,-6,'checks',true);
   place(start+1,1317,caption?604:525,360,caption?204:302,8,'tape');
   push('heart',975,582,103,-13);
   jot(1094,842,448,197,-4);push('postage',1424,844,126,6)
  }else{
   const caption=!!photos[start].caption;
   place(start,1184,253,471,288,-4,'checks',true);
   const y=caption?565:505;
   place(start+1,1031,y,303,caption?196:248,-8,'tape');
   place(start+2,1327,y+29,309,caption?213:260,7,'checks');
   jot(1117,846,462,194,-3);push('postage',1441,848,114,10)
  }
 }else{
  // A numbered walk from left to right. Alternating slight angles and
  // staggered centres keep the sequence visible without a stack of photos.
  if(compact){
   place(0,326,403,456,302,-4,'checks');place(1,495,775,453,300,4,'tape');
   push('flower',155,794,138,-8)
  }else{
   place(0,405,502,leftPortrait?443:590,leftPortrait?471:448,-4,'checks');
   ticket(352,853,444,5);push('flower',651,828,147,16)
  }
  const start=compact?2:1, count=n-start;
  if(count<=0){
   push('postage',1377,235,174,8);push('swallow',1040,302,210,-4);push('stars',1210,344,110,3);
   jot(1187,621,553,327,-4);push('heart',1384,812,108,-12)
  }else{
   if(count===1)place(start,1185,365,531,527,4.5,'tape');
   else if(count===2){
    place(start,1109,234,467,286,4,'tape');
    place(start+1,1303,558,389,277,-4.5,'checks');
    push('swallow',1441,177,157,1);
    push('heart',974,540,99,-9)
   }else{
    place(start,1015,213,286,250,-4,'checks');place(start+1,1362,244,288,256,4,'tape');
    if(count===3)place(start+2,1193,551,481,265,-3);
    else{place(start+2,1010,512,277,251,3);place(start+3,1364,548,288,256,-4)}
    push('stars',836,378,77,2)
   }
   jot(1092,many?838:833,436,215,-4);push('postage',1428,844,128,9)
  }
 }
 if(n===0)push('boat',403,488,282,-5);
 p.items=A.concat(extra)
}
function page(index=0){
 const p={title:index?'又是好日子':'这一天',date:today(),theme:0,layout:0,items:[{type:'note',primary:true,text:'幸好有你，\n一起记得这一天。'}]};
 layout(p);return p
}
function pop(p,n){
 const paper=(p.mapBase||spread({...p,items:[],paperOnly:true},n)).toDataURL('image/webp',.76);
 const tag=layer(1096,356);tag.scale(2,2);
 tag.fillStyle=palettes[p.theme][1];tag.beginPath();tag.roundRect(3,3,542,172,7);tag.fill();
 tag.lineWidth=2;tag.strokeStyle=nightTheme(p.theme)?'#e5c68d':'#6c53383b';tag.stroke();grain(tag,548,178,.4);
 tag.translate(-61,-52);heading(tag,p,n,'title');
 const layers=[...(p.anchors||[]),...p.items].map(i=>{
  if(i.type==='atlas'){
   const part=p.mapBase?.parts.find(v=>v.slot===i.slot);
   return part?{src:part.layer.toDataURL('image/webp',.91),x:i.x,y:i.y,w:i.w,h:i.h,r:i.r,type:i.slot==='map'?'scenery':'photo'}:null
  }
  const pad=i.backing?Math.ceil(Math.max(i.w,i.h)*.066+17):i.type==='photo'||i.type==='note'?32:15,w=Math.round(i.w+pad*2),h=Math.round(i.h+pad*2);
  // Text is a transparent overlay, not a thumbnail. Preserve sharp glyphs
  // when a tilted plane is projected on high-density phone screens.
  const glyph=i.type==='text',written=glyph||i.type==='note'||i.kind==='ticket';
  const density=written?Math.max(1,Math.min(2,2048/Math.max(w,h),Math.sqrt(1400000/(w*h)))):1;
  const c=layer(w*density,h*density);c.scale(c.canvas.width/w,c.canvas.height/h);
  item(c,{...i,x:w/2,y:h/2,r:0},p);
  const src=glyph?c.canvas.toDataURL('image/png'):c.canvas.toDataURL('image/webp',written ? .96 : .86);c.canvas.width=0;
  return {src,x:i.x,y:i.y,w,h,r:i.r,type:i.scenery?'scenery':p.mapBase&&glyph&&['mapTitle','logTitle'].includes(i.role)?'title':i.type}
 });
 if(!p.plain&&!p.mapBase){
  const box=Edition.box(p);
  if(box){
   const [x,y,w,h]=box,head=layer(w*2,h*2);head.scale(2,2);head.translate(-x,-y);
   Edition.heading(head,p,typeface(p.titleFont));
   layers.unshift({src:head.canvas.toDataURL('image/png'),x:x+w/2,y:y+h/2,w,h,r:0,type:'title'})
  }else if(p.sheet){
   const h=layer(1760,240);h.scale(2,2);h.fillStyle=p.titleColor||palettes[p.theme][2];h.font='bold '+(p.titleSize||59)+'px '+typeface(p.titleFont);h.fillText(p.title||'',25,80,605);h.fillStyle=palettes[p.theme][2];
   h.fillStyle=p.dateColor||palettes[p.theme][2];h.font='italic 26px Georgia,serif';h.textAlign='right';h.fillText(p.date.replaceAll('-',' . '),846,72,208);
   layers.unshift({src:h.canvas.toDataURL(),x:500,y:128,w:880,h:120,r:0,type:'title'})
  }else layers.unshift({src:tag.canvas.toDataURL('image/png'),x:335,y:141,w:548,h:178,r:0,type:'title'})
 }
 return {base:paper,layers:layers.filter(Boolean)}
}
function asSeen(i){
 if(i.type==='photo')return cropResult(i);
 if(!i.mirror)return i.src;
 const original=cache.get(i.src);
 const d={w:original.width,h:original.height};
 const factor=Math.min(1250/Math.max(d.w,d.h),1);
 const c=layer(d.w*factor,d.h*factor),{width,height}=c.canvas;
 c.translate(width,0);c.scale(-1,1);
 c.drawImage(original,0,0,width,height);
 return c.canvas.toDataURL('image/webp',.94)
}
// Search only for the new photograph. Never feed the existing composition back
// into the layout generator, whose job is to rebuild all automatic elements.
function appendPhoto(p,item,width,height,outer){
 const boxes=[];
 function reserve(x,y,w,h,r=0,weight=1){
  const u=Math.abs(Math.cos(r*Math.PI/180)),v=Math.abs(Math.sin(r*Math.PI/180));
  const a=(u*w+v*h)/2+12,b=(u*h+v*w)/2+12;
  boxes.push({l:x-a,t:y-b,r:x+a,b:y+b,weight})
 }
 for(const i of [...p.items,...(p.anchors||[])])if([i.x,i.y,i.w,i.h].every(Number.isFinite))
  reserve(i.x,i.y,i.w,i.h,i.r,i.scenery ? .2:i.type==='text'||i.type==='note'?2:1);
 const spread=!outer&&!p.sheet;
 if(!outer&&!p.plain){
  const [x,y,w,h]=Edition.box(p)||(p.sheet?[45,35,900,155]:[55,50,560,187]);
  reserve(x+w/2,y+h/2,w,h,0,2)
 }
 const ratio=Math.max(.32,Math.min(3.1,item.w0/item.h0));
 const w=Math.min(outer?width*.47:495,height*.46*ratio),h=w/ratio;
 let best;
 const halves=spread?2:1,span=width/halves;
 for(const scale of [1,.86,.72,.58,.46]){
  const a=w*scale,b=h*scale,dx=(span-a-64)/12,dy=(height-b-64)/16;
  for(let side=0;side<halves;side++)for(let row=0;row<=16;row++)for(let col=0;col<=12;col++){
   const x=side*span+32+a/2+dx*col,y=32+b/2+dy*row;
   let cost=(1-scale)*.19+.0002*(Math.abs(row-8)+Math.abs(col-6));
   for(const box of boxes){
    const dw=Math.min(x+a/2,box.r)-Math.max(x-a/2,box.l);
    const dh=Math.min(y+b/2,box.b)-Math.max(y-b/2,box.t);
    if(dw>0&&dh>0)cost+=box.weight*dw*dh/Math.min(a*b,(box.r-box.l)*(box.b-box.t));
    if(best&&cost>=best.cost)break
   }
   if(!best||cost<best.cost)best={x,y,w:a,h:b,cost}
  }
  if(best.cost<.004)break
 }
 const {x,y,w:placedW,h:placedH}=best;
 p.items.push(fitPhoto(Object.assign(item,{x,y,w:placedW,h:placedH,r:0}),true))
}
window.Journal={fitPhoto,appendPhoto,lines,sheetSample,sheetBase,item,frame,framed,noteKit:{shadow,linear,fill,path,grain,write,bit,font},asSeen,pop,paperSample,paintPhoto(c,i,t){c.translate(i.x-i.w/2,i.y-i.h/2);photo(c,i,t)},W,H,init,load,ready,trim,spread,layer,render,palettes,shapes,sizes,bit,deco,photoRect,cropResult,layout,page,today,font,serif};
})();
