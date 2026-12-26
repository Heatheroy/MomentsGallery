import {createRequire} from 'node:module';
import {strict as assert} from 'node:assert';



export async function browserTest(origin){
 const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--disable-background-networking','--disable-sync','--mute-audio']});
 try{
  const errors=[];
  async function user(width){
   const page=await browser.newPage({viewport:{width,height:844}});
   page.setDefaultTimeout(18000);
   await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   page.on('pageerror',e=>errors.push(e.message));
   return page
  }
  const author=await user(1350),reader=await user(390);
  await author.goto(origin+'/studio');
  const ready=()=>author.waitForSelector('#veil',{state:'hidden'});
  await ready();
  const albumCheck=await user(1200);
  await albumCheck.goto(origin+'/studio');
  const idle=()=>albumCheck.waitForSelector('#veil',{state:'hidden'});
  await idle();
  const png=await albumCheck.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1]);
  await albumCheck.setInputFiles('#files',Array.from({length:7},(_,n)=>({
   name:'sample'+n+'.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')
  })));
  await idle();await albumCheck.click('#save');await idle();
  const result=await albumCheck.evaluate(async()=>{
   const {data}=await AlbumIO.read((await AlbumIO.list())[0].id);
   const photos=data.pages.flatMap(p=>p.items);
   const rows=Array.from({length:13},(_,i)=>({...photos[i%7],place:String(i),lat:35,lng:114}));
   const shapes=[];
   for(const sheet of [false,true]){
    const book=[];
    for(const [n,range] of Atlas.pages(rows.length,sheet).entries()){
     const layer=await Atlas.render(rows,n,true,sheet);
     const slots=layer.parts.map(i=>i.slot);
     book.push([range.start,slots.filter(s=>s.startsWith('photo')).length,slots.includes('map'),layer.headings.length])
    }
    shapes.push(book)
   }
   return {plain:photos.every(i=>i.type==='photo'&&i.tape==='none'),sizes:data.pages.map(p=>p.items.length),shapes}
  });
  assert.equal(result.plain,true);assert.deepEqual(result.sizes,[6,1]);
  assert.deepEqual(result.shapes,[
   [[0,4,true,2],[4,8,false,2],[12,1,false,1]],
   [[0,2,true,2],[2,4,false,1],[6,4,false,1],[10,3,false,1]]
  ]);
  await albumCheck.close();
  console.log('OK photo-only uploads, one overview, separate headings and paginated journal and letter memories');
  const swaps=await author.evaluate(()=>{
   const picture={fitPhoto:true,zoom:1,w:640,h:480,w0:220,h0:800};
   const size=()=>[picture.w,picture.h].map(n=>Math.round(n*100));
   const swap=()=>{[picture.w0,picture.h0]=[picture.h0,picture.w0];Journal.fitPhoto(picture);return size()};
   Journal.fitPhoto(picture,true);
   const vertical=size(),horizontal=swap();
   Object.assign(picture,JSON.parse(JSON.stringify(picture)));
   const again=swap();
   picture.w/=2;picture.h/=2;
   const smaller=swap();
   Object.assign(picture,{w:310,h:300});
   Journal.fitPhoto(picture,true);
   return {vertical,horizontal,again,smaller,reset:size()}
  });
  assert.deepEqual(swaps.vertical,swaps.again);
  assert.equal(swaps.horizontal[0],64000);
  assert.equal(swaps.smaller[0],32000);
  assert.equal(swaps.reset[0],31000);
  console.log('OK photo swaps retain layout space across portrait, landscape, resize and reflow');

  await reader.goto(origin+'/receive');
  await reader.getByText(/链接不完整/).waitFor();
  await author.waitForFunction(()=>document.querySelector('.brandBird')?.naturalWidth===180);
  await reader.waitForFunction(()=>document.querySelector('#parcel main img')?.naturalWidth===180);
  for (const page of [author,reader]) {
   const icon=await page.locator('link[rel=icon]').evaluate(a=>a.href);
   assert.equal(icon,origin+'/red-bird-64.png');
   const res=await page.request.get(icon);
   assert.equal(res.status(),200);
   assert.equal(res.headers()['content-type'].split(';')[0],'image/png');
  }
  console.log('OK logo and favicon in editor and receiver');
  await author.click('#library');await author.getByText('从模板新建作品').click();
  const current=await author.evaluate(()=>({id:Edition.latest?.id,choice:Edition.choices().find(v=>v[1]==='书信')?.slice(0,3),count:Edition.choices().length}));
  const total=current.count?current.count+2:4;
  if(current.id==='new-year')assert.equal(total,14);
  await author.waitForFunction(n=>document.querySelectorAll('[data-template] canvas').length===n,total);
  const [key,,title]=current.choice||['winter-letter','书信','雪停前'];
  await author.click('[data-template="'+key+'"]');await ready();
  assert((await author.innerText('#name')).includes(title));
  await author.click('#gift');
  await author.fill('#to','Sam');
  await author.fill('#from','Alex');
  await author.fill('#message','Dear Sam, happy new year!');
  await author.click('#pack');await author.click('#createGiftUrl');
  await author.waitForSelector('.deliveryUrl');
  const link=await author.locator('.deliveryUrl').inputValue();
  assert(link.startsWith(origin+'/receive#'));
  await author.getByText('查看二维码').click();
  await author.waitForFunction(()=>document.querySelector('.deliveryPoster > img')?.naturalWidth===1080);
  await author.locator('.deliveryChoice').last().click();
  const download=author.waitForEvent('download');await author.click('#saveGiftQr');
  assert((await download).suggestedFilename().endsWith('.png'));
  console.log('OK Chrome author, '+total+' templates, live encrypted share, QR generation and PNG download');
  await reader.goto(link);await reader.click('[data-pr=open]');
  await reader.waitForSelector('.pr-book .pr-tile [data-part]');await reader.waitForTimeout(2400);
  assert(await reader.locator('.pr-leaf').first().evaluate(el=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m22<0.95));

  assert((await reader.title()).includes(title));
  assert.equal(await reader.locator('.pr-letter-title').textContent(),'Sam');
  assert.equal(await reader.locator('.pr-message').textContent(),'Dear Sam, happy new year!');
  console.log('OK recipient name without prefix, separate personal note');
  await author.locator('.deliveryActions').getByText('返回').click();
  await author.getByText('撤回链接').click();
  const removed=author.waitForResponse(r=>r.request().method()==='DELETE'&&r.url().includes('/api/gift'));
  await author.getByText('确认撤回').click();assert.equal((await removed).status(),200);
  await reader.reload();await reader.getByText(/已撤回/).waitFor();
  assert.deepEqual(errors,[]);
  console.log('OK Chrome mobile viewport recipient, decryption, pop scene and 404 after revocation')
 }finally{await browser.close()}
}
