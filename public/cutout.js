/* Freehand and shape cuts stay in the editor. Automatic cuts use only the local helper. */
(() => {
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const icons={
    auto:'M3 7V5Q3 3 5 3H8M16 3H19Q21 3 21 5V7M3 17V19Q3 21 5 21H8M16 21H19Q21 21 21 19V17M12 5Q12.8 11 19 12Q12.8 13 12 19Q11.2 13 5 12Q11.2 11 12 5Z',
    free:'M19 17C22 13 22 6 16 4S3 6 3 12Q3 18 11 18Q16 18 15 15Q14 12 11 15Q9 19 19 21',
    ellipse:'M2 12A10 8 0 1 0 22 12A10 8 0 1 0 2 12Z',
    square:'M8 3H16Q21 3 21 8V16Q21 21 16 21H8Q3 21 3 16V8Q3 3 8 3Z',
    heart:'M12 21C6 16 2 13 2 8A5.4 5.4 0 0 1 12 6A5.4 5.4 0 0 1 22 8C22 13 18 16 12 21Z'
  };
  // The Vision helper returns full-frame transparent PNGs. Measure the subject,
  // then grow an even paper rim using the Euclidean distance to its silhouette.
  function outlinedSubject(img){
    const canvas=document.createElement('canvas');
    const W=canvas.width=img.naturalWidth,H=canvas.height=img.naturalHeight;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    c.drawImage(img,0,0);
    const pixels=c.getImageData(0,0,W,H).data;
    let x0=W,y0=H,x1=-1,y1=-1;
    for(let y=0,i=3;y<H;y++)for(let x=0;x<W;x++,i+=4){
      if(pixels[i]<112)continue;
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
    }
    const sw=x1-x0+1,sh=y1-y0+1;
    if(sw<2||sh<2)throw Error('未能辨认照片主体。');
    const s=Math.min(1,1290/Math.max(sw,sh));
    const border=Math.max(2,Math.max(sw,sh)*s*.022),pad=Math.ceil(border)+2;
    const w=canvas.width=Math.round(sw*s)+2*pad,h=canvas.height=Math.round(sh*s)+2*pad;
    c.imageSmoothingQuality='high';
    c.drawImage(img,x0,y0,sw,sh,pad,pad,w-pad*2,h-pad*2);
    const data=c.getImageData(0,0,w,h),p=data.data;
    const dy=new Uint16Array(w*h);
    for(let i=0;i<w*h;i++)dy[i]=p[i*4+3]>=112?0:i<w?h:dy[i-w]+1;
    for(let i=w*(h-1)-1;i>=0;i--)dy[i]=Math.min(dy[i],dy[i+w]+1);
    // For each row the squared distances form parabolas. Keep only the
    // nearest candidates and the x-coordinate where each becomes closest.
    const nearest=new Uint16Array(w),start=new Float32Array(w);
    for(let row=0;row<w*h;row+=w){
      let last=-1;
      for(let x=0;x<w;x++){
        const d=dy[row+x];if(d>border+1)continue;
        let cross;
        while(last>=0){
          const u=nearest[last];
          cross=(x+u+(d*d-dy[row+u]**2)/(x-u))*.5;
          if(cross>start[last])break;
          last--
        }
        nearest[++last]=x;start[last]=last?cross:-Infinity
      }
      for(let x=0,k=0;x<w;x++){
        const i=(row+x)*4;
        if(last<0){p[i+3]=0;continue}
        while(k<last&&start[k+1]<x)k++;
        const u=nearest[k],dist=Math.sqrt((u-x)**2+dy[row+u]**2);
        const a=p[i+3]/255;
        p[i]=p[i]*a+255*(1-a);p[i+1]=p[i+1]*a+254*(1-a);p[i+2]=p[i+2]*a+251*(1-a);
        p[i+3]=255*clamp(border+.5-dist,0,1)
      }
    }
    c.putImageData(data,0,0);
    return {src:canvas.toDataURL('image/png'),w,h}
  }
  function open(host,src,onDone,onCancel){
    const inBrowser=!!window.segmentPerson;
    const local=inBrowser||/^http:\/\/127\.0\.0\.1:\d+$/.test(location.origin);
    const root=document.createElement('section');
    root.className='cut-maker';
    root.innerHTML=`<style>
#sheet:has(.cut-maker){width:min(94vw,544px)}
.cut-maker{--cutH:clamp(162px,41vh,378px);--cutH:clamp(162px,41dvh,378px);display:grid;gap:12px;font-size:13px}
.cut-maker *{box-sizing:border-box;min-width:0}
.cut-maker .cut-modes{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);padding:4px;gap:3px;background:#f1efe6;border-radius:10px}
.cut-maker button{font-size:13px;min-width:0;gap:5px;min-height:36px;padding:6px;border-radius:7px;line-height:1.3}
.cut-maker .cut-modes button{color:#4d6159}
.cut-maker .cut-modes:has([data-cut=auto]) button{flex-direction:column;gap:3px;padding-inline:1px;white-space:nowrap;font-size:clamp(11px,3.2vw,13px)}
.cut-maker .cut-modes button[aria-pressed=true]{background:#fffefa;color:#15514a;font-weight:600;box-shadow:0 1px 4px #34261321}
.cut-maker .cut-modes svg{width:18px;height:18px;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round;fill:none}
.cut-maker .cut-art{position:relative;display:grid;grid-template:100%/minmax(0,1fr);place-items:center;border-radius:9px;overflow:hidden;height:var(--cutH);isolation:isolate;background-color:#e4e6dd;background-image:radial-gradient(#82907f57 .8px,transparent 1px);background-size:12px 12px;touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}
.cut-maker #cutCanvas{display:block;width:min(100%,calc(var(--cutH)*var(--ar,1)));height:auto;touch-action:none;cursor:crosshair}
.cut-maker .cut-proof{display:block;max-width:86%;max-height:calc(var(--cutH)*.86);filter:drop-shadow(0 5px 5px #31200536);transform:rotate(-2deg)}
.cut-maker .cut-status{font-size:13px;line-height:1.45;color:#586b60;margin:0}
.cut-maker .cut-status[data-error=true]{color:#a23820}
.cut-maker .cut-art[aria-busy=true]::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#173a393d 0%,#7ce9b866 48%,#eaffed 49%,#19524622 50%);background-size:100% 200%;animation:cut-scan 2.2s ease-in-out infinite alternate}
@keyframes cut-scan{to{background-position:0 100%}}
@media(prefers-reduced-motion:reduce){.cut-maker .cut-art[aria-busy=true]::after{animation:none;background:#173a393d}}
.cut-maker .cut-row{display:flex;align-items:center;gap:9px;justify-content:space-between}
.cut-maker .cut-tools{justify-content:flex-start;gap:8px}
.cut-maker .cut-row label{display:flex;align-items:center;gap:6px;color:#4d6159;flex:1;white-space:nowrap}
.cut-maker .cut-row input{min-width:42px;flex:1;width:100%;accent-color:#18564e}
.cut-maker .cut-tools button{color:#18564e;padding-inline:9px}
.cut-maker .cut-tools [data-cut=preview]{background:#e1eae1;margin-left:auto}
.cut-maker .cut-tools [data-cut=preview].start{width:100%;background:#18564e;color:white;min-height:40px}
.cut-maker .cut-footer{border-top:1px solid #deded2;padding-top:11px}
.cut-maker .cut-footer button{padding:9px 16px;font-size:14px}
.cut-maker [hidden]{display:none!important}
@media(max-width:460px){.cut-maker .cut-modes button{flex-direction:column;font-size:12px;gap:3px}.cut-maker .cut-row{gap:5px}.cut-maker .cut-tools button{padding-inline:6px}.cut-maker{gap:9px}}
@media(max-height:620px){.cut-maker{--cutH:35dvh;gap:7px}}
</style>
<div class="cut-modes" role="group" aria-label="剪贴形状"></div>
<div class="cut-art">
  <canvas id="cutCanvas" hidden aria-label="沿着照片里的轮廓画一圈，松手自动闭合"></canvas>
  <img class="cut-proof" alt="剪好的贴纸" draggable="false" hidden>
</div>
<p class="cut-status" role="status" aria-live="polite">正在读取照片…</p>
<div class="cut-row cut-tools">
 <label hidden>大小 <input aria-label="剪贴范围大小" type="range" min="18" max="100" value="87"></label>
 <button type="button" data-cut="redraw" disabled>重画</button>
 <button type="button" data-cut="preview" disabled>预览贴纸</button>
</div>
<div class="cut-row cut-footer"><button type="button" data-cut="cancel">取消</button><button type="button" class="main" data-cut="done" disabled>贴到作品</button></div>`;
    host.replaceChildren(root);
    const $=s=>root.querySelector(s),btn=k=>$('[data-cut="'+k+'"]');
    const cv=$('#cutCanvas'),ctx=cv.getContext('2d'),preview=$('.cut-proof');
    const range=$('input'),resize=$('label'),status=$('.cut-status'),modes=$('.cut-modes');
    const image=new Image();
    let W,H,mode=local?'auto':'free',focus,points=[],selection=null,crop=null,drag=null,proof=false;
    let pending=null,automatic=null,retry=false;
    const art=$('.cut-art'),dialog=host.closest('dialog');
    const alive=()=>host.contains(root);
    const say=(msg,err=false)=>{status.textContent=msg;status.dataset.error=String(err)};
    const hint=()=>say(mode==='auto'?(inBrowser?'在当前浏览器识别人像。物品可选自由圈选。':'自动找出人物或物品，加上白边。照片只在本机处理。'):mode==='free'?'沿着照片里的轮廓画一圈，松手自动闭合。':'拖动选框调整位置，下方滑杆可以改变大小。');
    for(const [k,title] of Object.entries({auto:'一键抠图',free:'自由圈选',ellipse:'椭圆',heart:'心形',square:'圆角方形'})){
      if(k==='auto'&&!local)continue;
      const b=document.createElement('button');b.type='button';b.dataset.cut=k;b.disabled=true;
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'+title;
      b.setAttribute('aria-pressed',String(k===mode));modes.append(b);
      b.onclick=()=>k==='auto'?autoCut():choose(k);
    }
    function stop(){
      pending?.abort();pending=null
    }
    dialog?.addEventListener('close',stop,{once:true});
    async function autoCut(){
      if(!local||pending||!W)return;
      choose('auto');
      if(automatic){crop=automatic;review();return}
      const job=pending=new AbortController();
      const current=()=>pending===job&&alive()&&(!dialog||dialog.open);
      const timeout=setTimeout(()=>job.abort(),105000);
      const opts={signal:job.signal,mode:'same-origin',redirect:'error',cache:'no-store'};
      draw();say('正在准备人像识别，首次使用可能需要一点时间…');
      try{
        if(inBrowser){
          say('正在本机识别人像，首次需要下载识别模型…');
          const im=await Promise.race([window.segmentPerson(cv),new Promise((_,reject)=>{
            job.signal.addEventListener('abort',()=>reject(Error('人像识别已停止。')),{once:true})
          })]);
          if(current()){crop=automatic=outlinedSubject(im);review()}
          return;
        }
        const check=await fetch('/api/cut',opts);
        if(!check.ok||!(await check.json()).available)throw Error('本机暂时无法自动抠图。');
        if(!current())return;
        say('正在识别照片里的主体…');
        const response=await fetch('/api/cut',{...opts,method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({image:cv.toDataURL('image/jpeg',.96)})});
        const data=await response.json();
        if(!current())return;
        if(!response.ok||!data.image?.startsWith('data:image/png;base64,'))throw Error(data.error||'这次没能识别主体。');
        const result=new Image();result.src=data.image;await result.decode();
        if(!current())return;
        crop=automatic=outlinedSubject(result);
        review()
      }catch(e){
        if(!current())return;
        retry=true;
        const msg=job.signal.aborted?'本机抠图超时。':/^[\u4e00-\u9fff]/.test(e.message)?e.message:'无法连接本机抠图服务。';
        say(msg.replace(/，请手动圈选。$/,'。')+'可以重试，或改用「自由圈选」。',true)
      }finally{
        clearTimeout(timeout);
        if(pending===job){pending=null;if(alive())draw()}
      }
    }
    function choose(k){
      stop();
      drag=null;mode=k;points=[];selection=null;crop=null;proof=false;
      for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.cut===k));
      if(k!=='free'&&k!=='auto')shape();
      hint();draw()
    }
    function shape(){
      const r=range.valueAsNumber/100,side=Math.min(W,H),wide=mode==='ellipse';
      const w=(wide?W:side)*r,h=(wide?H:side)*r;
      focus.x=clamp(focus.x,w/2,W-w/2);focus.y=clamp(focus.y,h/2,H-h/2);
      const x=focus.x-w/2,y=focus.y-h/2,p=new Path2D();
      if(wide)p.ellipse(focus.x,focus.y,w/2,h/2,0,0,Math.PI*2);
      else if(mode==='square')p.roundRect(x,y,w,h,w*.13);
      else{
        p.moveTo(x+w*.5,y+h);
        p.bezierCurveTo(x+w*.41,y+h*.91,x,y+h*.58,x,y+h*.29);
        p.bezierCurveTo(x,y-h*.01,x+w*.31,y-h*.117,x+w*.5,y+h*.155);
        p.bezierCurveTo(x+w*.69,y-h*.117,x+w,y-h*.01,x+w,y+h*.29);
        p.bezierCurveTo(x+w,y+h*.58,x+w*.59,y+h*.91,x+w*.5,y+h);
      }
      p.closePath();selection={p,x,y,w,h};crop=null;
    }
    function freePath(closed){
      const p=new Path2D(),n=points.length,a=points[0],z=points[n-1];
      if(closed)p.moveTo((a.x+z.x)/2,(a.y+z.y)/2);else p.moveTo(a.x,a.y);
      for(let j=0;j<(closed?n:n-1);j++){
        const b=points[j],q=points[(j+1)%n];
        p.quadraticCurveTo(b.x,b.y,(b.x+q.x)/2,(b.y+q.y)/2);
      }
      if(closed)p.closePath();else p.lineTo(z.x,z.y);
      return p
    }
    function draw(){
      const auto=mode==='auto',can=auto?!!crop:!!selection&&!drag;
      art.setAttribute('aria-busy',String(!!pending));
      if(local)btn('auto').disabled=!!pending;
      btn('done').disabled=!can||!!pending;
      btn('preview').disabled=auto?!!pending:!can;
      btn('preview').classList.toggle('start',auto&&!crop);
      btn('redraw').hidden=auto;
      btn('redraw').disabled=!!drag||(!selection&&!points.length);
      btn('redraw').textContent=mode==='free'?'重画':'复位';
      btn('preview').textContent=auto?(pending?'正在抠图…':proof?'查看原图':crop?'预览贴纸':retry?'重新抠图':'开始抠图'):proof?'返回调整':'预览贴纸';
      resize.hidden=auto||mode==='free'||proof;
      preview.hidden=!proof;cv.hidden=proof;
      if(proof)return;
      cv.style.cursor=auto?'default':mode==='free'?'crosshair':drag?'grabbing':'grab';
      cv.setAttribute('aria-label',auto?'原始照片':mode==='free'?'沿着照片里的轮廓画一圈，松手自动闭合':'拖动调整选框');
      ctx.clearRect(0,0,W,H);ctx.drawImage(image,0,0,W,H);
      const cut=selection?.p||(points.length?freePath(false):null);
      if(!cut)return;
      if(selection){
        ctx.save();ctx.fillStyle='rgba(20,39,34,.55)';ctx.fillRect(0,0,W,H);
        ctx.clip(cut);ctx.drawImage(image,0,0,W,H);ctx.restore()
      }
      const unit=W/Math.max(1,cv.getBoundingClientRect().width);
      ctx.save();ctx.lineJoin=ctx.lineCap='round';
      ctx.lineWidth=4*unit;ctx.strokeStyle='#193c3b9e';ctx.stroke(cut);
      ctx.lineWidth=2.6*unit;ctx.strokeStyle='#fffef8';ctx.stroke(cut);
      ctx.lineWidth=1.2*unit;ctx.setLineDash([5*unit,5*unit]);ctx.strokeStyle='#315e55';ctx.stroke(cut);
      if(points.length&&drag){
        ctx.beginPath();ctx.arc(points[0].x,points[0].y,4*unit,0,Math.PI*2);
        ctx.fillStyle='#ffd384';ctx.fill()
      }
      ctx.restore()
    }
    function makeSticker(){
      if(crop)return crop;
      if(!selection)return null;
      try{
        const {p,x,y,w,h}=selection;
        const border=Math.max(2,Math.max(w,h)*.022);
        const scale=Math.min(2,1360/(Math.max(w,h)+border*2+4));
        const pad=Math.ceil(border*scale)+2;
        const canvas=document.createElement('canvas');
        canvas.width=Math.ceil(w*scale)+2*pad;canvas.height=Math.ceil(h*scale)+2*pad;
        const c=canvas.getContext('2d');
        c.setTransform(scale,0,0,scale,pad-x*scale,pad-y*scale);
        c.lineWidth=border*2;c.lineJoin='round';c.strokeStyle='#fffefb';c.stroke(p);
        c.clip(p);c.imageSmoothingQuality='high';c.drawImage(image,0,0,W,H);
        const png=canvas.toDataURL('image/png');
        if(!png.startsWith('data:image/png;base64,'))throw Error();
        crop={src:png,w:canvas.width,h:canvas.height};
        return crop
      }catch{
        say('无法剪出这张照片，请重新上传一张本机照片。',true);return null
      }
    }
    function review(){
      const out=makeSticker();if(!out)return;
      proof=true;preview.src=out.src;draw();say('白边也会一起贴上。满意后，点「贴到作品」。')
    }
    function pos(e){
      const r=cv.getBoundingClientRect();
      return {x:clamp((e.clientX-r.left)*W/r.width,0,W),y:clamp((e.clientY-r.top)*H/r.height,0,H)}
    }
    function track(e){
      const pt=pos(e);
      if(mode==='free'){
        const q=points.at(-1);
        if(Math.hypot(q.x-pt.x,q.y-pt.y)>Math.max(W,H)/950)points.push(pt)
      }else{
        focus.x=pt.x+drag.dx;focus.y=pt.y+drag.dy;shape()
      }
    }
    cv.onpointerdown=e=>{
      if(!W||mode==='auto'||drag||!e.isPrimary||e.button!==0)return;
      e.preventDefault();cv.setPointerCapture(e.pointerId);
      const q=pos(e),inside=selection&&ctx.isPointInPath(selection.p,q.x,q.y);
      drag={id:e.pointerId,dx:inside?focus.x-q.x:0,dy:inside?focus.y-q.y:0};
      if(mode==='free'){points=[q];selection=null;crop=null}else track(e);
      hint();draw()
    };
    cv.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      e.preventDefault();track(e);draw()
    };
    cv.onpointercancel=cv.onlostpointercapture=e=>{
      if(drag?.id!==e.pointerId)return;
      drag=null;points=[];draw()
    };
    cv.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      track(e);drag=null;
      if(mode!=='free'){draw();return}
      const xs=points.map(a=>a.x),ys=points.map(a=>a.y);
      const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
      const area=Math.abs(points.reduce((s,v,j)=>{
        const next=points[(j+1)%points.length];return s+v.x*next.y-v.y*next.x
      },0))/2;
      if(points.length<3||Math.min(w,h)<Math.min(W,H)*.016||area<w*h*.025){
        points=[];draw();say('还没圈出完整区域，请沿轮廓再画一圈。',true);return
      }
      selection={p:freePath(true),x,y,w,h};draw();review()
    };
    range.oninput=()=>{shape();draw()};
    btn('preview').onclick=()=>{
      if(mode==='auto'&&!crop){autoCut();return}
      if(proof){proof=false;hint();draw()}else review()
    };
    btn('redraw').onclick=()=>{focus={x:W/2,y:H/2};range.value=87;choose(mode)};
    btn('done').onclick=async()=>{
      const out=makeSticker();if(!out)return;
      btn('done').disabled=true;
      try{await onDone(out)}finally{if(alive())btn('done').disabled=false}
    };
    btn('cancel').onclick=()=>{stop();onCancel()};
    image.onload=()=>{
      if(!alive())return;
      const scale=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
      W=cv.width=Math.max(1,Math.round(image.naturalWidth*scale));
      H=cv.height=Math.max(1,Math.round(image.naturalHeight*scale));
      cv.style.setProperty('--ar',W/H);focus={x:W/2,y:H/2};
      for(const b of modes.children)b.disabled=false;
      choose(mode);if(inBrowser)autoCut()
    };
    image.onerror=()=>{if(alive())say('照片无法读取，请重新上传。',true)};
    try{
      const url=new URL(src,document.baseURI);
      if(!['data:','blob:'].includes(url.protocol)&&url.origin!==location.origin)throw Error();
      image.src=url.href
    }catch{image.onerror()}
  }
  window.Cutout={open,outlinedSubject};
})();
