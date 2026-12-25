// Guest photos stay on this device. Account photos are fetched privately and
// never attached to a document unless the owner actually pastes one.
(()=>{
 const key='shiguang-stars',local=()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}};
 let owner='',stars=new Set(local()),photos=new Map(),version=0,started=false,notify,last=0,queue=Promise.resolve();
 const pending=new Set(),isPhoto=id=>id.startsWith('photo-');
 const serial=fn=>{const task=queue.then(fn);queue=task.catch(()=>{});return task};
 function guest(method,photo){
  return new Promise((resolve,reject)=>{
   const open=indexedDB.open('shiguang-favorite-photos',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('cuts',{keyPath:'id'});
   open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{
    const db=open.result,t=db.transaction('cuts',method==='getAll'?'readonly':'readwrite'),s=t.objectStore('cuts');
    const r=method==='getAll'?s.getAll():s[method](photo);
    t.oncomplete=()=>{db.close();resolve(r.result)};t.onabort=()=>{db.close();reject(t.error)}
   }
  })
 }
 const changed=()=>{Cabinet.sync?.();window.dispatchEvent(new Event('favoriteschange'))};
 function forgetAccount(){
  if(!owner)return;
  version++;stars.clear();photos.clear();owner='';last=0;changed()
 }
 async function account(){
  try{
  if(!window.Accounts)return {user:'',headers:{}};
  const headers=await Accounts.headers();
  const user=headers.Authorization?await Accounts.subject():'';
  if(headers.Authorization&&!user)throw Error('请重新登录后再收藏。');
  return {user,headers}
  }catch(e){forgetAccount();throw e}
 }
 async function api(headers,id='',method='GET',body){
  const current=owner;
  const res=await fetch('/api/favorites'+(id?'?id='+encodeURIComponent(id):''),{headers:{...headers,'X-Journal':'1'},method,body,cache:'no-store',credentials:'omit',redirect:'error'}).catch(()=>{throw Error('网络未连接，收藏同步失败，请重试。')});
  if(res.status===404&&method==='DELETE')return res;
  if(current===owner&&(res.status===401||res.status===403))forgetAccount();
  if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||'收藏同步失败，请重试。');
  return res
 }
 const photoData=blob=>new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onerror=reject;reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob)
 });
 async function sync(force=false){
  if(!started||(!force&&Date.now()-last<12000))return;
  last=Date.now();
  return serial(async()=>{
   const {headers,user}=await account();
   if(owner!==user){owner=user;stars.clear();photos.clear();version++;changed()}
   if(!user){
    const items=await guest('getAll').catch(()=>[]);
    photos=new Map(items.map(v=>[v.id,v]));stars=new Set([...local(),...photos.keys()]);changed();return
   }
   const {items}=await (await api(headers)).json();
   const next=new Set(items.map(v=>v.id));
   for(const id of photos.keys())if(!next.has(id))photos.delete(id);
   stars=next;changed();
   const missing=[...stars].filter(id=>isPhoto(id)&&!photos.has(id)),token=++version;
   if(!missing.length)return;
   // Limit concurrency and render in small batches without blocking new edits.
   async function load(){
    while(missing.length&&version===token){
     const id=missing.shift();
     const src=await photoData(await (await api(headers,id)).blob());
     const im=new Image();im.src=src;await im.decode();
     if(version===token&&stars.has(id))photos.set(id,{src,w:im.naturalWidth,h:im.naturalHeight,id})
    }
   }
   Promise.allSettled(Array.from({length:3},load)).then(results=>{
    if(version!==token)return;
    changed();if(results.some(r=>r.status==='rejected'))notify('有照片贴纸未能载入，点刷新收藏重试。')
   })
  }).catch(e=>{last=0;if(force)notify(e.message)})
 }
 async function identify(v){
  if(!v.src.startsWith('data:image/png;base64,'))throw Error('请重新剪成 PNG 贴纸。');
  const raw=atob(v.src.split(',')[1]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  return {id:'photo-'+Array.from(hash,n=>n.toString(16).padStart(2,'0')).join(''),blob:new Blob([bytes],{type:'image/png'})}
 }
 async function toggle(id,photo,remove=false){
  if(pending.has(id))return false;
  pending.add(id);
  const expected=owner,adding=!remove&&!stars.has(id);
  try{return await serial(async()=>{
   const {headers,user}=await account();
   if(user!==owner||user!==expected){sync(true);throw Error('账号已切换，请刷新后再试。')}
   if(user){
    const blob=adding&&photo?(await identify(photo)).blob:undefined;
    await api(headers,id,adding?'PUT':'DELETE',blob)
   }else if(photo)await guest(adding?'put':'delete',adding?{...photo,id}:id);
   else{
    const values=new Set(local());adding?values.add(id):values.delete(id);
    localStorage.setItem(key,JSON.stringify([...values]))
   }
   adding?stars.add(id):stars.delete(id);
   if(photo){if(adding)photos.set(id,{...photo,id});else photos.delete(id)}
   changed();notify(adding?(user?'已同步到账号收藏':'已收藏在本机，登录后可收藏到账号'):'已取消收藏');return true
  })}catch(e){notify(e.message||'收藏操作失败，请重试。');return false}finally{pending.delete(id)}
 }
 window.Favorites={ids:()=>[...stars],photos:()=>[...photos.values()],identify,toggle,sync,
  start(toast){notify=toast;started=true;sync();window.addEventListener('focus',()=>sync());document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})}};
})();
