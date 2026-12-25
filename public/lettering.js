// First-party WOFF2. The catalogue carries four-character previews only.
// No user text or font requests are sent to third-party services.
(() => {
'use strict';
const byId = new Map(), ready = new Map();
// The calligraphy shortcut is a subset of the English catalogue.
const calligraphy = new Set([
 'e02','e03','e04','e05','e17','e31','e32','e33','e34','e35','e36',
 'e37','e38','e39','e41','e42','e43','e44','e45','e46','e47','e48','e49','e50'
]);
const label = (id, preview=false) => 'Timecase '+id.toUpperCase()+(preview?'P':'');
const fallback = () => window.Journal?.font || '"Kaiti SC","KaiTi","Songti SC",serif';
function family(id) {
 if(byId.get(id)?.stack)return byId.get(id).stack;
 return byId.has(id) ? '"'+label(id)+'",'+fallback() : fallback();
}
function bytes(data) {
 const s=atob(data.slice(data.indexOf(',')+1)), b=new Uint8Array(s.length);
 for(let i=0;i<b.length;i++) b[i]=s.charCodeAt(i);
 return b.buffer;
}
function load(id,preview=false) {
 if(!id||byId.get(id)?.stack) return Promise.resolve();
 if(!byId.has(id)) return Promise.reject(new Error('找不到这款字体'));
 const key = label(id,preview);
 if(ready.has(key)) return ready.get(key);
 const job=(async()=>{
  const file=id+'.woff2';
  const data=preview ? specimens[byId.get(id).index] : window.LETTERING_FILES?.[file];
  const src=data ? bytes(data) : 'url("fonts/'+file+'") format("woff2")';
  const face=new FontFace(key,src,{style:'normal',weight:'400',display:'swap'});
  let timer;
  try{
   await Promise.race([face.load(),new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(new Error('字体加载超时')),16000);
   })]);
  } finally {clearTimeout(timer)}
  document.fonts.add(face);
  return face;
 })().catch(err=>{ready.delete(key);throw err});
 ready.set(key,job);return job;
}
// Each family is one file, so the same promise serves every text revision.
function ensure(id,text='') { return load(id); }
function tag(kind,cls,text) {
 const el=document.createElement(kind);
 if(cls)el.className=cls;
 if(text!=null)el.textContent=text;
 return el;
}
function button(cls,text,onClick) {
 const b=tag('button',cls,text);b.type='button';b.onclick=onClick;return b;
}
function attribution() {
 const node=tag('details','lt-notes');
 node.append(tag('summary','','字体来源与授权'));
 node.addEventListener('toggle',()=>{
  if(node.childElementCount>1||!node.open)return;
  const body=tag('div','lt-credits');
  body.append(tag('p','','演示版使用设备自带字体。缺字会按系统字体回退。额外网络字体需自行取得授权。'));
  for(const item of list){
   if(item.stack)continue;
   const a=tag('a','',item.name+' · '+label(item.id));
   a.href=item.origin;a.target='_blank';a.rel='noopener noreferrer';
   body.append(a,tag('p','',item.credit));
  }
  if(additional?.list?.length)body.append(tag('p','',license));node.append(body);
 },{passive:true});
 return node;
}
function mount(container,initialId,onPick,getText=()=> '') {
 const current=byId.get(initialId);
 let lang=current?.lang||'zh', selected=current?.id||'', turn=0;
 const control=tag('div','lt-picker');
 const tabs=tag('div','lt-tabs'),grid=tag('div','lt-grid');
 const note=tag('div','lt-current'),foot=tag('div','lt-foot');
 note.setAttribute('role','status');
 const plain=button('lt-reset','默认',()=>select(''));
 plain.setAttribute('aria-label','恢复默认字体');
 const zh=button('','中文 '+list.filter(i=>i.lang==='zh').length,()=>switchLang('zh'));
 const en=button('','英文 '+list.filter(i=>i.lang==='en').length,()=>switchLang('en'));
 const script=button('lt-script','花体',()=>switchLang('script'));
 script.setAttribute('aria-label','筛选英文花体');
 tabs.append(tag('b','','字体'),zh,en,script,plain);
 grid.setAttribute('role','group');grid.setAttribute('aria-label','可选字体');
 const footer=attribution();
 foot.append(note,footer);
 control.append(tabs,grid,foot);container.replaceChildren(control);
 function identify() {
  const active=byId.get(selected);
  note.textContent=active ? active.name+' · '+active.style : '默认手写体 · 滚动查看更多';
  note.title=note.textContent;
  plain.setAttribute('aria-pressed',String(!selected));
  for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.font===selected));
 }
 async function select(id) {
  const stamp=++turn;
  const face=byId.get(id);
  const apply=control.closest('#sheetBody')?.querySelector('.actions .main');
  note.textContent=face ? '正在载入 '+face.name+'…' : '正在恢复默认字体…';
  control.setAttribute('aria-busy','true');
  if(apply)apply.disabled=true;
  try {
   await ensure(id,getText());
  } catch (err) {
   if(stamp===turn) {
    note.textContent='加载失败，请点选重试';
   }
   return;
  } finally {
   if(stamp===turn){
    control.removeAttribute('aria-busy');
    if(apply)apply.disabled=false;
   }
  }
  if(stamp!==turn)return;
  selected=id;identify();
  onPick(id);
  if(face?.lang==='en'&&getText()&&!/[a-z0-9]/i.test(getText()))note.textContent='英文款用于字母与数字';
 }
 function switchLang(next) {
  const floral=next==='script';
  lang=floral?'en':next;
  zh.setAttribute('aria-pressed',String(next==='zh'));
  en.setAttribute('aria-pressed',String(next==='en'));
  script.setAttribute('aria-pressed',String(floral));
  grid.replaceChildren();
  const choices=list.filter(item=>item.lang===lang&&(!floral||calligraphy.has(item.id)));
  if(floral) choices.sort((a,b)=>Number(b.id>='e31')-Number(a.id>='e31'));
  for(const item of choices){
   const b=button('lt-choice',null,()=>select(item.id));
   const mark=tag('span','lt-sample',lang==='zh'?'拾光手帐':'Dear May');
   mark.style.fontFamily=item.stack||'"'+label(item.id,true)+'",'+fallback();
   mark.setAttribute('aria-hidden','true');
   const name=tag('span','lt-name',item.name);
   if(calligraphy.has(item.id))b.classList.add('lt-calligraphy');
   b.dataset.font=item.id;b.title=item.name+' · '+item.style;
   b.setAttribute('aria-label',b.title);
   b.append(mark,name);grid.append(b);
   load(item.id,true).catch(()=>{mark.textContent=item.style});
  }
  identify();grid.scrollTop=0;
  requestAnimationFrame(()=>{
   const active=grid.querySelector('[aria-pressed="true"]');
   if(active&&grid.clientHeight)grid.scrollTop=active.offsetTop-grid.clientHeight/3;
  });
 }
 switchLang(lang);
 return control;
}
const list=[
  ['zh-kai','楷体','"Kaiti SC",KaiTi,STKaiti,"DFKai-SB",cursive'],
  ['zh-song','宋体','"Songti SC",SimSun,STSong,"Noto Serif CJK SC",serif'],
  ['zh-sans','黑体','"Heiti SC",SimHei,"Noto Sans CJK SC",sans-serif'],
  ['zh-ui','系统正文','"PingFang SC","Microsoft YaHei","Noto Sans SC",system-ui'],
  ['zh-round','圆体','"Yuanti SC",YouYuan,"Hiragino Maru Gothic ProN",ui-rounded,sans-serif'],
  ['zh-fang','仿宋','STFangsong,FangSong,"FangSong_GB2312",fangsong,serif'],
  ['en-georgia','Georgia','Georgia,"Times New Roman",serif'],
  ['en-times','Times','"Times New Roman",Times,serif'],
  ['en-palatino','Palatino','Palatino,"Palatino Linotype","Book Antiqua",serif'],
  ['en-baskerville','Baskerville','Baskerville,"Baskerville Old Face",Garamond,serif'],
  ['en-arial','Arial','Arial,Helvetica,sans-serif'],
  ['en-verdana','Verdana','Verdana,Geneva,sans-serif'],
  ['en-modern','Avenir','Avenir,"Century Gothic",system-ui'],
  ['en-mono','Courier','"Courier New",Courier,monospace'],
  ['en-script','Snell Roundhand','"Snell Roundhand","Edwardian Script ITC",cursive',true],
  ['en-brush','Brush Script','"Brush Script MT","Segoe Script",cursive',true],
  ['en-hand','Bradley Hand','"Bradley Hand","Bradley Hand ITC","Segoe Print",cursive',true],
  ['en-marker','Marker Felt','"Marker Felt","Comic Sans MS",fantasy',true]
 ].map(([id,name,stack,script=false])=>({id,name,stack,script,lang:id.slice(0,2)}));
for(const item of list)item.style=item.name;
const license="This Font Software is licensed under the SIL Open Font License, Version 1.1.\nThis license is copied below, and is also available with a FAQ at:\nhttps://openfontlicense.org\n\n\n-----------------------------------------------------------\nSIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n-----------------------------------------------------------\n\nPREAMBLE\nThe goals of the Open Font License (OFL) are to stimulate worldwide\ndevelopment of collaborative font projects, to support the font creation\nefforts of academic and linguistic communities, and to provide a free and\nopen framework in which fonts may be shared and improved in partnership\nwith others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and\nredistributed freely as long as they are not sold by themselves. The\nfonts, including any derivative works, can be bundled, embedded,\nredistributed and/or sold with any software provided that any reserved\nnames are not used by derivative works. The fonts and derivatives,\nhowever, cannot be released under any other type of license. The\nrequirement for fonts to remain under this license does not apply\nto any document created using the fonts or their derivatives.\n\nDEFINITIONS\n\"Font Software\" refers to the set of files released by the Copyright\nHolder(s) under this license and clearly marked as such. This may\ninclude source files, build scripts and documentation.\n\n\"Reserved Font Name\" refers to any names specified as such after the\ncopyright statement(s).\n\n\"Original Version\" refers to the collection of Font Software components as\ndistributed by the Copyright Holder(s).\n\n\"Modified Version\" refers to any derivative made by adding to, deleting,\nor substituting -- in part or in whole -- any of the components of the\nOriginal Version, by changing formats or by porting the Font Software to a\nnew environment.\n\n\"Author\" refers to any designer, engineer, programmer, technical\nwriter or other person who contributed to the Font Software.\n\nPERMISSION & CONDITIONS\nPermission is hereby granted, free of charge, to any person obtaining\na copy of the Font Software, to use, study, copy, merge, embed, modify,\nredistribute, and sell modified and unmodified copies of the Font\nSoftware, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components,\nin Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled,\nredistributed and/or sold with any software, provided that each copy\ncontains the above copyright notice and this license. These can be\nincluded either as stand-alone text files, human-readable headers or\nin the appropriate machine-readable metadata fields within text or\nbinary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font\nName(s) unless explicit written permission is granted by the corresponding\nCopyright Holder. This restriction only applies to the primary font name as\npresented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font\nSoftware shall not be used to promote, endorse or advertise any\nModified Version, except to acknowledge the contribution(s) of the\nCopyright Holder(s) and the Author(s) or with their explicit written\npermission.\n\n5) The Font Software, modified or unmodified, in part or in whole,\nmust be distributed entirely under this license, and must not be\ndistributed under any other license. The requirement for fonts to\nremain under this license does not apply to any document created\nusing the Font Software.\n\nTERMINATION\nThis license becomes null and void if any of the above conditions are\nnot met.\n\nDISCLAIMER\nTHE FONT SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND,\nEXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF\nMERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT\nOF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE\nCOPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,\nINCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL\nDAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING\nFROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM\nOTHER DEALINGS IN THE FONT SOFTWARE.\n";
const specimens=list.map(()=>null);

const additional=window.EditionData?.fonts;
if(additional?.list?.length&&additional.list.length===additional.specimens?.length){
 additional.list.forEach((item,i)=>{
  if(!/^[ze]\d{2,3}$/.test(item.id)||list.some(old=>old.id===item.id))return;
  list.push(item);specimens.push(additional.specimens[i]);
  if(additional.calligraphy?.includes(item.id))calligraphy.add(item.id)
 })
}
for(const item of list)if(item.script)calligraphy.add(item.id);
const count=document.getElementById('faceCount');
if(count)count.textContent=['zh','en'].map(lang=>(lang==='zh'?'中文 ':'英文 ')+list.filter(i=>i.lang===lang).length+' 款').join(' · ');
list.forEach((item,index)=>byId.set(item.id,{...item,index}));
window.Lettering={list,family,ensure,mount};
})();
