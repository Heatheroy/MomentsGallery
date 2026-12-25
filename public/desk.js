(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const desk=document.querySelector('#editor .desk');
 const palette=$('deskPalette'),trigger=$('deskTone'),swatches=$('deskSwatches');
 const key='moments-gallery-desk-tone';
 // IDs are kept separate from the swatch order so saved preferences can
 // survive a rearrangement of the palette.
 const tones=[
  ['flax','亚麻','#e8decc'],['oat','奶杏','#f3e6cd'],['honey','蜂蜜','#e8cb94'],['clay','陶土','#d6a38b'],
  ['tea','豆绿','#bfcfba'],['rain','雨青','#bad2cf'],['mist','雾蓝','#b6cadc'],['iris','鸢尾','#cdc4d9'],
  ['rose','藕粉','#e3c2bf'],['walnut','胡桃','#795845',true],['pine','松石','#2e5954',true],['night','夜航','#2e405a',true]
 ];
 function applyTone(value){
  const [id,label,tone,dark]=tones.find(t=>t[0]===value)||tones[0];
  desk.style.setProperty('--desk-tone',tone);
  desk.classList.toggle('darkDesk',!!dark);
  trigger.title='桌面底色 · '+label;
  trigger.setAttribute('aria-label',trigger.title);
  for(const b of swatches.children)b.setAttribute('aria-pressed',String(b.value===id));
 }
 function closePalette(focus=false){
  palette.hidden=true;
  trigger.setAttribute('aria-expanded','false');
  if(focus)trigger.focus({preventScroll:true});
 }
 for(const [id,label,tone]of tones){
  const b=document.createElement('button'),patch=document.createElement('span');
  b.type='button';b.value=id;
  patch.className='fabricSample';patch.style.setProperty('--desk-tone',tone);
  b.append(patch,label);
  b.onclick=()=>{
   applyTone(id);
   try{localStorage.setItem(key,id)}catch{}
   closePalette(true);
  };
  swatches.append(b);
 }
 let saved;
 try{saved=localStorage.getItem(key)}catch{}
 applyTone(saved);
 trigger.onclick=()=>{
  if(!palette.hidden)return closePalette();
  palette.hidden=false;trigger.setAttribute('aria-expanded','true');
  swatches.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 };
 $('deskToneClose').onclick=()=>closePalette(true);
 function dismiss(e){
  if(!palette.hidden&&!trigger.parentElement.contains(e.target))closePalette();
 }
 document.addEventListener('pointerdown',dismiss,true);
 document.addEventListener('focusin',dismiss);
 trigger.parentElement.addEventListener('keydown',e=>{
  if(palette.hidden)return;
  if(e.key==='Escape'){e.stopPropagation();e.preventDefault();closePalette(true);return}
  const step={ArrowUp:-4,ArrowDown:4,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(!step||!swatches.contains(e.target))return;
  e.preventDefault();e.stopPropagation();
  const i=Array.from(swatches.children).indexOf(e.target);
  swatches.children[(i+step+tones.length)%tones.length].focus({preventScroll:true});
 });
 // Use the editor's own actions for file validation, history, and previews.
 const song=$('song'),listen=$('listen'),list=$('trackList');
 $('musicChoice').onclick=()=>song.click();
 $('importTune').onclick=()=>{
  song.click();
  $('uploadSong')?.click();
 };
 const tracks=Object.entries(window.Music.catalog);
 const detail=t=>[t.style,t.instrumentName,Math.round(t.duration)+' 秒'].join(' · ');
 const current=()=>window.DeskMusic?.current()??tracks.find(([,t])=>t.title===$('tune').textContent)?.[0]??(listen.disabled?'none':'mp3');
 for(const [i,[id,track]]of [...tracks,['none',null]].entries()){
  const b=document.createElement('button'),n=document.createElement('span'),title=document.createElement('b'),info=document.createElement('small');
  n.textContent=track?String(i+1).padStart(2,'0'):'—';
  title.textContent=track?.title||'不配乐';info.textContent=track?detail(track):'安静翻阅';
  b.dataset.tune=id;b.append(n,title,info);
  b.onclick=()=>{
   if(id===current())return;
   window.DeskMusic.choose(id);
  };
  const row=document.createElement('div');row.className='trackRow';row.append(b);
  if(track){
   const listen=document.createElement('button');listen.textContent='▶';listen.className='audition';listen.title=track.title;
   listen.dataset.audition=id;listen.setAttribute('aria-label','试听 '+track.title);listen.onclick=()=>window.DeskMusic.preview(id);row.append(listen)
  }
  list.append(row);
 }
 function syncTrack(){
  const id=current(),t=window.Music.catalog[id];
  $('tuneInfo').textContent=t?detail(t):id==='none'?'安静翻阅':'我的 MP3';
  $('importTune').lastChild.textContent=window.DeskMusic.hasFile()?'更换 MP3':'上传 MP3';
  for(const b of list.querySelectorAll('[data-tune]'))b.setAttribute('aria-pressed',String(b.dataset.tune===id));
 }
 new MutationObserver(syncTrack).observe($('tune'),{childList:true});
 new MutationObserver(()=>{listen.title=listen.getAttribute('aria-label')})
  .observe(listen,{attributes:true,attributeFilter:['aria-label']});
 const strip=$('thumbs');
 function reveal(element){
  if(!element||element.parentElement!==strip)return;
  strip.scrollLeft=element.offsetLeft-(strip.clientWidth-element.offsetWidth)/2;
 }
 new ResizeObserver(()=>reveal(strip.querySelector('.on'))).observe(strip);
 window.Desk={reveal,syncTrack};
 syncTrack();
})();
