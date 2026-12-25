/* A stroke is saved as a centreline and a nib. All texture is deterministic,
   in units of the nib width, so zooming and exporting preserve the same marks. */
(()=>{
'use strict';
const colors=[
 '#fffdf3','#f8e334','#f5b929','#f08331','#e55236','#b32233',
 '#f39ba8','#d84e7c','#b0498e','#804eaa','#4b3f91','#2c4eaf',
 '#267ec5','#69bfe1','#17a8ad','#147266','#3a9b53','#9bbd40',
 '#f0c39d','#bd8236','#8f5137','#58362b','#808790','#232631'
];
const colorNames=[
 '白色','柠檬黄','金黄','橙色','朱红','深红',
 '粉红','玫红','紫红','紫色','蓝紫','群青',
 '湖蓝','天蓝','青色','墨绿','草绿','黄绿',
 '浅杏','土黄','赭石','熟褐','灰色','黑色'
];
const pens=['钢笔','彩铅','蜡笔','荧光笔','毛笔','星光笔'];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// Midpoint interpolation removes mouse jitter, preserving both end positions.
function smooth(pts,unit){
 const out=[pts[0]];
 for(let j=1;j<pts.length-1;j++){
  const a=out[out.length-1],p=pts[j],next=pts[j+1];
  const x=(p[0]+next[0])/2,y=(p[1]+next[1])/2;
  const n=clamp(Math.ceil((Math.hypot(p[0]-a[0],p[1]-a[1])+Math.hypot(p[0]-x,p[1]-y))/unit-1e-6),2,6);
  for(let i=1;i<=n;i++){
   const t=i/n,s=1-t;
   out.push([s*s*a[0]+2*s*t*p[0]+t*t*x,s*s*a[1]+2*s*t*p[1]+t*t*y]);
  }
 }
 if(pts.length>1)out.push(pts[pts.length-1]);
 return out;
}
function resample(pts,line,spacing){
 const ends=[0];let total=0;
 for(let j=1;j<pts.length;j++){
  total+=Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1])/line;
  ends.push(total);
 }
 if(total<.001)return [{x:pts[0][0],y:pts[0][1],nx:0,ny:1,s:0,t:0,turn:0}];
 const step=Math.max(spacing,total/1900),count=Math.ceil(total/step-1e-6),samples=[];
 let at=1;
 for(let j=0;j<=count;j++){
  const s=Math.min(j*step,total);
  while(at<ends.length-1&&ends[at]<s)at++;
  const p=pts[at-1],q=pts[at];
  const a=clamp((s-ends[at-1])/Math.max(ends[at]-ends[at-1],1e-12),0,1);
  samples.push({x:p[0]+(q[0]-p[0])*a,y:p[1]+(q[1]-p[1])*a,s,t:s/total});
 }
 for(let i=0;i<samples.length;i++){
  const prev=samples[Math.max(0,i-1)],next=samples[Math.min(count,i+1)];
  const dx=next.x-prev.x,dy=next.y-prev.y,r=Math.hypot(dx,dy);
  const nx=r?-dy/r:0,ny=r?dx/r:1;
  Object.assign(samples[i],{nx,ny,turn:i?1-prev.nx*nx-prev.ny*ny:0});
 }
 return samples;
}
function draw(c,pts,line,color,brush=0){
 if(!pts?.length||!(line>0)||!Number.isFinite(line))return;
 brush=Number(brush);
 const path=smooth(pts,line),alpha=c.globalAlpha;
 c.save();
 try{
  c.strokeStyle=c.fillStyle=color;
  c.lineJoin=c.lineCap='round';
  const opacity=a=>{c.globalAlpha=alpha*a};
  const basic=(width,a=1)=>{
   opacity(a);
   c.lineWidth=width*line;
   c.beginPath();c.moveTo(...path[0]);
   for(let i=1;i<path.length;i++)c.lineTo(...path[i]);
   if(path.length===1)c.lineTo(...path[0]);
   c.stroke()
  };
  let seed=27479;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  if(brush===1||brush===2){
   const wax=brush===2,points=resample(path,line,wax?.24:.34);
   // Coloured pencil follows the stroke in fine irregular strands.
   // Wax lays down broader, interrupted chips and leaves flecks of paper.
   basic(wax?1.13:.54,wax?.27:.23);
   const n=wax?12:8;
   for(let k=0;k<n;k++){
    opacity(wax?.48:.42);
    const offset=((k+.5)/n-.5)*(wax?1.48:.9);
    c.beginPath(); c.lineWidth=line*(wax?.15+.09*random():.052+.05*random());
    let lift=true;
    for(const p of points){
     if(random()<(wax?.19:.092)){lift=true;continue}
     const side=line*(offset+(random()-.5)*(wax?.15:.069));
     const x=p.x+p.nx*side,y=p.y+p.ny*side;
     if(lift){c.moveTo(x,y);c.lineTo(x+.002*line,y);lift=false}
     else c.lineTo(x,y);
    }
    c.stroke()
   }
   for(const amount of [.33,.62]){
    opacity(amount);c.beginPath();
    for(const p of points){
     for(let i=0;i<(wax?7:4);i++){
      const dx=line*(random()-.5)*(wax?1.68:1.04);
      const dy=line*(random()-.5)*(wax?.54:.39);
      const r=line*(wax?.035+.113*random():.017+.067*random());
      c.rect(p.x+p.nx*dx+p.ny*dy,p.y+p.ny*dx-p.nx*dy,r,r*(wax?1.35:.9))
     }
    }
    c.fill()
   }
  }else if(brush===3){
   // One non-zero fill for a chisel sweep. Its own intersections remain translucent.
   const sweep=(lo,hi,a)=>{
    opacity(a); c.beginPath();
    const left=-.44*line*lo,top=1.14*line*lo,right=-.44*line*hi,bottom=1.14*line*hi;
    const edge=.18*line;
    for(let i=0;i<path.length;i++){
     const [x,y]=path[i];
     // Sweep both axes of the nib. All polygons are clockwise, including
     // reverse strokes, to avoid holes when a loop crosses itself.
     c.moveTo(x+left-edge,y+top);c.lineTo(x+left+edge,y+top);
     c.lineTo(x+right+edge,y+bottom);c.lineTo(x+right-edge,y+bottom);c.closePath();
     if(i===path.length-1)break;
     const [u,v]=path[i+1];
     const s=(u-x)*(bottom-top)-(v-y)*(right-left)>=0?edge:-edge;
     if(s>0){
      c.moveTo(x+left+s,y+top);c.lineTo(u+left+s,v+top);
      c.lineTo(u+right+s,v+bottom);c.lineTo(x+right+s,y+bottom);
     }else{
      c.moveTo(x+right+s,y+bottom);c.lineTo(u+right+s,v+bottom);
      c.lineTo(u+left+s,v+top);c.lineTo(x+left+s,y+top);
     }
     c.closePath();
     const a=v>y?right:left,b=v>y?bottom:top,t=v>y?edge:-edge;
     c.moveTo(x+a-t,y+b);c.lineTo(x+a+t,y+b);c.lineTo(u+a+t,v+b);
     c.lineTo(u+a-t,v+b);c.closePath()
    }
    c.fill()
   };
   sweep(-1,1,.37);sweep(.86,1,.12);sweep(-.95,-.9,.1);
   basic(.36,.065)
  }else if(brush===4){
   const points=resample(path,line,.24);
   if(points.length<=2){basic(1.1);return}
   const tail=points[points.length-1].s;
   const load=p=>{
    const entry=.46+.54*Math.min(1,p.s/1.6);
    const exit=.035+.965*Math.min(1,(tail-p.s)/Math.min(5,tail*.42));
    const pressure=.61+.19*Math.sin(2*Math.PI*p.t+.43)+.18*Math.abs(p.ny)+.28*Math.min(1,4*p.turn);
    return line*entry*exit*pressure;
   };
   // Each rectangular bristle span gets a rounded shoulder at turns.
   const stream=(offset,width,a)=>{
    opacity(a);c.beginPath();
    let prev;
    for(const p of points){
     const pressure=load(p),r=pressure*width;
     const x=p.x+offset*pressure*p.nx,y=p.y+offset*pressure*p.ny;
     if(prev){
      const dx=x-prev.x,dy=y-prev.y,q=Math.hypot(dx,dy);
      if(q){
       const nx=-dy/q,ny=dx/q;
       c.moveTo(prev.x-prev.r*nx,prev.y-prev.r*ny);c.lineTo(x-r*nx,y-r*ny);
       c.lineTo(x+r*nx,y+r*ny);c.lineTo(prev.x+prev.r*nx,prev.y+prev.r*ny);c.closePath()
      }
     }
     c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2);
     prev={x,y,r}
    }
    c.fill()
   };
   stream(0,.88,.95);stream(-.93,.055,.65);stream(.94,.023,.5)
  }else if(brush===5){
   const points=resample(path,line,.52);
   basic(.10,.37);
   for(let i=0;i<points.length;i++){
    const p=points[i],large=i%6===0;
    const offset=large?0:(random()-.5)*2.28*line;
    const x=p.x+offset*p.nx,y=p.y+offset*p.ny;
    const r=line*(large?1.03+random()*.22:.09+random()*.21);
    opacity(large?1:.52+.43*random());
    c.beginPath();
    if(large||i%3===0){
     c.moveTo(x,y-r);
     for(const [u,v] of [[.81,0],[0,1],[-.81,0],[0,-1]]){
      c.quadraticCurveTo(x+.135*r*(u+v),y+.135*r*(v-u),x+r*u,y+r*v);
     }
    }else c.arc(x,y,r*.51,0,2*Math.PI);
    c.fill()
   }
  }else basic(1)
 }finally{c.restore()}
}
window.Brushes={colors,colorNames,pens,draw};
})();
