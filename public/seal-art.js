/* Hand-shaped wax with double bevel, beaded edge and gold impression. */
(()=>{
'use strict';
const motifs=[
 ['玫红爱心',350,'M0 58C-124 -24 -35 -86 0 -39C35 -86 124 -24 0 58Z'],
 ['圣诞松枝',162,'M0 -68L-35 -19H-20L-50 15H-29L-62 49H-10V66H10V49H62L29 15H50L20 -19H35Z'],
 ['蔚蓝帆影',210,'M-8 -62L-61 16H-8Z M3 -53V16H52Z M-69 26H70L44 52H-41Z'],
 ['圣诞星光',6,'M0 -74L16 -16L65 0L16 16L0 74L-16 16L-65 0L-16 -16Z'],
 ['蜜糖飞燕',27,'M-65 -49Q-26 -35 1 -4Q29 -48 69 -54Q55 -13 16 6L35 17L10 19L-9 61L-6 31L-44 47L-15 13Q-54 -6 -65 -49Z'],
 ['紫藤弯月',283,'M32 -59A66 66 0 1 0 61 28A53 53 0 0 1 32 -59Z']
];
window.SEAL_ART=motifs.map(([name,hue,mark],i)=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=320;
 const c=canvas.getContext('2d'),tau=Math.PI*2;
 const tint=l=>'hsl('+hue+',57%,'+l+'%)';
 function bevel(...tones){
  const g=c.createLinearGradient(-85,-111,82,122);
  tones.forEach((t,j)=>g.addColorStop(j/(tones.length-1),typeof t==='string'?t:tint(t)));
  return g
 }
 function ring(r,f,b=0){
  c.beginPath();c.arc(0,0,r,0,tau);
  if(b){c.strokeStyle=f;c.lineWidth=b;c.stroke()}else{c.fillStyle=f;c.fill()}
 }
 c.translate(160,160);
 const rim=new Path2D();
 for(let j=0;j<360;j++){
  const a=j*tau/360,r=137+7*Math.sin(a*5+i)+5*Math.cos(a*7)+3*Math.sin(a*11+2*i);
  rim.lineTo(Math.cos(a)*r,Math.sin(a)*r)
 }
 rim.closePath();
 c.strokeStyle=bevel(68,33,14);c.lineWidth=7;c.stroke(rim);
 c.fillStyle=bevel(31,69,36,20,51,23);c.fill(rim);
 ring(117,bevel(15,46,31,68));ring(105,bevel(53,37,27,41));
 const foil=bevel('#ffeb96','#ffe4ab','#ab7224','#ffe79b','#f2bd64');
 ring(100,foil,2.8);ring(80,foil,2);
 for(let j=0;j<45;j++){
  c.rotate(tau/45);c.save();c.translate(0,90);ring(j%5?2:4,'#ffda8a');c.restore()
 }
 const p=new Path2D(mark);
 c.lineWidth=6;c.strokeStyle=tint(20);c.stroke(p);
 c.fillStyle=foil;c.fill(p);
 return {name,id:'seal-'+(i+1),src:canvas.toDataURL('image/png')}
})
})();
