(()=>{
 // Hosted client only. The model, WASM and its loader are served at the same origin.
 let ready, queue=Promise.resolve();
 async function engine(){
  if(!ready)ready=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');tag.src='/people/selfie_segmentation.js';
   tag.onload=async()=>{try{const model=new SelfieSegmentation({locateFile:f=>'/people/'+f});model.setOptions({modelSelection:0,selfieMode:false});await model.initialize();resolve(model)}catch(e){reject(e)}};
   tag.onerror=reject;document.head.append(tag)
  }).catch(e=>{ready=null;throw e});
  return ready
 }
 async function extract(cv){
  try{
   const engineRef=await engine();
   const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;
   const ctx=c.getContext('2d',{willReadFrequently:true});
   let result=false;engineRef.onResults(out=>{
    ctx.drawImage(out.segmentationMask,0,0,c.width,c.height);
    const mask=ctx.getImageData(0,0,c.width,c.height);let covered=0;
    for(let i=3;i<mask.data.length;i+=4){const v=mask.data[i];mask.data[i]=(v-95)*5;if(v>120)covered++}
    if(covered<c.width*c.height*.015||covered>c.width*c.height*.98)return;
    ctx.putImageData(mask,0,0);ctx.globalCompositeOperation='source-in';ctx.drawImage(cv,0,0);result=true
   });
   await engineRef.send({image:cv});if(!result)throw Error();
   const im=new Image();im.src=c.toDataURL('image/png');await im.decode();return im
  }catch{ready=null;throw Error('人像识别未完成。请换一张正面人像或使用自由圈选。')}
 }
window.segmentPerson=cv=>{
  const snapshot=document.createElement('canvas');snapshot.width=cv.width;snapshot.height=cv.height;
  snapshot.getContext('2d').drawImage(cv,0,0);
  const next=queue.then(()=>extract(snapshot));queue=next.catch(()=>{});return next
 };
})();
