/* Moments Gallery · original demonstration illustrations, all rights reserved.
 * No remote assets. Each illustration is composed from editable drawing commands.
 * Coordinates for individual paper cuts use a 200-unit square unless noted. */
(()=>{
'use strict';
let c,seed;
const tau=Math.PI*2,ink='#26445a',red='#bd4543',pumpkin='#e38245',paper='#fff8e2',sand='#e8d8ac',gold='#f6bb54',leaf='#38766a',dark='#214f4f';
const random=()=>((seed=seed*16807%2147483647)/2147483647);
function surface(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');ctx.lineCap=ctx.lineJoin='round';return ctx
}
function paint(p,f,s,w){
 if(f){c.fillStyle=f;c.fill(p)}
 if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
}
function path(d,f,s,w=3){paint(new Path2D(d),f,s,w)}
function box(x,y,w,h,f,r=0,s,b=2){
 const p=new Path2D();p.roundRect(x,y,w,h,r);paint(p,f,s,b)
}
function dot(x,y,r,f,h=r,a=0){const p=new Path2D();p.ellipse(x,y,r,h,a,0,tau);paint(p,f)}
function at(x,y,z,a,draw){
 c.save();c.translate(x,y);c.scale(z,z);c.rotate(a);draw();c.restore()
}
function ramp(y,h,...list){
 const g=c.createLinearGradient(0,y,0,y+h);list.forEach((f,j)=>g.addColorStop(j/(list.length-1),f));return g
}
function words(x,y,t,size,col){
 c.textAlign='center';c.fillStyle=col;c.font='bold '+size+'px Georgia,serif';c.fillText(t,x,y)
}
function glint(x,y,r,f=paper){at(x,y,r/10,0,()=>path('M0 -13 Q1 -1 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -1 0 -13',f))}
function flower(x,y,r,f=paper,core=gold,n=9){
 at(x,y,r/20,.23,()=>{
  for(let j=0;j<n;j++){c.rotate(tau/n);dot(0,-11,5.8,f,10)}
  dot(0,0,7,core);dot(-2,-2,2,'#fff8')
 })
}
function twig(x,y,z,a,col=leaf){
 at(x,y,z,a,()=>{
  path('M0 0 Q2 -35 15 -80',null,col,3);
  for(let j=0;j<4;j++){
   const x=2+j*3,y=-10-j*16;
   dot(x-8,y-9,6,col,15,-.68);dot(x+12,y-4,6,col,14,.94)
  }
 })
}
function sprig(){
 twig(71,177,1.45,-.3);twig(78,181,1.13,.79,dark);
 path('M78 184 Q120 104 131 40 M72 177 Q74 113 58 81',null,leaf,6);
 flower(134,44,37,'#f39983','#b83d44',6);flower(52,79,34,'#e76e60',gold,5);
 flower(120,120,23,paper,gold)
}
function pine(x,y,z,f=dark,snow=true){
 at(x,y,z,0,()=>{
  box(-4,-42,8,42,'#73483a');
  for(let j=0;j<4;j++)at(0,-20-j*20,1-j*.17,0,()=>{
   path('M0 -70 Q-12 -24 -42 2 Q-20 9 0 4 Q22 10 42 0 Q16 -24 0 -70',f);
   if(snow)path('M-36 0 Q-11 -19 0 -70 Q10 -26 35 -4 L9 -12 L4 -6 L-5 -17Z','#e8f2ea')
  })
 })
}
function house(x,y,z,f=red,snow=false){
 at(x,y,z,0,()=>{
  box(15,69,166,106,f,3);box(98,80,83,95,'#311d3533');box(137,22,16,40,'#863d33');
  path('M14 85 L57 29 L104 84Z',f);
  path('M57 26 H143 L194 85 H99Z',ink);
  path('M6 86 L57 25 L103 84',null,snow?paper:'#c65942',12);
  if(snow)path('M53 23 H146 L196 82 Q177 92 171 78 Q141 87 131 75 Q110 86 100 79Z','#eaf4ed');
  box(28,118,32,57,ink,10);dot(51,145,3,gold);
  for(const i of [78,122,159]){
   box(i-12,105,25,33,paper,2,ink,3);box(i-9,108,19,27,gold);
   path('M'+i+' 108v27 m-10 -15h20',null,ink,2)
  }
  dot(57,71,13,paper);dot(57,71,9,gold);
  box(7,170,186,9,snow?'#d5e9ef':sand,5)
 })
}
function lighthouse(){
 path('M58 177 L76 73 H124 L143 177Z',paper,ink,4);
 path('M65 143 L69 118 H132 L136 143Z M74 96 L78 74 H122 L126 96Z',red);
 box(89,148,22,28,ink,9);box(93,99,13,17,ink,5);box(72,39,56,32,gold,3,ink,6);
 path('M61 39 L99 12 L139 39Z',red,ink,3);path('M62 72H138 M89 41V67 M111 41V67 M99 16V5',null,ink,5);
 path('M11 182 Q30 155 66 167 L96 180 Q129 154 185 179 L175 190 H17Z',leaf);
 path('M63 69V57H137V69 M64 66H137 M69 108H131 M101 8L127 12 101 17Z',null,ink,2);
 for(let x=68;x<=134;x+=11)box(x,58,1.5,12,ink);
 path('M112 76H124L140 164L119 170Z','#26385925');
 box(88,43,9,22,'#fff4b9',2);dot(96,157,2,gold);
 for(const x of [42,158]){glint(x,46,10,gold);glint(x-12,71,6,gold)}
}
function sail(){
 path('M100 25V158',null,ink,5);
 path('M93 28 L13 136 H93Z',paper,ink,3);path('M108 42 L174 131 H108Z',red);
 path('M98 20 L57 28 L98 38Z',gold);
 path('M10 147 H193 L165 180 H46Z',ink);
 path('M20 155 H184',null,pumpkin,7);
 path('M24 133L87 44 69 133Z','#d6ece8');path('M111 52L159 125H154Z','#ffab72');
 for(let x=54;x<174;x+=25)dot(x,169,4,paper)
}
function letter(){
 box(8,37,184,126,paper,6,ink,4);
 path('M11 161L98 97 189 161Z',sand,ink,3);path('M10 40L100 118 190 40Z','#a2cfc8',ink,3);
 dot(100,109,20,red);glint(100,109,9,gold)
}
function fox(){
 path('M87 177C12 208 9 127 41 110 Q53 162 88 130Z',pumpkin);
 path('M28 156 Q20 125 41 110 L59 143 45 140 42 152Z',paper);
 path('M58 173 Q70 99 109 89 Q155 111 165 179 Q121 189 58 173Z','#23635f');
 path('M64 63 L56 10 100 36 Q124 31 137 36 L174 10 168 66 Q180 128 113 121 Q50 118 64 63',pumpkin);
 path('M68 50 L64 26 87 41 M151 40 L167 24 163 54','#9e4934');
 path('M62 71 Q87 64 113 91 Q146 60 168 69 Q167 120 112 117 Q62 114 62 71',paper);
 dot(88,68,5,ink,7);dot(139,68,5,ink,7);dot(114,91,8,ink,5);
 path('M71 111 Q121 132 159 109 M81 119L62 148',null,red,16);
 at(82,120,.43,.08,letter);
 for(const x of [83,144])dot(x,152,12,pumpkin,9)
}
function cat(){
 path('M145 166 Q187 178 181 126 Q172 106 162 127',null,'#d49e64',14);
 box(58,86,95,94,paper,38,ink,4);
 path('M44 85 Q33 65 49 17 L83 37 Q96 32 117 36 L150 15 Q168 55 154 84 Q130 124 68 105Z',paper,ink,4);
 path('M51 56L52 27 76 41 M126 41L148 25 150 51','#ef9781');
 path('M61 69q9 11 18 0 M119 69q9 11 18 0 M86 88q6 8 13 -2q5 8 13 2',null,ink,4);
 dot(99,82,5,red,3);dot(56,83,9,'#fac6b2',5);dot(141,83,9,'#fac6b2',5);
 path('M79 40L91 55 93 37 M100 35L105 54L112 36 M59 44L72 42L51 28Z','#e7b477');
 path('M53 79L27 73 M54 84L27 87 M146 77L174 69 M147 83L172 88',null,ink,1.5);
 path('M162 147L178 154M162 158L171 165',null,paper,4);
 box(61,109,83,14,leaf,7);flower(126,118,17,gold,red);
 for(const x of [83,114])box(x-12,145,24,38,paper,13,ink,3)
}
function robin(){
 path('M131 109L186 79 167 134 106 142Z',dark);
 dot(96,97,66,'#975646',57,-.25);dot(80,111,49,red,42);
 dot(65,69,5,ink);dot(64,67,1.5,paper);
 path('M34 75L12 86 35 93Z',gold);
 path('M98 72 Q151 60 154 125 Q92 126 98 72Z',ink);
 path('M110 95L139 114 M116 86L144 104',null,sand,3);
 at(1,78,.48,.12,letter);twig(52,179,.64,1.33)
}
function snowflake(){
 at(100,100,1,0,()=>{
  for(let i=0;i<6;i++){c.rotate(tau/6);path('M0 0V-80 M-18 -70L0 -49 18 -70 M-20 -33L0 -15 20 -33',null,'#82bcca',8);dot(0,-84,7,ink)}
  dot(0,0,12,gold)
 })
}
function florist(){
 box(15,43,170,131,'#f2b588',3,ink,3);box(22,83,93,73,dark);box(127,75,45,99,'#3f857c');
 box(133,89,33,42,paper);dot(163,141,3,gold);
 for(let j=0;j<8;j++){
  const x=10+j*22.5;
  box(x,45,22.5,43,j%2?paper:red,7);
 }
 box(25,20,150,31,dark,5);words(100,42,'FLORIST',20,paper);
 for(let j=0;j<5;j++){twig(25+j*19,161,.6,0);flower(27+j*19,115+10*(j%2),12,j%2?gold:'#ff9584',paper,5)}
 box(11,148,106,33,'#b96546',4);box(4,179,190,8,sand,4)
}
function snowCottage(){
 pine(145,159,1.65);pine(41,153,1.17,leaf);
 house(47,58,.7,red,true);dot(99,179,94,paper,9)
}
function mittens(){
 path('M45 126Q30 33 97 45Q177 46 149 144',null,leaf,5);
 for(const [x,y,a]of [[1,48,-.35],[90,34,.2]])at(x,y,.82,a,()=>{
  path('M10 92V45Q10 2 46 6Q74 8 72 46Q113 10 83 67L59 101Z',red);
  box(8,86,61,23,leaf,6);at(19,32,.22,0,snowflake)
 })
}
function light(){
 path('M70 60V45Q100 -17 130 45V60',null,ink,8);box(50,62,100,106,gold,19,ink,10);
 path('M40 64L79 29H121L160 64Z M40 173L61 157H139L160 173V184H40Z',red,ink,5);
 dot(101,119,21,paper,32);glint(100,118,14,pumpkin);
 path('M68 67V156 M132 67V156',null,ink,6)
}
function mug(){
 path('M146 92C209 81 193 147 142 145',null,ink,14);
 box(26,75,127,97,red,30,ink,4);dot(89,81,61,paper,14);dot(89,83,54,'#8f5643',9);flower(91,130,23);
 for(let x=50;x<=125;x+=37)path('M'+x+' 55q15 -15 0 -27q-5 -7 0 -16',null,leaf,6)
}
function bird(){path('M14 20 Q79 58 105 97 Q129 39 191 20 Q167 73 126 110 L144 126 120 131 L89 180 99 140 47 174 81 121 Q28 102 14 20',ink);path('M51 78L93 117L82 124Z',paper)}
function bow(){path('M95 92Q-8 -12 13 103Q20 154 95 109L51 178L79 169L93 192L103 112L138 180L150 157L166 157L110 103Q205 145 184 61Q172 16 95 92','#78a5b9',ink,4);box(83,77,36,38,ink,11)}
function plaids(x,y,w,h,f){
 box(x,y,w,h,f,2);c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 for(let i=0;i<w;i+=23){box(x+i,y,8,h,'#1b314559');box(x+i+13,y,2,h,'#fff6cfb0');box(x,y+i,w,8,'#1b314559');box(x,y+i+13,w,2,'#fff6cfb0')}
 c.restore()
}
function ticket(t,f){
 box(6,6,188,70,sand,7);box(10,10,180,62,null,4,f);box(14,14,29,54,f,2);
 for(let i=0;i<6;i++)dot(52,21+i*8,1.8,f);
 words(120,37,t,16,f);words(120,56,'•  0 3 8  7 6  •',12,f);glint(28,40,9,paper)
}
function icon(d,w=200,h=200,s=2){
 const before=c;c=surface(Math.round(w*s),Math.round(h*s));c.scale(s,s);d();
 const im=c.canvas;c=before;return im
}
function image(cv){return cv.toDataURL('image/webp',.92)}
function cut(draw,h=200){
 const art=icon(draw,200,h);
 return image(icon(()=>{
  for(let i=0;i<18;i++)c.drawImage(art,14+9*Math.cos(i*tau/18),14+9*Math.sin(i*tau/18));
  c.globalCompositeOperation='source-in';box(0,0,428,h*2+28,'#fffdf4');
  c.globalCompositeOperation='source-over';c.drawImage(art,14,14)
 },428,h*2+28,1))
}
// Eight palettes for endpapers and four special compositions. All seascapes
// share a horizon, so a cut-out can move from one background to another.
const colors={
 sea:['#4b9daf','#c0e2ce','#ffe5ac','#589e93','#339aa5','#204a65'],
 xmas:['#172a48','#376586','#eba081','#376076','#8fbccc','#eaf4ed'],
 star:['#171c3b','#344d80','#dc9c8d','#303962','#476b9d','#172137'],
 lily:['#76adaa','#f1e7b8','#f6d4bb','#7b9868','#83b0a3','#357570'],
 wave:['#b5d2db','#f8dfb5','#f2ad8b','#688aa2','#437997','#1e486c'],
 silk:['#645580','#c5879b','#f9d0a1','#895980','#b47c91','#513868'],
 ink:['#8ba8ad','#e3e9d8','#fcf5dd','#768f8a','#a5bcb3','#557972'],
 cut:['#cc563a','#ec9558','#f6cc81','#b34535','#cc513b','#823343'],
 crayon:['#ec9886','#fed5af','#fff2c4','#e19e7d','#da9280','#af5361'],
 pixel:['#93bab7','#ffe4b8','#f3ad67','#477865','#8bb998','#294c48']
};
function scene(kind){
 const [sky,mist,haze,far,top,bottom]=colors[kind];
 const winter=kind==='xmas',night=kind==='star'||winter;
 seed=450+Object.keys(colors).indexOf(kind)*87;
 box(0,0,1024,768,ramp(0,430,sky,mist,haze));
 if(night){
  for(let i=0;i<110;i++)glint(random()*1024,random()*341,random()*5+1);
 }else{
  for(let j=0;j<15;j++){
   const x=random()*1110-90,y=62+random()*232;
   for(let k=0;k<4;k++)dot(x+random()*202,y+random()*20,40+random()*102,'#fff0d93e',3+random()*8)
  }
 }
 const sun=night?345:656;
 dot(sun,187,86,'#ffefb422');dot(sun,187,66,'#fff7b934');dot(sun,187,54,night?paper:'#fff0ac');
 for(let j=0;j<3;j++){
  const x0=19+random()*128;
  const p=new Path2D('M0 440');
  for(let x=0;x<=1032;x+=6){
   const y=357+j*41+Math.sin((x+x0)/117)*51+Math.sin((x-x0)/48)*23+random()*7;
   p.lineTo(x,y)
  }
  p.lineTo(1032,476);p.lineTo(0,476);c.globalAlpha=.32+.31*j;paint(p,far)
 }
 c.globalAlpha=1;box(0,419,1024,350,ramp(419,345,top,bottom));
 if(winter){
  for(let i=0;i<28;i++)pine(i*39,439,1+random()*1.75,far);
  for(const [x,y,z,f]of [[120,320,.7,pumpkin],[290,238,1.22,ink],[658,280,1,red],[475,187,1.54,red]])house(x,y,z,f,true);
  path('M0 416 Q163 375 407 451 T1025 392V768H0Z',ramp(435,160,paper,'#bedae0'));
  path('M610 447 C227 576 880 511 261 768 H629 C863 499 346 565 610 447','#fbf6e6');
  for(const [x,y,z]of [[954,662,6.4],[102,582,5.4],[208,578,2.7],[806,535,2]])pine(x,y,z);
  for(let i=0;i<285;i++)dot(random()*1024,random()*768,1+random()*4,'#fff9edd9')
 }else{
  for(let j=0;j<386;j++){
   const x=random()*1024,y=418+random()*330;
   box(x,y,7+random()*48,1+random()*5,Math.abs(x-sun)<35+(y-418)*random()?'#fef6bc94':random()<.5?'#d4f7df44':'#17385627',3)
  }
  if(['sea','wave','star'].includes(kind)){
   path('M1024 342 L864 367 812 415 712 445 727 469 1024 501Z',bottom);
   at(711,171,1.48,0,lighthouse);
   at(342,348,1.34,-.04,sail);
   at(609,424,.65,.03,sail);
   for(const [x,y,z]of [[115,144,.8],[223,118,.4],[162,92,.52],[542,152,.68],[617,106,.43],[790,147,.35]]){
    at(x,y,z,-.18,()=>path('M-36 -12Q-10 -9 0 10Q16 -16 37 -10 Q19 -4 1 17 Q-16 -4 -36 -12',paper,ink,1.4))
   }
   for(let j=0;j<39;j++){
    const x=486+random()*498,y=450+random()*251;
    if(x>717&&y<501)continue;
    at(x,y,.42+random()*.6,0,()=>path('M0 1q7 -5 12 0t13 0t12 0',null,'#e6fbdf9a',2.5));
    if(j%6===0)glint(x,y,6+random()*7,'#fff6b2')
   }
   path('M0 601 Q196 608 341 727 Q536 761 772 742 L782 768H0Z',sand);
   path('M0 578 Q215 596 349 712 Q458 747 715 728',null,'#f8fff0ac',11)
  }else if(['lily','silk','crayon'].includes(kind)){
   for(let i=0;i<18;i++){
    const x=35+random()*940,y=457+random()*241;
    dot(x,y,42+random()*37,kind==='silk'?'#654878':leaf,18);
    if(i%3===0)flower(x,y-25,37,kind==='lily'?paper:'#ffc3b5',gold,7)
   }
   at(413,102,1.1,-.15,bird);at(647,177,.61,.1,bird)
  }else{
   for(let j=0;j<31;j++)pine(j*36,426,random()*2.6,far,false);
   house(383,263,1.22,kind==='ink'?sand:red);at(655,438,.88,.09,sail)
  }
 }
 for(let j=0;j<21;j++){
  const x=j<10?random()*327:739+random()*285,y=754+random()*62;
  twig(x,y,1+2*random(),j<10?.5:-.85,j%2?dark:leaf);
  if(j%2)flower(x,y-119-random()*35,17+random()*27,winter?red:j%3?paper:gold,winter?gold:pumpkin,6)
 }
 if(kind==='sea'){
  for(let i=1;i<=3;i++){
   c.save();c.translate(0,i*12);path('M0 578 Q215 596 349 712 Q458 747 715 728',null,'#fffbea82',3);c.restore()
  }
  for(let j=0;j<100;j++)dot(random()*300,690+random()*80,1+random()*4,j%2?'#82595039':'#fffbd29e',1.8)
 }
 for(let i=0;i<7800;i++)box(random()*1024,random()*768,1+5*random(),1+2*random(),i%2?'#f9efc720':'#18213c12')
}
function sailor(){
 // Full-length seaside traveller with a yellow sou'wester.
 path('M43 146L87 145 80 303H48Z M102 159H137L155 303H121Z',ink);
 path('M42 287H78L80 308H28Q22 297 42 287 M118 287H155L173 308H122Z','#733d34');
 path('M36 127Q81 82 134 118L164 235Q91 251 23 233Z',gold,ink,4);
 path('M85 132L109 235 M43 203L61 185 M120 190L147 201',null,'#b4783c',4);
 for(let i=0;i<4;i++)dot(81+i*6,151+22*i,4,ink);
 dot(82,72,46,ink);dot(95,72,43,'#ffc193');dot(91,73,4,ink,5);dot(124,72,4,ink,5);
 path('M96 90Q105 98 115 88',null,ink,3);dot(78,86,7,'#f18b76',4);
 path('M21 60L51 41Q56 1 95 5Q134 7 141 43L162 58Z',gold,ink,4);
 path('M46 42Q90 35 140 43',null,pumpkin,8);
 path('M45 105Q86 125 133 111 M57 116L8 169',null,red,18);
 path('M48 62 Q73 66 85 60 L79 66 Q98 66 108 59 L137 60 Q132 48 74 53Z',ink);
 path('M30 60Q88 52 152 60 M60 29Q74 4 104 12',null,'#ffe292',3);
 path('M37 148L29 230Q80 241 150 234 L150 227 Q95 230 49 219Z','#b65b2842');
 path('M40 200L57 187 68 203 58 215 45 216Z','#ed9c48','#ad6336',1.8);
 path('M14 151L31 165 M23 143L39 157 M48 96L43 112 M76 105L72 122 M105 106L103 124 M126 104L126 118',null,'#ffcf85',4);
 path('M15 167L10 176 M20 171L15 180 M8 162L3 171',null,red,2);
 for(const x of [49,125]){box(x,264,27,4,paper);box(x,272,27,4,red)}
 path('M60 294H72 M133 294H147',null,paper,3);
 path('M131 127Q155 122 165 170L142 179L128 147Z',gold,ink,3);
 at(89,130,.39,.17,letter);
 dot(151,184,11,'#ffc193');path('M155 165L166 180L150 185',gold,ink,2);
 glint(127,32,7,paper);dot(77,84,1,paper);dot(81,87,1,paper)
}
const media={},render={},cache={};
for(const name of Object.keys(colors))render[name]=()=>scene(name);
render.train=()=>{
 scene('pixel');
 path('M0 554Q610 468 1024 508L1024 768H0Z',leaf);
 at(-71,414,1,-.045,()=>{
  box(0,138,1200,19,ink);box(0,137,1200,5,sand);
  for(let i=0;i<3;i++)at(i*356,0,1,0,()=>{
   for(const x of [76,264]){dot(x,108,32,ink);dot(x,108,12,'#876555')}
   box(0,-39,338,149,paper,28,ink,5);
   box(1,46,336,51,red,11);box(0,58,336,7,gold);box(2,85,333,2,sand);words(169,80,'S E A S I D E',14,paper);box(8,-52,309,22,ink,11);
   for(let j=0;j<6;j++){
    const x=26+49*j;
    box(x,-14,38,45,ink,6);box(x+3,-12,32,36,'#b8dfd6',6);
    path('M'+(x+5)+' 16l20 -23',null,paper,4);
    box(x,29,37,5,'#955a3a',2);box(x+21,-7,2,38,ink);
    if(j===0||j===3){dot(x+12,9,7,'#985b43');box(x+6,14,16,11,leaf,4)}
   }
  })
 });
 for(let j=0;j<55;j++){
  const x=random()*1024,y=588+random()*196;
  flower(x,y,10+random()*20,j%3?gold:paper,pumpkin,7)
 }
};
render.selfie=()=>{
 scene('lily');at(197,80,3.68,0,cat);
 for(let j=0;j<18;j++)flower(random()*1024,700+random()*64,14+random()*42,j%2?paper:gold,pumpkin)
};
render.travel=()=>{scene('sea');at(149,127,2,0,sailor)};
const sprites={
 cup:mug,boat:sail,tree:()=>twig(82,186,2,.05),cabin:()=>house(0,0,1),
 flower:sprig,lotus:()=>flower(100,100,80,'#ef9489',gold,8),swallow:bird,
 orange:()=>{dot(99,117,73,pumpkin,64);dot(67,44,32,leaf,13,.4);dot(133,36,37,dark,14,-.5);glint(67,105,16)},
 dots:()=>{box(2,20,196,160,'#96bfac');for(let j=0;j<16;j++)dot(22+j%4*50,40+Math.floor(j/4)*39,9,paper)},
 letter,tag:()=>{path('M6 76L43 38H190V162H43L6 124Z','#ec9c9b');dot(30,101,10,paper);flower(118,100,47)},
 spark:()=>path('M100 6L127 67L194 78L142 120L157 188L100 153L41 188L53 120L5 78L72 67Z',red)
};
for(const [key,draw] of Object.entries(render)){
 Object.defineProperty(media,key,{get:()=>cache[key]??=image(icon(draw,1024,768,1))})
}
Object.defineProperty(media,'stickers',{get:()=>cache.stickers??=image(icon(()=>{
 for(const [kind,draw] of Object.entries(sprites)){
  const [x,y,w,h]=Journal.shapes[kind];
  const z=Math.min(w,h)/200;
  at(x+(w-200*z)/2,y+(h-200*z)/2,z,0,draw)
 }
},1450,1070,1))});
media.sailor=cut(sailor,318);
window.MEDIA=media;
const items=[
 ['tapes-tartan','圣诞格纹胶带',()=>plaids(3,5,194,40,red),50,'packaging'],
 ['sticker-postman-fox','狐狸邮差',fox],
 ['sticker-holly','冬青红果',()=>{twig(69,154,1.8,0);twig(69,154,1.5,.84);for(const x of [64,112,87])dot(x,x===87?160:123,23,red)}],
 ['sticker-train-ticket','雪夜车票',()=>ticket('NORTH POLE',red),82],
 ['sticker-lantern','圣诞提灯',light],['sticker-air-letter','平安夜信封',letter],
 ['sticker-robin-mail','知更鸟信使',robin],['sticker-snow-cabin','雪松小屋',snowCottage],
 ['sticker-pine-tree','冬日杉树',()=>pine(100,190,1.95,leaf)],
 ['sticker-mittens','圣诞手套',mittens],['sticker-snowflake','雪晶',snowflake,200,'decoration'],
 ['meadow-hoop','雏菊花环',()=>{for(let i=0;i<15;i++)flower(100+71*Math.cos(i*tau/15),100+71*Math.sin(i*tau/15),18,i%2?gold:leaf,paper)}],
 ['corner-florist','街角花店',florist],['daisy-kitten','雏菊小猫',cat],
 ['flower-button','花朵纽扣',()=>flower(100,100,81,'#ed9181',gold,6)]
];
const assets=items.map(([key,name,draw,h,type='sticker'],i)=>{
 const winter=i<11,style=winter?'圣诞邮局':'春日花店';
 const src=cut(draw,h);
 return {id:(winter?'christmas:xmas-':'stickers:')+key,name,type,src,thumb:src,style,category:style,subject:name,tags:[style,name],themes:winter?['daily','christmas']:['daily']}
});
window.JournalPacks=[{packId:'moments-demo',name:'海风和雪夜',author:'拾光画匣',license:'演示插画保留著作权',assets}];
window.TIN=[
 ['海风灯塔',lighthouse],['海风船票',()=>ticket('COAST LINE',ink),82],
 ['树莓格纹',()=>plaids(3,6,194,46,'#c16161'),58],
 ['森林格布',()=>plaids(3,6,194,46,leaf),58],['海盐长蝴蝶结',bow],
 ['海边小记',()=>ticket('SEA DIARY',leaf),82],['今天页签',()=>ticket('TODAY',red),82],
 ['旅行水手',sailor,318],['远航帆船',sail],['手冲咖啡',mug],['夏日花束',sprig]
].map(([name,draw,h],i)=>({name,id:'coast-'+(i+1),style:'海岸散步',keywords:'旅行 海风 日常',paper:true,src:cut(draw,h)}))
})();
