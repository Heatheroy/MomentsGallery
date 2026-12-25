// A self-hosting author can supply a local catalogue of licensed recordings.
// No bundled songs or remote audio sources.
(() => {
 'use strict';
 const maxBytes=16*1024*1024;
 const valid=data=>typeof data==='string'&&data.length<=Math.ceil(maxBytes/3)*4+23&&/^data:audio\/mpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data);
 async function read(file){
  if(!file.size||file.size>maxBytes)throw Error('请选择 16 MB 以内的非空 MP3 文件。');
  const [a,b,c]=new Uint8Array(await file.slice(0,3).arrayBuffer());
  if(!/\.mp3$/i.test(file.name)||!((a===73&&b===68&&c===51)||(a===255&&(b&0xe6)===0xe2)))throw Error('请选择有效的 MP3 文件。');
  const audio=new Audio(),url=URL.createObjectURL(file);
  let timer;
  try{
   const duration=await new Promise((resolve,reject)=>{
    const fail=()=>reject(Error('这段音频无法解码，请换一份 MP3。'));
    timer=setTimeout(fail,15000);
    audio.onerror=fail;
    audio.onloadedmetadata=()=>{
     const d=audio.duration;
     if(Number.isFinite(d)&&d>0)resolve(d);else fail()
    };
    audio.preload='metadata';audio.src=url
   });
   const data=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(Error('音频读取失败，请重试。'));
    reader.onload=()=>resolve(reader.result);
    reader.readAsDataURL(file.slice(0,file.size,'audio/mpeg'))
   });
   return {name:file.name.slice(0,-4).slice(0,80)||'我的录音',data,duration}
  }finally{
   clearTimeout(timer);audio.onerror=audio.onloadedmetadata=null;
   audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url)
  }
 }
 const catalog=Object.create(null);
 for(const [key,item] of Object.entries(window.MomentsTracks||{})){
  if(!/^[a-z][a-z0-9-]*$/.test(key)||['none','mp3'].includes(key)||!valid(item?.data)||
     typeof item.title!=='string'||!item.title.trim()||!(item.duration>0&&Number.isFinite(item.duration)))throw Error('Invalid local track '+key);
  catalog[key]=Object.freeze({style:'配乐',instrumentName:'录音',...item})
 }
 window.Music=Object.freeze({catalog:Object.freeze(catalog),valid,read})
})();
