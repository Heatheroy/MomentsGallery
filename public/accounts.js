// Hosted version only. Auth0 holds passwords. Access tokens stay in the
// official SPA SDK's memory and are attached only to same-site API calls.
(()=>{
 const E=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e};
 const callback=location.origin+'/studio';
 let session,redirectNotice='';
 const cloudLabel=label=>{
  const btn=document.getElementById('cloud');if(!btn)return;
  btn.querySelector('span').textContent=label;btn.title=label==='云端画匣'?'我的云备份':'邮箱注册、登录与云备份';btn.setAttribute('aria-label',btn.title)
 };
 const query=new URLSearchParams(location.search);
 let returnUrl=query.has('state')&&(query.has('code')||query.has('error'))?location.href:'';
 if(returnUrl)history.replaceState(history.state,'',location.pathname);
 const connect=async()=>{
  const r=await fetch('/api/identity',{cache:'no-store',credentials:'omit'});
  if(!r.ok)throw Error('暂时无法读取邮箱登录设置。');
  const {auth0}=await r.json();
  if(!auth0)return null;
  const {Auth0Client}=await import('/identity/auth0-spa-2.32.0.js');
  const {domain,clientId,audience,connection}=auth0;
  const client=new Auth0Client({domain,clientId,cacheLocation:'memory',authorizeTimeoutInSeconds:10,
   authorizationParams:{redirect_uri:callback,audience,scope:'openid email',ui_locales:'zh-CN zh'}});
  if(returnUrl){
   const target=returnUrl;
   returnUrl='';
   try{await client.handleRedirectCallback(target)}
   catch{redirectNotice='这次邮箱登录没有完成，请重新登录。'}
  }else await client.checkSession();
  return {client,connection};
 };
 const ready=()=>session||(session=connect().catch(()=>{session=null;throw Error('邮箱服务暂时无法连接。请稍后重试，也可以先存本机草稿。')}));
 async function headers(){
  const s=await ready();
  if(!s||!await s.client.isAuthenticated())return {};
  try{return {Authorization:'Bearer '+await s.client.getTokenSilently()}}
  catch{throw Error('邮箱登录已过期，请重新登录。')}
 }
 const url='/api/album',api=async(id,method='GET',data,rev=0)=>{
  const auth=await headers();
  if((method!=='GET'||id)&&!auth.Authorization)throw Error('请先用邮箱登录。');
  const r=await fetch(url+(id?'?id='+encodeURIComponent(id):''),{method,cache:'no-store',credentials:'omit',redirect:'error',
   headers:{...auth,'X-Journal':'1','X-Revision':String(rev),'Content-Type':'application/json'},body:data});
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('云备份暂时不可用，可以先保存本机草稿。');
  const v=await r.json();if(!r.ok)throw Object.assign(Error(v.error||'网络未连通。'),{status:r.status});if(id&&method==='GET')v.revision=Number(r.headers.get('X-Revision'))||0;return v
 };
 window.Accounts={headers,async subject(){return (await (await ready())?.client.getUser())?.sub},async login(){
  const s=await ready();if(!s)throw Error('当前环境未配置邮箱登录。');
  try{await s.client.loginWithPopup({authorizationParams:{connection:s.connection,prompt:'login'}},{timeoutInSeconds:180});window.Favorites?.sync(true);return headers()}
  catch{throw Error('邮箱登录没有完成，请重试。')}
 },async open({modal,button,fine,toast,ask,current,onLoad,onLink,dirty}){
  const box=E('section','','cloudList');modal('云端画匣',box);
  const act=fn=>async e=>{const b=e.currentTarget;b.disabled=true;try{await fn()}catch(err){toast(err.message)}finally{b.disabled=false}};
  let auth,pending=false,loading=false,waitForEmail=false;
  const sheet=document.getElementById('sheet');
  const resume=()=>{if(waitForEmail&&!loading&&box.isConnected&&sheet.open&&document.visibilityState==='visible')refresh()};
  document.addEventListener('visibilitychange',resume);
  const dispose=()=>{document.removeEventListener('visibilitychange',resume);observer.disconnect()};
  const observer=new MutationObserver(()=>{if(!box.isConnected||!sheet.open)dispose()});
  observer.observe(sheet,{attributes:true,attributeFilter:['open'],subtree:true,childList:true});
  const leave=fn=>dirty()?ask('离开当前作品？','跳转会丢失尚未保存的编辑。可先取消，保存草稿后再继续。',fn):fn();
  const logout=button('退出登录',()=>leave(()=>auth.client.logout({logoutParams:{returnTo:callback}})
    .catch(()=>toast('未能退出邮箱服务，请重新打开云端画匣后重试。'))),'bordered');
  function showGuest(notice='',fallback){
   cloudLabel('注册 / 登录');
   const welcome=E('div','','cloudWelcome');
   welcome.append(E('small','MOMENTS GALLERY'),E('strong','把作品留在云端'),fine('换一台设备，登录同一邮箱，就可以接着写。'));
   box.replaceChildren(welcome);
   if(notice)box.append(fine(notice));
   const sign=signup=>act(async()=>{
    if(pending)return;
    pending=true;
    const authorizationParams={connection:auth.connection,prompt:'login',...(signup?{screen_hint:'signup',action:'signup'}:{})};
    const buttons=box.querySelectorAll('button');
    buttons.forEach(b=>b.disabled=true);
    try{
     await auth.client.loginWithPopup({authorizationParams},{timeoutInSeconds:180});
     await refresh()
    }catch(err){
     if(err.error==='cancelled')return;
     if(err.error==='timeout')err.popup?.close();
     showGuest('登录窗口未能完成验证。可先保存草稿，再从本页打开登录。',{authorizationParams,signup})
    }finally{pending=false;buttons.forEach(b=>b.disabled=false)}
   });
   if(fallback)box.append(button(fallback.signup?'从本页打开注册':'从本页打开登录',()=>leave(()=>
    auth.client.loginWithRedirect({authorizationParams:fallback.authorizationParams}).catch(()=>toast('暂时无法前往登录页。'))),'main'));
   box.append(button('邮箱注册',sign(true),'main signLink'),button('邮箱登录',sign(false),'bordered signLink'),
    fine('首次注册后，请打开验证邮件确认邮箱。暂时不登录也可以保存本机草稿和送礼。'))
  }
  function render(info){
   window.Favorites?.sync(true);
   if(info.guest){showGuest(redirectNotice);redirectNotice='';return}
   box.replaceChildren();
   cloudLabel('云端画匣');
   const a=E('div','','cloudTitle');a.append(E('strong',info.name),logout);box.append(a);
   const album=current(),existing=info.items.find(x=>x.id===album.cloudId);
   const upload=async(newCopy=false)=>{
    if(current()!==album)throw Error('作品已更换，请重新打开云端画匣。');
    const before=JSON.stringify(album),id=newCopy||!existing?crypto.randomUUID():existing.id;
    const v={...album};delete v.cloudId;delete v.revision;
    v.pages=v.pages.map(p=>({...p,items:p.items.map(i=>i.src&&!i.src.startsWith('data:')?{...i,src:Journal.cropResult({...i,mirror:false}),zoom:1,fx:.5,fy:.5}:i)}));
    const data=new Blob([JSON.stringify(v)],{type:'application/json'});
    if(data.size>100*1024*1024)throw Error('这份作品超过 100 MB，请保存在本机或减少照片后再试。');
    const r=await api(id,'PUT',data,existing&&!newCopy?album.revision:0);const unchanged=current()===album&&JSON.stringify(album)===before;
    onLink(id,r.updated,album,unchanged);
    await refresh();toast(unchanged?'云备份已保存，可以在其他设备登录后打开。':'已备份上次提交的版本，之后的修改还需再次保存。')
   };
   box.append(fine('只在点备份后上传这份作品。云端包含照片、音乐、位置和书信，仅此账号可见。每个账号可存 2 份，每份最多 100 MB。'));
   const full=info.items.length>=2;
   if(full)box.append(fine('云备份名额已满。已有备份可以打开和更新。如需新增，请先将备份减少到 2 份以下。'));
   if(existing||!full)box.append(
     button(existing?'更新这份作品的云备份':'备份当前作品',act(()=>upload()),'main','save'));
   if(existing&&!full)box.append(button('另存一份',act(()=>upload(true)),'bordered','plus'));
   const head=E('div','','cloudTitle');head.append(E('h3','云端作品 · '+info.items.length+(info.items.length>2?' 份（含历史备份）':' / 2')),button('刷新',act(refresh),'bordered'));box.append(head);
   if(!info.items.length)box.append(fine('这里还没有作品。点上方的「备份当前作品」就能存下第一份。'));
   for(const x of info.items){
    const row=E('div','','row');
    row.append(button(x.title+' · '+new Date(x.updated).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+(x.size/1048576).toFixed(1)+' MB',act(async()=>{
     const data=await api(x.id);if([...data.pages,...Object.values(data.extras||{})].some(p=>p.items.some(i=>i.src&&!/^data:image\/(jpeg|webp|png);base64,/.test(i.src))))throw Error('档案图片无法读取。');
     onLoad({...data,cloudId:x.id,revision:data.revision||x.updated});
    }),'grow bordered'),button('',()=>ask('移除云备份？','仅从云端删除「'+x.title+'」，本机草稿会保留。',async()=>{
      try{await api(x.id,'DELETE',undefined,x.updated);if(current().cloudId===x.id){delete current().cloudId;delete current().revision}toast('云端副本已移除。')}catch(e){toast(e.message)}
    }),'danger','trash','删除云备份'));box.append(row)
   }
  }
  const refresh=async()=>{
   if(loading)return;
   loading=true;waitForEmail=false;
   box.replaceChildren(fine('正在打开云端画匣…'));
   try{
    auth=await ready();
    if(!auth){
     box.replaceChildren(E('strong','当前环境未配置登录与云备份'),
      fine('目前可免费创作、保存本机草稿和送礼。草稿只保存在当前浏览器中，清理网站数据前请先导出作品。'),
      button('保存本机草稿',()=>{document.getElementById('shut').click();document.getElementById('save').click()},'main','save'));
     return
    }
    render(await api())
   }catch(e){
    if(e.status===403&&e.message.includes('验证邮件')){
     cloudLabel('确认邮箱');waitForEmail=true;
     const intro=E('div','','cloudWelcome');
     intro.append(E('small','MOMENTS GALLERY'),E('strong','请打开验证邮件'),fine('确认邮箱后回到这里。没看到邮件时，也可以看看垃圾邮件文件夹。'));
     box.replaceChildren(intro,button('已验证，刷新',act(refresh),'main'))
    }else box.replaceChildren(fine(e.message),button('刷新',act(refresh),'main'));
    if(auth)box.append(button('重新登录',()=>showGuest(),'bordered'),logout)
   }finally{loading=false}
  };
  await refresh()
 }};
 if(returnUrl){
  // Trigger the modal only after the workbench has installed its listeners.
  window.addEventListener('DOMContentLoaded',()=>document.getElementById('cloud').click(),{once:true});
 }
})();
