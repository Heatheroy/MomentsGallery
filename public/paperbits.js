/* Original, locally drawn stationery for the collage desk. */
(() => {
  'use strict';
  const TAU = 2 * Math.PI, SCALE = 3;
  const serif = '"Songti SC","Noto Serif CJK SC","STSong",SimSun,serif';
  const mono = '"Courier New",monospace';
  const seed = n => () => ((n = Math.imul(1664525, n) + 1013904223 | 0) >>> 0) / 4294967296;
  const cache = new Map();
  function path(c,d,fill,stroke,width=1) {
    const p = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) { c.fillStyle=fill; c.fill(p); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
    return p;
  }
  function circle(c,x,y,r,fill,stroke,w) {
    const p = new Path2D(); p.arc(x,y,r,0,TAU);
    return path(c,p,fill,stroke,w);
  }
  function tone(c,x,y,u,v,colors) {
    const g=c.createLinearGradient(x,y,u,v);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  function type(c,s,x,y,font,ink,align='center',max=500) {
    c.fillStyle=ink; c.font=font; c.textAlign=align;
    c.fillText(s,x,y,max);
  }
  function sparkle(c,x,y,r,ink) {
    c.save(); c.translate(x,y); c.scale(r,r);
    path(c,'M0 -1 Q.14 -.12 .89 0 Q.13 .13 0 1 Q-.12 .12 -.89 0 Q-.14 -.11 0 -1Z',ink);
    c.restore();
  }
  // Paint on a private sheet. All perforations and worn ink leave the collage below intact.
  function distress(c,w,h,count,radius,seedNumber) {
    const rnd=seed(seedNumber);
    c.save(); c.globalCompositeOperation='destination-out';
    c.fillStyle='#000';
    for (let i=0;i<count;i++) {
      const x=rnd()*w,y=rnd()*h,r=(.15+rnd()**3)*radius;
      c.globalAlpha=.35+rnd()*.65;
      c.beginPath(); c.ellipse(x,y,r*(.7+rnd()),r*(.45+rnd()),rnd()*TAU,0,TAU); c.fill();
    }
    c.restore();
  }
  function grain(c,amount,worn) {
    const {width:w,height:h}=c.canvas;
    const img=c.getImageData(0,0,w,h),d=img.data,rnd=seed(512);
    for(let i=0;i<d.length;i+=4) {
      if(!d[i+3]) continue;
      const g=(rnd()+rnd()-1)*amount;
      d[i]+=g; d[i+1]+=g; d[i+2]+=g;
      if(worn) d[i+3]*=.52+.48*rnd();
    }
    c.putImageData(img,0,0);
  }
  function ticket(c,{date,text,face,size,color}) {
    const dark='#174e50', rust='#b84325', gold='#efb259', cream='#fff4d7';
    const border='M0 12 A12 12 0 0 0 12 0 H326 A8 8 0 0 0 342 0 H428 A12 12 0 0 0 440 12 V139 A12 12 0 0 0 428 151 H342 A8 8 0 0 0 326 151 H12 A12 12 0 0 0 0 139Z';
    c.save();
    const edge=path(c,border,tone(c,3,0,420,91,['#efd395','#fbebc5','#ffeecc','#efd39a']));
    c.clip(edge);
    for(let i=-5;i<27;i++) {
      const y=7*i;
      path(c,'M15 '+y+'q22 -8 42 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0t42 0',null,'#55766025',.62);
    }
    c.fillStyle=dark; c.fillRect(0,0,36,151);
    c.fillStyle=gold; c.fillRect(30,0,1,151);
    c.save();c.translate(21,75.5);c.rotate(-Math.PI/2);
    type(c,'ADMIT ONE',0,0,'bold 13px '+mono,cream);
    [-48,48].forEach(x=>sparkle(c,x,-4.5,5,gold));
    c.restore();

    const frame='M42 7H319Q320 14 327 15V136Q320 137 319 144H42Z M341 15Q348 14 349 7H424Q425 15 433 16V135Q425 136 424 144H349Q348 137 341 136Z';
    path(c,frame,null,dark,1.55);
    path(c,'M51 34H317M51 104H317M51 107H317',null,dark,1.15);
    type(c,'M E M O R Y   R A I L',52,26,'bold 12px '+mono,dark,'left',161);
    const num=(date.replace(/\D/g,'')||'001').slice(-6).padStart(6,'0');
    type(c,'Nº '+num,315,26,'bold 13px '+mono,rust,'right');
    const chars=Array.from(text || '海岸慢车');
    if(chars.length<10) {
      type(c,chars.join(''),53,84+(size-42)*.36,(face?'400 ':'bold ')+size+'px '+(face||serif),color||dark,'left',171);
    } else {
      const half=Math.ceil(chars.length/2);
      [chars.slice(0,half),chars.slice(half)].forEach((line,i)=>
        type(c,line.join(''),53,61+27*i,'bold 23px '+serif,color||dark,'left',170));
    }

    // A miniature viaduct crossing the sunlit bay.
    circle(c,283,59,19,'#dc6435');
    path(c,'M228 70L240 61L247 64L256 58L267 69L276 73L301 62L309 59L317 60V79H228Z','#648d80');
    path(c,'M228 83L235 81L245 69L263 81L280 89L296 79L309 71L317 70V97H228Z',dark);
    path(c,'M228 79H317V98H228Z','#9ec1ad');
    path(c,'M230 76H316',null,cream,1.4);
    path(c,'M228 79H317V98H309V91a6 7 0 0 0-12 0V98H293V91a6 7 0 0 0-12 0V98H277V91a6 7 0 0 0-12 0V98H261V91a6 7 0 0 0-12 0V98H245V91a6 7 0 0 0-12 0V98H228Z',dark);
    path(c,'M236 69H299L305 75H236Z',dark,cream,.9);
    for(let i=0;i<12;i++) {c.fillStyle=cream;c.fillRect(238+i*5,70.3,3.2,2.6)}
    path(c,'M238 46Q243 45 244 49Q246 44 252 44M250 51Q253 50 255 53Q256 49 260 49',null,dark,1.35);
    path(c,'M227 97H318',null,'#518a83',1.2);
    path(c,'M267 88h7M254 93h6M234 94h7M265 95h9M296 94h6M283 91h4',null,cream,1.1);

    type(c,date,54,131,'bold 18px '+mono,dark,'left',128);
    path(c,'M189 112V138',null,'#174e50ab',1);
    type(c,'拾 光 纪 念',254,131,'bold 15px '+serif,rust);
    c.save();c.setLineDash([3,4]);path(c,'M334 11V140',null,'#916d4a',1.2);c.restore();

    type(c,'T R I P',387,30,'bold 13px '+mono,dark);
    type(c,'01',386,77,'italic bold 52px Georgia,serif',rust);
    path(c,'M350 87H424',null,dark,1.3);
    const rnd=seed(20); c.fillStyle=dark;
    for(let x=351;x<422;) {
      const w=.7+Math.floor(rnd()*3)*.95;
      c.fillRect(x,94,w,24);x+=w+1+rnd()*1.75;
    }
    type(c,'SG '+num,387,132,'bold 11px '+mono,dark);
    path(c,border,null,'#7c531755',2);
    c.restore();
    c.save();c.globalCompositeOperation='destination-out';
    for(let y=16;y<139;y+=5.5) for(const x of [0,440]) circle(c,x,y,1.55,'#000');
    c.restore();
  }
  function stamp(c,{date,color}) {
    const ink=color||'#ac422d';
    c.save();c.translate(91,91);c.lineCap='round';c.lineJoin='round';
    circle(c,0,0,86,null,ink,3);circle(c,0,0,80,null,ink,1);
    circle(c,0,0,59,null,ink,1.7);
    const arc=(str,r,total,below,size,font)=>{
      const letters=Array.from(str);
      letters.forEach((s,i)=>{
        c.save(); c.rotate(total*(i/(letters.length-1)-.5)*(below?-1:1));
        type(c,s,0,(below?r:-r)+size*.34,'bold '+size+'px '+font,ink);
        c.restore();
      });
    };
    arc('MEMORY POST',69.4,2.34,false,15,'Georgia,serif');
    arc('拾光画匣',69,1.47,true,17,serif);
    for(const sign of [-1,1]) {
      sparkle(c,sign*69,1,7,ink);
      circle(c,sign*63,27,2.2,ink);
      circle(c,sign*54,43,1.7,ink);
    }
    c.save(); c.beginPath();c.arc(0,0,54,0,TAU);c.clip();
    path(c,'M-56 17H56M-56 -3H56',null,ink,2.2);
    path(c,'M-16 -3A19 19 0 0 1 22 -3Z',ink);
    for(let a=0;a<10;a++) {
      c.save();c.translate(3,-3);c.rotate(Math.PI*(a+.5)/10);
      path(c,'M-23 0H-'+(a%2?30:27),null,ink,1.8);c.restore();
    }
    path(c,'M-36 -28Q-29 -28 -27 -23Q-26 -29 -20 -31M-20 -37Q-14 -37 -12 -33Q-10 -39 -5 -39M17 -36Q23 -37 26 -32Q28 -39 34 -38',null,ink,2.35);
    for(let j=0;j<2;j++) {
      const p=new Path2D(); const y=4+j*7;
      p.moveTo(-64,y);
      for(let i=-64;i<57;i+=28)p.bezierCurveTo(i+12,y-7,i+16,y+7,i+28,y);
      path(c,p,null,ink,2.35);
    }
    type(c,date,0,34,'bold 14.5px '+mono,ink,'center',82);
    path(c,'M-23 41H23',null,ink,2);
    c.restore();c.restore();
    distress(c,182,182,2500,.87,21);
    distress(c,182,182,170,1.74,7);
  }
  function postage(c) {
    const blue='#144968', pale='#fff4d8';
    c.save();
    c.fillStyle='#fff4da';c.fillRect(0,0,145,182);
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<17;i++)for(const y of [0,182])circle(c,(i+.5)*145/17,y,2.81,'#000');
    for(let i=0;i<21;i++)for(const x of [0,145])circle(c,x,(i+.5)*182/21,2.81,'#000');
    c.restore();
    c.fillStyle=blue;c.fillRect(7,7,131,168);
    c.fillStyle=pale;c.fillRect(8.5,8.5,128,165);
    c.save(); c.beginPath();c.rect(10,10,125,162); c.clip();
    c.fillStyle=tone(c,0,10,0,99,['#98c6cf','#ffebbb','#ffc582']);c.fillRect(10,10,126,103);
    circle(c,91,60,25,'#ed703c');
    path(c,'M82 56L106 54Q110 51 115 53Q120 47 127 50L143 48V56ZM13 63L37 61Q41 57 47 60L72 62Z',pale);
    path(c,'M6 68L25 60L41 67L47 65L73 79L97 69L110 73L122 65L138 58V108H5Z','#819daa');
    path(c,'M5 83L22 71L36 77L43 75L56 82L81 95L95 89L103 89L118 80L137 74V112H4Z','#4b7c96');
    path(c,'M11 99H137V149H8Z',tone(c,0,98,0,145,['#75b7bb','#277a9d','#185372']));
    path(c,'M10 102L9 75L21 82L33 83L49 96L62 100L60 102ZM95 104L112 98L118 91L126 90L135 77V105Z','#265774');
    path(c,'M14 112L47 111M103 110H130M8 116H24M107 136H136M34 119H51',null,'#d4f5e2',1);
    const rnd=seed(51);
    for(let i=0;i<32;i++) {
      c.fillStyle=i%3===0?'#fff0ba':'#ffc078';
      c.fillRect(91+(rnd()-.5)*(20+i),101+i*1.26,2+rnd()*10,.55+rnd());
    }
    path(c,'M37 129H80L72 135H46Z',blue);
    path(c,'M41 126L62 86L62 126ZM65 125V97L78 125Z',pale);
    path(c,'M57 135H83M41 137H62',null,'#ceecdf',1);
    path(c,'M63 86V127',null,blue,1.5);
    path(c,'M63 86L54 90L63 92Z','#cf4427');
    path(c,'M10 115L24 125L30 137L52 144L73 149L87 145L98 148L114 136L123 131L134 117L140 149V181H4Z',blue);
    type(c,'80',17,43,'bold 32px Georgia,serif',blue,'left',36);
    type(c,'分',54,43,'bold 10px '+serif,blue,'left');
    path(c,'M64 27Q70 27 71 31Q73 26 77 26M75 20Q79 20 80 22Q82 19 85 19',null,blue,1.4);
    type(c,'海 岸',36,164,'bold 14px '+serif,pale);
    path(c,'M62 153V166',null,'#edbd73',1);
    type(c,'COAST MAIL',98,163,'bold 10px '+mono,pale);
    c.restore();
  }
  function clip(c) {
    const wire='M19 62V129C19 147 43 147 43 129V28C43 5 8 4 8 28V132C8 168 57 168 57 132V43';
    c.save(); c.lineJoin=c.lineCap='round';
    for(const [dx,dy,line,col] of [
      [1.5,2.2,8,'#4b230c25'],[.7,1.5,7,'#3a1e0c4b'],[0,0,6.8,'#64421c'],
      [0,0,5.7,tone(c,0,3,12,162,['#e0b665','#86602d','#ecbf66','#a27435','#fcdf8b','#93652e'])],
      [-.58,-.52,3.6,tone(c,0,8,18,150,['#fff2ba','#c69043','#ffe6a0','#c89857','#ebc67e'])],
      [-1.1,-1,1.15,tone(c,0,0,7,168,['#fff8cf','#f3df93','#ffffdb','#f8d288','#ffffdb'])],
      [2,1.5,.8,'#66350670']
    ]) {
      c.save(); c.translate(dx,dy);path(c,wire,null,col,line);c.restore();
    }
    circle(c,18.4,61,1.1,'#fff3b8');circle(c,56,42.5,1.1,'#fff3b8');
    c.restore();
  }
  function tape(c,{color},checks) {
    const rnd=seed(checks?15:87),p=new Path2D();
    p.moveTo(4,1);
    for(let x=5;x<191;x+=2)p.lineTo(x,.45+rnd()*.7);
    for(let y=1;y<47;y++)p.lineTo(191+rnd()*4.5-1.5*Math.cos(y*.4),y);
    for(let x=192;x>6;x-=2)p.lineTo(x,46.9+rnd()*.8);
    for(let y=47;y>0;y--)p.lineTo(3+rnd()*4+1.9*Math.sin(y*.36),y);
    p.closePath();c.save();c.clip(p);
    c.globalAlpha=checks ? .69 : .72;
    c.fillStyle=checks?'#fff9e6':color||'#d7a968';
    c.fillRect(0,0,196,48);
    if(checks){
      c.globalAlpha=.56;c.fillStyle=color||'#527e92';
      for(let i=0;i<196;i+=17)c.fillRect(i,0,8.5,48);
      for(let i=0;i<48;i+=17)c.fillRect(0,i+2,196,8.5);
    }
    c.globalAlpha=1;
    for(let i=0;i<630;i++){
      c.fillStyle=i%2?'#ffffff2b':'#80540c19';
      c.fillRect(rnd()*196,rnd()*48,1+rnd()*8,.25+rnd()*.6);
    }
    path(c,p,null,'#fff9e991',1.6);c.restore();
  }
  function pencil(c,d,ink,width,n) {
    const rnd=seed(n);
    c.save(); c.lineCap='round';c.lineJoin='round';
    c.globalAlpha=.82;path(c,d,null,ink,width*.77);
    for(let i=0;i<19;i++) {
      c.save();c.translate((rnd()-.5)*width,(rnd()-.5)*width);
      c.globalAlpha=.22+rnd()*.48;
      c.setLineDash([8+rnd()*28,rnd()*14]);
      path(c,d,null,ink,.3+rnd()*.92);
      c.restore();
    }
    c.restore();
  }
  function heart(c) {
    pencil(c,'M56 33C49 7 18 2 11 22C2 44 33 67 54 89','#c33827',8,33);
    pencil(c,'M53 37C79 -10 122 4 106 36C97 55 62 69 53 87','#d13b25',8,15);
    distress(c,120,100,1640,.72,29);
  }
  function stars(c) {
    const ink='#d88b17';
    pencil(c,'M48 11Q41 42 12 51Q44 49 51 85Q57 54 86 45Q53 43 47 14',ink,6,23);
    pencil(c,'M102 7Q101 24 85 30Q103 28 107 46Q107 28 126 25Q105 25 102 8','#e69c16',4.7,17);
    pencil(c,'M102 63L106 87M92 77L117 71M13 13L24 21M13 23L23 10',ink,4.5,3);
    distress(c,140,100,1450,.62,11);
  }
  const items={
    ticket:[440,151,ticket], stamp:[182,182,stamp], postage:[145,182,postage],
    clip:[65,165,clip], tape:[196,48,tape], checks:[196,48,(c,o)=>tape(c,o,true)],
    heart:[120,100,heart], stars:[140,100,stars]
  };
  function draw(ctx,kind,w,h,info={}) {
    if(!Object.prototype.hasOwnProperty.call(items,kind)||!(w>0&&h>0))return;
    const [width,height,paint]=items[kind];
    const o={
      face:info.face||null,
      size:kind==='ticket'?Math.max(8,Math.min(60,info.size||42)):null,
      date:kind==='ticket'||kind==='stamp'?String(info?.date||'2026.08.12').slice(0,16):'',
      text:kind==='ticket'?Array.from(String(info?.text||'').trim()).slice(0,24).join(''):'',
      color:(kind==='tape'||kind==='checks'||kind==='ticket'||kind==='stamp')&&/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(info?.color)?info.color:''
    };
    const key=JSON.stringify([kind,o]);
    let sheet=cache.get(key);
    if(!sheet) {
      sheet=document.createElement('canvas');sheet.width=width*SCALE;sheet.height=height*SCALE;
      const c=sheet.getContext('2d');
      c.scale(SCALE,SCALE);
      paint(c,o);
      c.resetTransform();
      if(kind!=='clip')grain(c,kind==='stamp'?34:kind==='postage'?39:28,kind==='stamp');
      if(cache.size>=18)cache.delete(cache.keys().next().value);
      cache.set(key,sheet);
    }
    ctx.drawImage(sheet,0,0,w,h);
  }
  window.PaperBits={draw};
})();
