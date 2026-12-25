// Keep the original JSON wire format readable. Compress before encryption.
window.GiftCodec={
 async pack(value){
  const raw=new TextEncoder().encode(JSON.stringify(value));
  if(raw.length>48*1024*1024)throw Error('作品内容过大，请减少照片或音乐后再试。');
  if(!window.CompressionStream||raw.length<1024)return raw;
  const compressed=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(compressed).arrayBuffer())
 },
 async unpack(data){
  const bytes=new Uint8Array(data);
  if(bytes[0]!==31||bytes[1]!==139)return JSON.parse(new TextDecoder().decode(bytes));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const reader=stream.getReader(),parts=[];let total=0;
  while(true){
   const {done,value}=await reader.read();if(done)break;
   if((total+=value.length)>48*1024*1024){await reader.cancel();throw Error('作品过大，无法解压。')}
   parts.push(value)
  }
  return JSON.parse(await new Blob(parts).text())
 }
};
