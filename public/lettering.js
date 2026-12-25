// Resolve text with fonts on the viewer's device. The gift contains rendered
// pages, so recipients do not need the same fonts as the author.
(() => {
 'use strict';
 const fallback=()=>window.Journal?.font||'"Kaiti SC",KaiTi,serif';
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
 const byId=new Map(list.map(v=>[v.id,v]));
 function family(id){return byId.get(id)?.stack||fallback()}
 function tag(type,cls,text){
  const el=document.createElement(type);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  return el
 }
 function button(cls,text,fn){
  const b=tag('button',cls,text);b.type='button';b.onclick=fn;return b
 }
 function mount(container,id,onPick,getText=()=>''){
  const control=tag('div','lt-picker'),tabs=tag('div','lt-tabs'),grid=tag('div','lt-grid');
  const foot=tag('div','lt-foot'),note=tag('div','lt-current'),details=tag('details','lt-notes');
  details.append(tag('summary','','系统字体说明'),tag('p','lt-credits','仅使用设备已有字体。未安装所选字体时，浏览器会自动选择替代字体。礼物按导出时的画面显示。'));
  note.setAttribute('role','status');foot.append(note,details);
  grid.setAttribute('role','group');grid.setAttribute('aria-label','可选字体');
  const reset=button('lt-reset','默认',()=>select(''));
  reset.setAttribute('aria-label','恢复默认字体');
  const zh=button('','中文',()=>show('zh')),en=button('','英文',()=>show('en')),script=button('lt-script','花体',()=>show('script'));
  tabs.append(tag('b','','字体'),zh,en,script,reset);
  control.append(tabs,grid,foot);container.replaceChildren(control);
  let selected=byId.get(id);
  function sync(){
   note.textContent=selected?.name||'默认字体';
   reset.setAttribute('aria-pressed',String(!selected));
   for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.font===selected?.id))
  }
  function select(key){
   selected=byId.get(key);sync();onPick(key);
   if(selected?.lang==='en'&&getText()&&!/[a-z0-9]/i.test(getText()))note.textContent='英文款用于字母与数字'
  }
  function show(lang){
   for(const [key,tab] of Object.entries({zh,en,script}))tab.setAttribute('aria-pressed',String(key===lang));
   grid.replaceChildren();
   for(const item of list.filter(i=>lang==='script'?i.script:i.lang===lang)){
    const b=button('lt-choice','',()=>select(item.id));
    const preview=tag('span','lt-sample',item.lang==='zh'?'春日来信':'Dear May');
    preview.style.fontFamily=item.stack;preview.setAttribute('aria-hidden','true');
    b.dataset.font=item.id;b.title=item.name;b.setAttribute('aria-label',item.name);
    b.append(preview,tag('span','lt-name',item.name));grid.append(b)
   }
   sync();grid.scrollTop=0;
   requestAnimationFrame(()=>{
    const active=grid.querySelector('[aria-pressed=true]');
    if(active)grid.scrollTop=active.offsetTop-grid.clientHeight/3
   })
  }
  show(selected?.lang||'zh')
 }
 window.Lettering=Object.freeze({family,mount,ensure:()=>Promise.resolve()})
})();
