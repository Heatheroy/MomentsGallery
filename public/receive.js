(async()=>{
 'use strict';
 // Two gift links can differ only in the fragment. A same-tab navigation
 // must discard the previous reader and its decrypted content.
 window.addEventListener('hashchange',()=>window.location.reload(),{once:true});
 const host=document.getElementById('parcel');
 try{
  const m=/^#([0-9a-f]{64})\.([0-9a-f]{64})$/.exec(location.hash);
  if(!m)throw Error('链接不完整。请向寄件人索取带有 # 后全部字符的链接，或扫描原始二维码。');
  const key=Uint8Array.from(m[2].match(/../g),s=>parseInt(s,16));
  const res=await fetch('/api/gift?id='+m[1],{credentials:'omit',cache:'no-store',redirect:'error'});
  if(res.status===404)throw Error('这份礼物已过期、已撤回或不存在。请联系寄件人。');
  if(!res.ok)throw Error('暂时无法打开。请检查网络后重试。');
  const bytes=new Uint8Array(await res.arrayBuffer());
  const k=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['decrypt']);
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},k,bytes.subarray(12));
  const data=await GiftCodec.unpack(raw);
  if(!data?.pages?.length)throw Error('未找到作品页面。');
  Parcel.mount(host,data);document.title='拾光画匣 · '+String(data.title||'收到一份礼物').slice(0,50);
  host.querySelector('main')?.remove()
 }catch(e){
  const line=host.querySelector('p');
  if(line)line.textContent=e.constructor===Error?e.message:'没有打开这份礼物，请检查链接是否完整，再刷新重试。';
  const link=host.querySelector('a');if(link)link.hidden=false;
 }
})();
