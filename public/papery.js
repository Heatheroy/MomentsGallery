/* Stationery drawn in journal coordinates. The desk, page thumbnails and
   exported paper layers share a deterministic background and the same notes. */
(() => {
'use strict';
const palettes=[
 ['紫藤花笺','#f9f4fb','#534669','#8b76a0','#efdeee','#cbb4cf'],
 ['松枝圣诞','#fbf6e3','#274c3f','#793037','#f5dfba','#aabda0'],
 ['敦煌砂金','#f9e9c9','#643729','#994332','#f9e4b0','#4e877d'],
 ['深蓝星图','#132c3f','#ffefcf','#153341','#e8d6b2','#c39c6d']
];
const notes=['撕边胶带','线圈方格','蔷薇花边','航空邮笺','纪念票签','青竹折角','素棉长笺','细框签条','双线横笺'];
const paperColors=[null,'#dfeff5','#ffdcda','#fff6df','#f0d89e','#d7e6ca','#fffaf0','#eaf1ed','#f8e7d8'];
const noteColor=(i,style)=>i.color||paperColors[i.noteStyle]||style[4];
const τ=Math.PI*2;
function draw(c,p,f,s,w=1){
 if(typeof p==='string')p=new Path2D(p);
 if(f){c.fillStyle=f;c.fill(p)}
 if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(p)}
 return p
}
function dot(c,x,y,r,f,s,w=1){const p=new Path2D();p.arc(x,y,r,0,τ);return draw(c,p,f,s,w)}
function rule(c,x,y,u,v,color,b=1){const p=new Path2D();p.moveTo(x,y);p.lineTo(u,v);draw(c,p,null,color,b)}
function box(c,x,y,w,h,r,f,s,b){const p=new Path2D();p.roundRect(x,y,w,h,r);return draw(c,p,f,s,b)}
function place(c,x,y,z,a,f){c.save();c.translate(x,y);c.rotate(a);c.scale(z,z);f();c.restore()}
function star(c,x,y,r,clr){
 place(c,x,y,r,0,()=>draw(c,'M0 -1Q.12 -.09 .84 0Q.15 .11 0 1Q-.16 .11 -.84 0Q-.14 -.09 0 -1Z',clr))
}
function leaf(c,x,y,z,a,clr){
 place(c,x,y,z,a,()=>{
  draw(c,'M0 0Q-22 -32 2 -61Q29 -29 0 0Z',clr);draw(c,'M0 0Q3 -26 2 -47',null,'#fff3da8c',1.6)
 })
}
function wisteria(c,x,y,z,random){
 place(c,x,y,z,0,()=>{
  draw(c,'M0 0Q-13 57 7 154',null,'#687754',2);
  for(let j=0;j<16;j++){
   place(c,random()*10-5,j*9,1.47-j*.064,(j%2?1:-1)*.68,()=>{
    draw(c,'M0 0C23 15 10 24 2 22C-13 24 -13 9 0 0',
     ['#9072ad','#bd9bd4','#9a71ba','#c5a7cd'][Math.floor(random()*4)],'#644e864b',1);
    dot(c,-2,15,2.8,'#f1d5d6')
   })
  }
  for(let d=-1;d<=1;d+=2)leaf(c,0,13,.87,d*1.84,'#799055')
 })
}
function pine(c,x,y,z,a){
 place(c,x,y,z,a,()=>{
  for(let j=-1;j<=1;j++)place(c,0,0,j?.85:1,j*.39,()=>{
   rule(c,0,0,-2,-169,'#764d35',4);
   for(let i=0;i<23;i++)for(const d of [-1,1]){
    const len=26+8*Math.sin(i*23+d),h=i*6.91;
    draw(c,'M0 '+(-h)+'q'+(len*.5*d)+' -7 '+(len*d)+' -28',null,i%2?'#426944':'#779466',3)
   }
  });
  for(const [u,v] of [[-22,-39],[18,-38],[-1,-16]]){
   dot(c,u,v,14,'#ad3e31','#7c2922',1.6);dot(c,u-4,v-6,4,'#f8baa2')
  }
 })
}
function rosette(c,x,y,z){
 place(c,x,y,z,0,()=>{
  dot(c,0,0,1,'#98412d','#daab51',.045);
  for(let i=0;i<12;i++){
   c.rotate(τ/12);
   draw(c,'M0 -.15Q-.36 -.53 0 -.93Q.36 -.53 0 -.15','#307670','#f4cc74',.021);
   dot(c,0,-.67,.052,'#f7d690')
  }
  dot(c,0,0,.44,'#d48042','#ffc67a',.024);
  for(let i=0;i<8;i++){
   c.rotate(τ/8);draw(c,'M0 0Q-.22 -.22 0 -.39Q.22 -.22 0 0','#f3c673','#b75234',.011)
  }
  dot(c,0,0,.111,'#307670')
 })
}
function paper(c,theme,side){
 c.save();c.lineCap='round';c.lineJoin='round';
 let n=453+side*5983;
 const random=()=>((n=n*16807%2147483647)/2147483647);
 if(theme===8){
  const a=c.createLinearGradient(37,90,510,977);a.addColorStop(0,'#cfb3e778');a.addColorStop(.36,'#fffcf528');a.addColorStop(1,'#cfb8dd60');
  c.fillStyle=a;c.fillRect(0,0,800,1050);
  for(let y=251;y<921;y+=45)rule(c,73,y,754,y,'#86689630',1.42);
  draw(c,'M57 875V185Q57 62 169 62H744M58 825Q58 974 200 974H747',null,'#aa926b99',2);
  // The first leaf leaves the title clear. The opposite leaf has the long racemes.
  c.globalAlpha=.62;
  draw(c,'M21 49Q96 101 209 58T501 50',null,'#6a7f50',4);
  if(side)for(let j=0;j<6;j++)wisteria(c,60+62*j,58,.62+random()*.67,random);
  else{wisteria(c,53,58,.82,random);for(let j=0;j<5;j++)leaf(c,110+j*63,62,.5,-1.26,'#8e945a')}
  for(let j=0;j<11;j++)leaf(c,138+27*j,968,.62+.26*Math.sin(j*2.84),j%2?1.07:-.93,'#849563');
  for(let i=0;i<45;i++){
   const x=46+random()*690,y=887+random()*86;
   place(c,x,y,.56+random()*.53,random()*τ,()=>draw(c,'M0 0Q-12 -23 0 -20Q14 -21 0 0Z',i%2?'#ae7fc4':'#c198ce'))
  }
 }
 if(theme===9){
  for(let x=47;x<800;x+=36)for(let y=52;y<973;y+=36)dot(c,x,y,1.4,'#7c624340');
  // A woven red and spruce selvedge.
  for(const [pos,w,clr] of [[44,16,'#8f3943ad'],[55,4,'#d5a45a'],[62,7,'#1b533fa8']]){
   rule(c,pos,26,pos,1010,clr,w);rule(c,30,1024-pos,778,1024-pos,clr,w)
  }
  for(let j=0;j<26;j++){
   rule(c,38,16+j*39,64,16+j*39,'#f9e5c7b5',3);
   rule(c,49+j*39,957,49+j*39,989,'#fbeac2b5',3)
  }
  c.globalAlpha=.75;
  pine(c,103,935,.93,-.14);pine(c,106,938,.88,1.4);
  if(side){pine(c,83,65,.94,2.04);pine(c,80,78,.58,2.94)}
  for(let i=0;i<10;i++){
   const x=217+53*i,y=906+23*Math.sin(i*1.24),r=i%3?9:16;
   place(c,x,y,r,.25,()=>{
    for(let j=0;j<6;j++){c.rotate(τ/6);draw(c,'M0 0V-1M-.22 -.77L0 -.55L.22 -.77',null,i%2?'#ae4e34':'#9f833e',.115)}
   })
  }
 }
 if(theme===10){
  for(let j=0;j<1470;j++){
   const x=38+random()*741,y=39+random()*956;
   dot(c,x,y,.3+random()*2.5,j%3?'#bb7e3640':'#a462233c')
  }
  c.globalAlpha=.73;
  for(let j=0;j<3;j++){
   const p=new Path2D();p.moveTo(0,1050);
   for(let x=0;x<=808;x+=4)p.lineTo(x,914+j*31+27*Math.sin(x/99-j*3)+15*Math.cos(x/65+j*.5));
   p.lineTo(808,1050);
   draw(c,p,['#e6ab69b0','#bc6542af','#337c729e'][j],'#c89955',2.4)
  }
  for(const x of [43,74])rule(c,x,33,x,997,'#ac6e28ac',3);
  for(let j=0;j<17;j++){rosette(c,59,71+55*j,20);star(c,59,99+55*j,8,'#995134')}
  if(side)rosette(c,57,62,135);
  rosette(c,66,983,106);
  for(let j=0;j<12;j++)star(c,192+j*47,961,10,'#ffdf96')
 }
 if(theme===11){
  const fill=c.createRadialGradient(70,823,80,70,823,870);fill.addColorStop(0,'#285767');fill.addColorStop(1,'#112235');
  c.fillStyle=fill;c.fillRect(0,0,808,1050);
  for(let i=0;i<420;i++){
   const x=36+random()*760,y=41+random()*951;
   dot(c,x,y,.65+random()*.97,'#c8e7eb85');
   if(i%27===0)star(c,x,y,5+random()*8,'#f3d192')
  }
  place(c,side?222:115,side?236:843,1,-.37,()=>{
   for(let j=1;j<9;j++){
    dot(c,0,0,84*j,null,j%3?'#dbb57465':'#e8bd8077',j%3?1.2:2.3);
    const a=1+j*4.38;dot(c,84*j*Math.cos(a),84*j*Math.sin(a),4+j*.5,'#daaf75')
   }
   for(let j=0;j<24;j++){c.rotate(τ/24);rule(c,0,-54,0,-747,'#edce832d',1)}
   for(let j=0;j<96;j++){c.rotate(τ/96);rule(c,0,-249,0,j%4?-243:-237,'#d0a464bd',2)}
   dot(c,0,0,50,null,'#e9ce8d',1.9);
   for(let i=0;i<8;i++){c.rotate(τ/8);draw(c,'M0 -67L-9 -9L0 -15L9 -9Z','#e9ca86')}
   star(c,0,0,19,'#fff4cd')
  });
  draw(c,'M58 924V73H745M119 979H739',null,'#d4aa61a4',2)
 }
 if(theme===9||theme===10){
  c.globalAlpha=1;box(c,66,947,61,34,10,'#fff9e2e6','#b9844a94',1.4)
 }
 c.restore()
}
function note(c,i,style,helpers){
 if(i.memoId&&Edition.memo(c,i,helpers.write))return;
 const {shadow,linear,fill,path,grain,write,bit,font}=helpers,{w,h}=i,n=Number.isInteger(i.noteStyle)&&notes[i.noteStyle]?i.noteStyle:0;
 const color=noteColor(i,style);
 const copy=(x,y,width,height,ink,size=.07)=>{
  c.save();c.translate(w*x,h*y);
  const face=i.face||font,weight=i.bold?650:400;
  let px=i.size||w*size;
  // Keep a short, deliberately entered line together if it only just
  // overruns a ticket or folded corner, including its final punctuation.
  if(n&&i.text){
   c.font=weight+' '+px+'px '+face;
   const longest=Math.max(...i.text.split('\n').map(s=>c.measureText(s).width));
   if(longest>w*width&&longest<w*width*1.25)px*=.993*w*width/longest
  }
  write(c,i.text||'',w*width,h*height,{size:px,color:i.ink||ink,face,weight});c.restore()
 };
 if(n>=6){
  c.save();shadow(c,7,4,'#35210b29',2);
  box(c,0,0,w,h,n===7?10:2,color);c.restore();
  grain(c,w,h,.24);
  if(n===7)box(c,7,7,w-14,h-14,6,null,'#475b514d',1.6);
  if(n===8)for(const y of [10,h-10])rule(c,10,y,w-10,y,'#90583266',1.5);
  c.save();c.translate(.055*w,0);
  write(c,i.text||'',.89*w,.99*h,{size:i.size||w*.064,color:i.ink||'#483c32',face:i.face||font,weight:i.bold?650:400,center:true});c.restore();return
 }
 if(!n){
  // Preserve the torn edge and tape placement of saved journals.
  c.save();shadow(c,11,8,'#35210b36',3);
  const g=linear(c,0,0,w,h,[0,color],[1,'#fff1c6']);
  const d='M0 0 H'+w+'V'+(h-6)+Array.from({length:62},(_,j)=>' L'+(w*(1-(j+1)/62))+' '+(h-3+Math.sin(j*4)*2.7)).join('')+' Z';
  path(c,d,g);c.restore();grain(c,w,h,.54);
  for(let j=0;j<4;j++)fill(c,'#a77b3744',w*.055,h*(.28+j*.194),w*.89,1.5);
  copy(.078,.105,.85,.80,'#4c3926');
  c.save();c.translate(w*.36,-h*.068);c.rotate(-.04);bit(c,'tape',w*.32,w*.071,{color:'#e7bd83'});c.restore();return
 }
 const sheet=p=>{
  const ramp=linear(c,0,0,397,280,[0,color],[.63,color],[1,'#fffae7']);
  c.save();shadow(c,11,8,'#35210b36',3);draw(c,p,ramp);c.restore();
  c.save();c.clip(p);grain(c,480,260,.57);c.restore()
 };
 c.save();c.scale(w/480,h/260);c.lineJoin=c.lineCap='round';
 if(n===1){
  box(c,0,6,480,259,8,'#708d88');
  sheet(box(c,0,0,480,260,8));
  for(let x=19;x<472;x+=24)rule(c,x,30,x,244,'#6691ada8',.79);
  for(let y=30;y<253;y+=24)rule(c,11,y,468,y,'#6691ad94',.79);
  rule(c,43,27,43,252,'#bf665acc',1.7);
  for(let x=30;x<=463;x+=35){
   dot(c,x,16,7,'#2a4c5d','#fff9e4',1.3);
   draw(c,'M'+x+' 16q6 -34 -8 -30q-7 2 -6 12',null,'#665145',6);
   draw(c,'M'+x+' 14q6 -32 -8 -28q-7 2 -6 11',null,'#f3dab7',2.4)
  }
 }
 if(n===2){
  const p=new Path2D();
  p.moveTo(0,0);
  for(let i=0;i<24;i++)p.quadraticCurveTo(10+i*20,-13,(i+1)*20,0);
  for(let i=0;i<13;i++)p.quadraticCurveTo(493,10+i*20,480,(i+1)*20);
  for(let i=0;i<24;i++)p.quadraticCurveTo(470-i*20,273,460-i*20,260);
  for(let i=0;i<13;i++)p.quadraticCurveTo(-13,250-i*20,0,240-i*20);
  p.closePath();sheet(p);
  box(c,11,11,458,238,35,null,'#bc735fbe',1.6);box(c,16,16,448,228,31,null,'#fff6d9',1.3);
  for(const [x,y] of [[29,28],[451,231]]){
   for(let j=-1;j<=1;j++)leaf(c,x,y,.61,(x===29?2.29:-.86)+j*.78,'#709365');
   place(c,x,y,17,.17,()=>{
    for(let j=0;j<7;j++){
     c.rotate(τ/7);draw(c,'M0 0C-1.05 -1.42 1.05 -1.42 0 0','#d9706a','#a04446',.05)
    }
    dot(c,0,0,.37,'#fff0b2')
   })
  }
  for(const x of [196,284])rule(c,x,31,x+(x<240?25:-25),31,'#b25a5699',2);
  draw(c,'M240 38Q222 22 235 23Q239 23 240 27Q246 17 251 26Q252 31 240 38','#b44a4d')
 }
 if(n===3){
  sheet(box(c,0,0,480,260,4));
  for(const y of [6,242])for(let i=0;i<19;i++)rule(c,9+i*25,y,21+i*25,y+11,i%2?'#396681':'#b4463b',7.3);
  for(const x of [9,461])for(let i=0;i<8;i++)rule(c,x,31+i*27,x+10,44+i*27,i%2?'#b4463b':'#396681',7);
  box(c,27,24,426,207,2,null,'#a28c6777',1.4);
  // A tiny two-colour postmark peeking past the corner.
  c.save();c.translate(426,49);c.rotate(.14);c.globalAlpha=.83;
  for(const r of [24,29])dot(c,0,0,r,null,'#a6402a',1.6);
  draw(c,'M-17 3L-4 -9L1 -2L6 -5L16 3Z','#376782');
  dot(c,9,-9,4,'#b54335');
  for(let i=0;i<3;i++)draw(c,'M-64 '+(1+i*6)+'q10 4 20 0t20 0',null,'#aa5146',1.5);
  c.restore()
 }
 if(n===4){
  const p=new Path2D('M0 0H480V111A19 19 0 0 0 480 149V260H0V149A19 19 0 0 0 0 111Z');
  sheet(p);c.save();c.clip(p);
  fill(c,'#9f4234',392,0,88,260);
  box(c,11,11,458,238,3,null,'#652e2087',1.6);box(c,19,19,442,222,3,null,'#652e2087',1.1);
  for(const y of [0,260])for(let j=1;j<23;j++)dot(c,21*j,y,3.7,'#6d4a2842');
  c.setLineDash([5,7]);rule(c,391,0,391,260,'#ffe8b8',2.4);c.setLineDash([]);
  place(c,429,130,1,Math.PI/2,()=>{
   c.textAlign='center';c.fillStyle='#fff3d2';c.font='bold 24px Georgia,serif';c.fillText('MEMORIES',0,1);
   for(let j=-38;j<=38;j+=4)rule(c,j,7,j,22,'#f0c384',j%3?1:2)
  });
  for(const y of [35,225])for(let j=0;j<3;j++)star(c,193+j*12,y,5,'#9f4234');
  c.restore()
 }
 if(n===5){
  const p=new Path2D('M0 0H480V193L412 260H0Z');
  sheet(p);
  draw(c,'M23 214V29H440M32 229H381',null,'#7c8e5888',1.7);
  draw(c,'M480 193L412 260L393 182Z','#31452930');
  draw(c,'M480 193L412 260L410 191Z',linear(c,407,190,443,226,[0,'#fff6df'],[1,'#b5bc87']),'#88795d47');
  draw(c,'M14 84Q35 24 129 12M24 66Q13 34 17 3',null,'#536f4a',2.8);
  for(const [x,y,a] of [[20,20,-.65],[22,33,.15],[29,54,1.86],[46,37,2.1],[67,27,1.61],[91,20,1.86]])leaf(c,x,y,.81,a,'#567958');
  box(c,32,192,30,34,3,'#b3503c');
  c.font='24px '+font;c.fillStyle='#ffefd7';c.textAlign='center';c.fillText('记',47,217)
 }
 c.restore();
 const boxText=[null,[.112,.14,.834,.78,'#2a4656'],[.102,.157,.796,.7,'#6a3136'],[.102,.238,.794,.592,'#293c58'],[.089,.167,.662,.67,'#653726'],[.154,.19,.665,.611,'#354833']][n];
 if(boxText)copy(...boxText)
}
window.Papery={palettes,paper,notes,note,noteColor}
})();
