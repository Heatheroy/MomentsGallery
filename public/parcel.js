/* Read-only parcel. Use identical code for the local preview and the portable gift. */
(() => {
  'use strict';

  // Keep the editor, unused uploads and draft metadata out of the sent file.
  function giftData(value) {
    const text = x => typeof x === 'string' ? x.trim() : '';
    const data = x => typeof x === 'string' && /^data:image\/(jpeg|png|webp);base64,[\w+/]+={0,2}$/i.test(x) ? x : '';
    const arr = x => Array.isArray(x) ? x : [];
    function relief(pop) {
      const base=data(pop?.base);
      if(!base)return null;
      const layers=arr(pop.layers).filter(i=>i && data(i.src) && [i.x,i.y,i.w,i.h,i.r||0].every(Number.isFinite)
        && i.w>0 && i.h>0 && i.w<10000 && i.h<10000 && Math.abs(i.x)+Math.abs(i.y)<15000)
        .map(({src,x,y,w,h,r,type})=>({src,x,y,w,h,r:r||0,type:text(type)}));
      return {base,layers};
    }
    const raw=value.wrapping;
    const wrapping=raw?.mode==='book'&&data(raw.image)?{mode:'book',image:raw.image}:
      raw?.mode==='letter'&&data(raw.base)&&data(raw.flap)?
      {mode:'letter',base:raw.base,flap:raw.flap,inside:data(raw.inside),back:data(raw.back),seal:data(raw.seal)}:null;
    if(wrapping && text(raw.title))wrapping.title=text(raw.title);
    const audio=value.song==='mp3'&&typeof value.mp3==='string'&&value.mp3.length<23e6&&/^data:audio\/mpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value.mp3)?value.mp3:'';
    return {
      wrapping,mp3:audio,
      title: wrapping?.title || text(value.title) || '一册时光', to: text(value.to) || '你',
      credits: text(value.credits).slice(0,12000)||[window.ATLAS_LICENSE,'MomentsGallery'].filter(Boolean).join(' · '),
      from: text(value.from), message: text(value.message),
      song: audio?'mp3':'none',
      pages: arr(value.pages).map(p => ({
        image: data(p.image), type: text(p.type), sheet:wrapping?.mode==='letter'&&!!p.sheet, pop:relief(p.pop),
        frame:p.frame?.x===120 && p.frame?.y===100?{x:120,y:100}:null,
        photos: arr(p.photos).map(f => ({image: data(f.image), caption: text(f.caption)})).filter(f => f.image)
      })).filter(p => p.image)
    };
  }

  // This function travels with the file. Interpolate strings only into text nodes.
  function reader(host, gift, direct) {
    'use strict';
    const root = document.createElement('div');
    root.className = 'prcl';
    root.lang = 'zh-CN';
    root.innerHTML = `
<style>
.prcl, .prcl *,.prcl *:before,.prcl *:after {box-sizing:border-box}
.prcl {--ink:#243e35;--muted:#6c6b5c;--rust:#98452d;--print:"Songti SC","STSong","Source Han Serif SC","SimSun",serif;--hand:"Kaiti SC","STKaiti","KaiTi",var(--print);
  isolation:isolate;position:relative;width:100%;height:100%;overflow:auto;overscroll-behavior:contain;line-height:1.5;color:var(--ink);font:15px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;text-align:center;
  background-color:#eee7d8;background-image:var(--grain,none),radial-gradient(ellipse at 45% 35%,#fff9eb88 0%,transparent 80%);color-scheme:light;-webkit-font-smoothing:antialiased}
.prcl *[hidden] {display:none!important}
.prcl button {appearance:none;flex:none;height:auto;width:auto;display:inline-flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;font:inherit;font-size:14px;background:none;border:0;border-radius:0;box-shadow:none;color:inherit;line-height:1.45;letter-spacing:.015em;padding:0;margin:0;white-space:normal;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.prcl button:disabled {cursor:default;opacity:.35}
.prcl button:focus-visible {outline:3px solid #a34c29;outline-offset:3px}
.prcl img {display:block;border:0;border-radius:0;padding:0;box-shadow:none;user-select:none;-webkit-user-drag:none}
.prcl svg {display:block;width:19px;height:19px;flex:none;fill:none;stroke:currentColor;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round}
.prcl .pr-box {position:relative;display:flex;flex-direction:column;justify-content:center;align-items:center;min-height:100%;padding:52px 14px max(20px,env(safe-area-inset-bottom));margin:auto}
.prcl .pr-front {gap:clamp(18px,3.6vh,46px);overflow:hidden}
.prcl .pr-small {display:flex;align-items:center;justify-content:center;gap:10px;font:600 13px/1.4 var(--print);letter-spacing:.26em;color:#847660}
.prcl .pr-small:before,.prcl .pr-small:after {content:"";width:30px;height:1px;background:currentColor;opacity:.45}
.prcl .pr-title {font:700 clamp(22px,4vh,36px)/1.45 var(--print);margin:9px auto 0;letter-spacing:.045em;overflow-wrap:anywhere;max-width:min(88vw,680px)}
.prcl .pr-title-wrap {transition:opacity .24s}
.prcl .pr-pack {display:block;width:min(91%,550px,74vh);width:min(91%,550px,74dvh);min-width:min(100%,290px);padding-top:0;aspect-ratio:1.28;container-type:inline-size;position:relative;color:#463d2a;perspective:1200px;transform:rotate(-1.3deg)}
.prcl .pr-envelope,.prcl .pr-post {position:absolute;left:0;bottom:0;width:100%;aspect-ratio:1.72}
.prcl .pr-post {border-radius:5px;background:#c9af83;box-shadow:0 3px 4px #5b3c2030,2px 16px 30px -10px #50300c54,7px 32px 44px -25px #57330c46}
.prcl .pr-photos {position:absolute;inset:0;z-index:1;pointer-events:none}
.prcl .pr-peek {position:absolute;width:46%;height:37%;padding:1.75%;background:#fffcf3;left:7%;top:3%;transform:rotate(-9deg);box-shadow:0 2px 6px #432c142b,0 -1px 1px #fff8}
.prcl .pr-peek+.pr-peek {left:auto;right:9%;top:4%;transform:rotate(8deg)}
.prcl .pr-peek img {width:100%;height:100%;object-fit:cover}
.prcl .pr-envelope {z-index:2;perspective:1200px}
.prcl .pr-fold,.prcl .pr-flap,.prcl .pr-flap:before,.prcl .pr-flap:after,.prcl .pr-base,.prcl .pr-base:after {position:absolute;inset:0;display:block;border-radius:5px}
.prcl .pr-fold {background:#e9d6b6;background-image:var(--grain);clip-path:polygon(0 0,50% 54%,100% 0,100% 100%,0 100%)}
.prcl .pr-base {filter:drop-shadow(0 -1px 1px #87684335)}
.prcl .pr-base:after {content:"";background-color:#f9ead0;background-image:var(--grain),linear-gradient(100deg,#f3deba50,transparent);clip-path:polygon(0 100%,0 99%,47% 38%,50% 37%,53% 38%,100% 99%,100% 100%)}
.prcl .pr-flap {transform-origin:50% 0;filter:drop-shadow(0 3px 2px #5f381c3d);transition:transform .49s .15s cubic-bezier(.5,.05,.36,.98)}
.prcl .pr-flap:before {content:"";background-color:#fff0d5;background-image:var(--grain),linear-gradient(165deg,#fff9eb70,transparent 52%);clip-path:polygon(0 0,100% 0,100% 1%,53% 57%,50% 58%,47% 57%,0 1%)}
.prcl .pr-flap:after {content:"";position:absolute;inset:1.7% 3% 45%;border-top:1px solid #b4925755;filter:none}
.prcl .pr-rule {position:absolute;inset:3.7% 2.5%;border-bottom:1px solid #ba9d6360;pointer-events:none}
.prcl .pr-address {position:absolute;left:6%;bottom:9%;right:6%;display:flex;flex-direction:column;align-items:center;gap:1.4cqw}
.prcl .pr-to,.prcl .pr-from {display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.prcl .pr-to {font:600 5.4cqw/1.2 var(--hand);letter-spacing:.07em;color:#304938}
.prcl .pr-from {font:normal 3cqw/1.4 var(--hand);color:#83674b;letter-spacing:.04em}
.prcl .pr-seal {aspect-ratio:1;object-fit:contain;transform:translate(-50%,-50%);transition:transform .22s,opacity .18s;filter:drop-shadow(.25cqw .58cqw .43cqw #30100a77)}
@media(hover:hover){.prcl .pr-pack:hover .pr-seal {transform:translate(-50%,-52%) rotate(0deg) scale(1.07)}}
.prcl .pr-unseal {color:#7e432d;min-height:42px;gap:8px;font:600 16px/1.5 var(--hand);letter-spacing:.09em;padding:9px 10px}
.prcl .pr-unseal svg {width:17px;height:17px}
.prcl .pr-pack.has-letter .pr-post{background:#c1a184;aspect-ratio:12/7}
.prcl .pr-pack.has-letter .pr-envelope{aspect-ratio:12/7}
.prcl .pr-envelope>img{position:absolute;display:block;left:0;top:0;width:100%;height:auto}
.prcl .pr-envelope>img.pr-seal{top:49%;left:50%;width:18%}
.prcl .pr-pack.is-book{width:min(68vw,375px,44dvh);min-width:0;aspect-ratio:800/1050;transform:rotate(-3deg);perspective:1500px;background:linear-gradient(to bottom,#fffbe9,#ece1ca);box-shadow:2px 2px #ded0aa,4px 5px #ffefd0,6px 8px #bda87a,7px 11px #4e4833,7px 16px 25px #35250944;border-radius:6px 15px 15px 7px;transition:transform .8s,opacity .32s .6s}
.prcl .pr-binding,.prcl .pr-title-leaf{position:absolute;inset:0;transform-origin:0 50%;border-radius:5px 13px 13px 5px}
.prcl .pr-title-leaf img{position:absolute;max-width:none;width:200%;height:100%;left:-100%;top:0;clip-path:inset(0 0 0 50%)}
.prcl .pr-title-leaf.pr-framed img{width:230%;height:119.04762%;left:-115%;top:-9.52381%}
.prcl .pr-binding{transform-style:preserve-3d;transition:transform .88s cubic-bezier(.35,.03,.3,1);box-shadow:2px 4px 5px #37200b50}
.prcl .pr-binding img,.prcl .pr-binding:after{position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;backface-visibility:hidden}
.prcl .pr-binding:after{content:"";transform:rotateY(180deg);background:var(--grain),linear-gradient(90deg,#f3e3bd,#fffaea 82%,#e7d3ad);box-shadow:inset 0 0 0 3px #6c523c, inset 0 0 0 8px #ad9371}
.prcl .pr-pack.is-book:hover .pr-binding{transform:rotateY(-6deg)}
.prcl .pr-front.pr-opening {pointer-events:none}
.prcl .pr-opening .pr-seal {transform:translate(-50%,0) rotate(25deg);opacity:0}
.prcl .pr-opening .pr-flap {transform:rotateX(179deg)}
.prcl .pr-opening .pr-photos {animation:prTakeOut .76s .25s both}
.prcl .pr-opening .pr-envelope,.prcl .pr-opening .pr-post {animation:prLeave .46s .56s both}
.prcl .pr-opening .pr-title-wrap,.prcl .pr-opening .pr-unseal {opacity:0}
@keyframes prTakeOut {65%{transform:translateY(-26%) scale(1.05)}100%{transform:translateY(-28%) scale(1.12);opacity:0}}
@keyframes prLeave {to{transform:translateY(65%) rotate(4deg);opacity:0}}
@keyframes prArrive {from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.prcl .pr-book {gap:12px}
.prcl .pr-book:not(.pr-measure)>:is(.pr-banner,.pr-hint,.pr-bottom,.pr-credits){animation:prArrive .44s ease-out both}
.prcl .pr-banner,.prcl .pr-bottom {width:min(1150px,96%,max(540px,(100dvh - 266px)*1.5238));display:flex;align-items:center;justify-content:space-between;gap:12px}
.prcl .pr-b-title {font:700 clamp(19px,2.1vw,26px)/1.5 var(--print);text-align:left;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.prcl .pr-actions {display:flex;gap:10px;align-items:center}
.prcl .pr-action,.prcl .pr-ico {height:40px;font-size:14px;padding:0 8px;color:#495849;border-radius:7px;white-space:nowrap}
.prcl .pr-ico {width:38px;padding:0;border-radius:50%}
.prcl .pr-action:hover,.prcl .pr-ico:hover:not(:disabled) {background:#9a835823}
.prcl .pr-cover {display:block;width:min(1150px,96%,max(540px,(100dvh - 266px)*1.5238));cursor:zoom-in;border-radius:6px;touch-action:pan-y pinch-zoom}
.prcl .pr-cover img {width:100%;height:auto;box-shadow:0 2px 4px #412d121c,0 12px 26px -9px #42280246;border-radius:5px;aspect-ratio:1600/1050;object-fit:contain}
.prcl .pr-cover.pr-framed img {aspect-ratio:1840/1250;box-shadow:none;border-radius:0;filter:drop-shadow(0 3px 2px #422b1426) drop-shadow(0 8px 10px #42280226)}
.prcl .pr-depth {position:relative;aspect-ratio:1600/1050;width:min(1250px,98%,max(530px,(100dvh - 290px)*1.52));cursor:grab;touch-action:none;user-select:none;overflow:clip}
.prcl .pr-depth.pr-flat-turn {width:min(1150px,96%,max(540px,(100dvh - 266px)*1.5238));overflow:visible}
.prcl .pr-flat-turn.pr-framed {aspect-ratio:1840/1250}
.prcl .pr-depth:active {cursor:grabbing}
.prcl .pr-depth:focus-visible {outline:2px solid var(--rust)}
.prcl .pr-rig {position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;isolation:isolate;transform-origin:0 0}
.prcl .pr-leaf,.prcl .pr-tile {position:absolute;top:0;left:0;isolation:isolate;transform-origin:0 0}
.prcl .pr-leaf {width:800px;height:1050px}
.prcl .pr-page {position:absolute;inset:0;overflow:hidden;border-radius:20px;box-shadow:0 6px 0 #4f4b36,0 14px 0 #403a28,2px 30px 40px #4c391357,0 12px 16px #4f351942}
.prcl .pr-page img {position:absolute;height:1050px;width:1600px;max-width:none}
.prcl .pr-print,.prcl .pr-strip {position:absolute;overflow:hidden}
.prcl .pr-print img {position:absolute;max-width:none;top:0}
.prcl .pr-strip {transform-origin:0 0;top:0;left:0;pointer-events:none}
.prcl .pr-leaf:after {content:"";position:absolute;inset:0;background:linear-gradient(var(--edge),#39261738,transparent 19%);opacity:var(--shade)}
.prcl .pr-fold-shadow {position:absolute;inset:0;background:linear-gradient(var(--edge),#362009a8,#44291076 46%,transparent);transform-origin:var(--spine) center}
.prcl .pr-flat-turn .pr-page {box-shadow:0 5px 9px #3f2b151f,0 14px 26px #42280227}
.prcl .pr-tile img {position:absolute;width:100%;height:100%;max-width:none;top:0;left:0;transform-origin:0 0}
.prcl .pr-tile .pr-cast {filter:brightness(0) blur(9px)}
.prcl .pr-view {display:flex;align-items:center;gap:2px;padding:3px;border-radius:9px;background:#6b613218}
.prcl .pr-view button {padding:7px 12px;font-size:13px;border-radius:7px;min-height:32px;white-space:nowrap}
.prcl .pr-view button[aria-pressed=true] {background:#fffaf1;box-shadow:0 2px 5px #66442c18;font-weight:600}
.prcl .pr-hint {font-size:12px;color:#665d49;margin-top:-11px;letter-spacing:.08em}
.prcl .pr-bottom {gap:8px;justify-content:center;flex-wrap:wrap}
.prcl .pr-numbers {display:flex;gap:8px;align-items:center;color:#374c41;font:15px/1.2 Georgia,serif}
.prcl .pr-numbers [data-pr=number] {min-width:46px;letter-spacing:.07em}
.prcl .pr-letterbtn {min-height:42px;background:#2d5042;color:#fffaf0;border-radius:7px;padding:10px 19px;box-shadow:0 2px 3px #2a3b2c24}
.prcl .pr-letterbtn:hover {background:#244134}
.prcl .pr-letterbtn svg {color:#fbe3ba}
.prcl .pr-credits {color:var(--muted);width:min(90%,700px);font-size:12px;line-height:1.7}
.prcl .pr-credits summary {cursor:pointer;display:list-item;width:max-content;margin:auto;padding:3px}
.prcl .pr-credits div {max-height:23vh;overflow:auto;white-space:pre-wrap;text-align:left;overflow-wrap:anywhere;padding:10px;background:#fff7e5b0}
.prcl .pr-thumbs {max-width:min(96%,760px);min-height:63px;display:flex;align-items:center;gap:9px;overflow:auto;padding:5px 4px 9px}
.prcl .pr-thumbs:empty {visibility:hidden}
.prcl .pr-thumb {display:block;width:59px;background:#fffdf5;padding:3px 3px 5px;box-shadow:0 2px 4px #51351333;transform:rotate(-1.5deg);border-radius:1px}
.prcl .pr-thumb:nth-child(2n) {transform:rotate(2deg)}
.prcl .pr-thumb img {width:100%;aspect-ratio:1.3;object-fit:cover}
.prcl .pr-thumb:hover {transform:translateY(-4px)}
.prcl .pr-dialog {overscroll-behavior:contain;inset:0;position:fixed;max-width:none;max-height:none;width:100%;height:100%;margin:0;padding:0;border:0;outline:none;background:#13241ef0;color:#fffaf0;border-radius:0;text-align:center;overflow:hidden}
.prcl .pr-dialog::backdrop {background:transparent}
.prcl .pr-dialog[open] {display:flex;flex-direction:column}
.prcl .pr-topbar {display:flex;align-items:center;justify-content:space-between;padding:max(12px,env(safe-area-inset-top)) 16px 12px;gap:8px;flex:none}
.prcl .pr-dialog .pr-ico,.prcl .pr-dialog .pr-action {color:#fffaf0}
.prcl .pr-dialog .pr-ico:hover,.prcl .pr-dialog .pr-action:hover {background:#ffffff26}
.prcl .pr-sub {font-size:14px;letter-spacing:.07em}
.prcl .pr-pane {display:flex;overflow:auto;min-height:0;flex:1 1 0;overscroll-behavior:contain;align-items:stretch;position:relative}
.prcl .pr-slide {display:flex;width:100%;height:100%;cursor:zoom-in;margin:auto;touch-action:pinch-zoom pan-y}
.prcl .pr-slide img {object-fit:contain;width:100%;height:100%;max-height:none;max-width:none;flex:none}
.prcl .pr-slide.pr-large {cursor:zoom-out;touch-action:pan-x pan-y pinch-zoom}
.prcl .pr-slide.pr-panning {cursor:grabbing}
.prcl .pr-caption {white-space:pre-wrap;overflow-wrap:anywhere;max-width:min(92%,660px);max-height:20vh;overflow:auto;margin:0 auto;text-align:center;font:17px/1.6 var(--hand)}
.prcl .pr-dialog-bottom {padding:12px 12px max(15px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:8px}
.prcl .pr-dialog .pr-numbers {color:#fffaf0}
.prcl .pr-letter {margin:auto;width:min(91%,575px);background-color:#fff8e8;background-image:var(--grain);padding:clamp(22px,5vw,54px);color:var(--ink);font:19px/1.95 var(--hand);box-shadow:1px 5px 28px #060d0730;text-align:left;overflow-wrap:anywhere;animation:prArrive .4s both}
.prcl .pr-letter-title {font:600 22px/1.7 var(--print);margin-bottom:20px}
.prcl .pr-message {white-space:pre-wrap;background-image:linear-gradient(transparent calc(100% - 1px),#b39b6338 1px);background-size:100% 1.95em;line-height:1.95}
.prcl .pr-sign {margin-top:30px;color:var(--rust);text-align:right}
.prcl .pr-sign svg {display:inline-block;vertical-align:middle;margin-right:8px;width:21px;height:21px}
@media(max-width:640px){
 .prcl .pr-box {padding-left:8px;padding-right:8px}
 .prcl .pr-pack {width:min(91%,65dvh)}
 .prcl .pr-book {gap:14px}
 .prcl .pr-banner,.prcl .pr-cover,.prcl .pr-bottom,.prcl .pr-depth.pr-flat-turn {width:98%}
 .prcl .pr-b-title {padding-left:6px}
 .prcl .pr-actions {gap:0}
 .prcl .pr-view button {padding:6px 8px;font-size:12px}
 .prcl .pr-action span:not([data-symbol]) {display:none}
 .prcl .pr-book .pr-action {width:40px;padding:0}
 .prcl .pr-bottom {column-gap:4px}
 .prcl .pr-numbers {gap:1px}
 .prcl .pr-letterbtn {padding:10px 13px}
 .prcl .pr-letter {font-size:17px}
 .prcl .pr-thumb {width:52px}
 .prcl .pr-thumbs {min-height:58px}
}
@media(max-height:540px) and (orientation:landscape){
 .prcl .pr-box {padding-top:52px;padding-bottom:14px;gap:9px}
 .prcl .pr-small {display:none}
 .prcl .pr-title {font-size:20px;margin-top:0}
 .prcl .pr-pack {min-width:0;width:min(80vw,64vh)}
}
@media(prefers-reduced-motion: reduce){
 .prcl *,.prcl *:after,.prcl *:before {transition:none!important;animation:none!important}
}

.prcl .pr-pack.is-book{width:min(43vw,365px,43dvh);perspective:1600px;transition:none}
.prcl .pr-opening .pr-pack.is-book{animation:prCenter 1.96s both;transform-origin:0 50%}
@keyframes prCenter{
 0%{transform:translateY(2%) rotate(-3deg);animation-timing-function:cubic-bezier(.36,0,.28,1)}
 41%,59%{transform:translateX(50%);box-shadow:0 4px 14px #35250938;animation-timing-function:cubic-bezier(.37,0,.23,1)}
 100%{transform:translate(50%,var(--destY)) scale(var(--destScale));box-shadow:none}
}
.prcl .pr-inlay{display:none;position:absolute;top:0;left:-100%;height:100%;width:200%;max-width:none;z-index:20;pointer-events:none}
.prcl .pr-inlay.pr-framed{height:119.04762%;width:230%;left:-115%;top:-9.52381%}
.prcl .pr-opening .pr-inlay{display:block;z-index:2}
.prcl .pr-opening .pr-fanning .pr-inlay{clip-path:inset(0 0 0 50%)}
.prcl .pr-flyleaf{position:absolute;pointer-events:none;left:-115%;top:-25%;width:230%;height:150%;z-index:3}
.prcl .pr-title-leaf,.prcl .pr-title-leaf:nth-child(n){transform:none;background:var(--grain),#fff8e6;box-shadow:1px 1px 4px #301c1042;transform-style:preserve-3d;filter:none;z-index:var(--z)}
.prcl .pr-title-leaf:nth-child(n):after{content:"";position:absolute;inset:0;width:auto;height:auto;border-radius:inherit;transform:translateZ(1px);background:linear-gradient(90deg,#351e1240,transparent 16%,#fff2 84%,#3728111c);box-shadow:inset -2px 0 #82572d36}
.prcl .pr-binding{z-index:12;transition:transform .73s cubic-bezier(.27,.05,.37,1)}
.prcl .pr-opening .is-book .pr-binding{animation:prOpenCover .83s cubic-bezier(.36,.02,.27,1) both}
@keyframes prOpenCover{0%{transform:rotateY(0);z-index:12}61%{z-index:12}62%{z-index:1}100%{transform:rotateY(-180deg);z-index:1}}
.prcl .pr-title-leaf img{clip-path:inset(0 0 0 50%);backface-visibility:hidden}
.prcl .pr-title-leaf img.verso{transform:rotateY(180deg);clip-path:inset(0 50% 0 0);left:0;transform-origin:25% 50%}
.prcl .pr-title-leaf.pr-framed img.verso{left:-15%;transform-origin:28.26% 50%}
.prcl .pr-closing{pointer-events:none}
.prcl .pr-closing .pr-pack.is-book{animation:prGather 1.04s both;transform-origin:0 50%}
.prcl .pr-front:not(.pr-closing) .pr-endleaf,.prcl .pr-closing .pr-title-leaf:not(.pr-endleaf){display:none}
.prcl .pr-closing .pr-title-leaf.pr-last{animation:prClose 1s both;z-index:10;background:none}
.prcl .pr-closing .pr-binding:after{opacity:0}
.prcl .pr-closing .pr-last>img:first-child{visibility:hidden}
.prcl .pr-closing .pr-last{background:none}
.prcl .pr-closing .pr-binding{box-shadow:none}
.prcl .pr-closing .is-book .pr-binding{animation:prClose 1s both;transition:none}
.prcl .pr-closing .pr-title-wrap,.prcl .pr-closing .pr-unseal{opacity:0}
@keyframes prGather{0%{transform:translate(50%,var(--destY)) scale(var(--destScale))}32%{transform:translateX(50%)}100%{transform:translateY(2%) rotate(-3deg)}}
@keyframes prClose{0%,30%{transform:rotateY(-180deg)}100%{transform:rotateY(0)}}
.prcl .pr-pack.has-letter{aspect-ratio:12/7;min-width:0;width:min(86vw,560px,69dvh)}
.prcl .has-letter .pr-slip{position:absolute;z-index:2;display:block;width:36%;left:32%;top:3.7143%;opacity:0;pointer-events:none;transform-origin:50% 50%;box-shadow:0 8px 21px #35210532}
.prcl .has-letter .pr-envelope{isolation:isolate;background:var(--grain),linear-gradient(#ad926f,#e9d6b3 14%,#a78960 64%);border-radius:4px}
.prcl .has-letter .pr-paper{z-index:3;filter:drop-shadow(0 -3px 4px #29140055)}
.prcl .has-letter .pr-flap{z-index:4}
.prcl .has-letter .pr-seal{z-index:5}
.prcl .pr-envelope.pr-layered{border-radius:2%}
.prcl .pr-layered .pr-under,.prcl .pr-layered .pr-lining{position:absolute;inset:0;width:100%;height:100%;z-index:1;border-radius:2%}
.prcl .pr-layered .pr-lining{opacity:0}
.prcl :is(.pr-opening,.pr-closing) .pr-lining{animation:prLining var(--travel) var(--way) both}
@keyframes prLining{0%,12%{opacity:0}25%,100%{opacity:1}}
.prcl .pr-opening .has-letter{--travel:2.26s;--way:normal}
.prcl .pr-closing .has-letter{--travel:1.54s;--way:reverse}
.prcl :is(.pr-opening,.pr-closing) .has-letter{transform:rotate(0)}
.prcl :is(.pr-opening,.pr-closing) .has-letter .pr-flap{animation:prLid var(--travel) var(--way) both;transition:none}
.prcl :is(.pr-opening,.pr-closing) .has-letter .pr-seal{animation:prLiftSeal var(--travel) var(--way) both;transition:none}
.prcl :is(.pr-opening,.pr-closing) .has-letter :is(.pr-envelope,.pr-post){animation:prSend var(--travel) var(--way) both}
.prcl :is(.pr-opening,.pr-closing) .has-letter .pr-envelope:not(.pr-layered) .pr-paper{clip-path:polygon(0 0,46.6% 55.5%,50% 57.4%,53.4% 55.5%,100% 0,100% 100%,0 100%)}
.prcl :is(.pr-opening,.pr-closing) .has-letter .pr-slip{animation:prExtract var(--travel) var(--way) both}
@keyframes prLiftSeal{0%{opacity:1;transform:translate(-50%,-50%)}12%,100%{opacity:0;transform:translate(-36%,-76%) rotate(16deg) scale(1.16)}}
@keyframes prLid{
 0%,8%{transform:rotateX(0);z-index:4}
 23%{transform:rotateX(88deg);z-index:4}
 24%{transform:rotateX(92deg);z-index:1}
 41%,100%{transform:rotateX(179.5deg);z-index:1;filter:brightness(.88) saturate(.66)}
}
@keyframes prSend{0%,23%{transform:none}42%{transform:translateY(12%)}68%{transform:translateY(54%)}100%{transform:translateY(var(--exitY))}}
@keyframes prExtract{
 0%,18%{opacity:0;transform:none;z-index:2}
 20%,34%{opacity:1;transform:none;z-index:2}
 42%{transform:translateY(-11%) rotate(.5deg)}
 68%{transform:translateY(-111%) rotate(-2deg);z-index:2}
 69%{z-index:6}
 100%{opacity:1;transform:translateY(calc(var(--destY) - var(--exitY))) scale(var(--destScale));z-index:6}
}
.prcl .pr-cover.pr-stationery{position:relative;width:min(92vw,570px,max(230px,(100dvh - 264px)*.6667));perspective:1400px}
.prcl .pr-cover.pr-stationery img{aspect-ratio:2/3;border-radius:2px}
.prcl .pr-cover .pr-outgoing{position:absolute;inset:0;transform-origin:0 50%;pointer-events:none}
.prcl .pr-depth.pr-sheet{width:min(92vw,570px,max(230px,(100dvh - 264px)*.6667));aspect-ratio:2/3;overflow:visible}
.prcl .pr-sheet .pr-leaf{width:1000px;height:1500px}
.prcl .pr-sheet .pr-page{border-radius:3px;box-shadow:0 3px #cdbf9c,0 7px #fff6e2,0 19px 40px #412a103d}
.prcl .pr-sheet .pr-page img,.prcl .pr-sheet .pr-print img{width:1000px;height:1500px;left:0}
.prcl .pr-sheet .pr-print{inset:0}
.prcl .pr-sheet .pr-leaf:after{display:none}
.prcl .pr-sheet>.pr-outgoing{position:absolute;inset:0;width:100%;height:100%;transform-origin:0 45%;pointer-events:none;z-index:2}

.prcl .pr-cover.pr-stationery+.pr-depth+.pr-hint{margin-top:5px}
.prcl .pr-cover{position:relative;isolation:isolate}
.prcl .pr-cover.pr-stationery{aspect-ratio:2/3;overflow:clip;overflow-clip-margin:22px}
.prcl .pr-cover.pr-stationery>img{position:absolute;inset:0;width:100%;height:100%}
.prcl .pr-cover.pr-stationery>img.pr-outgoing{z-index:8;transform-origin:0 45%;pointer-events:none;margin:0}
.prcl .pr-stack{position:absolute;display:block;inset:0;pointer-events:none}
.prcl .pr-tile [data-part],.prcl .pr-stack [data-part]{pointer-events:auto;cursor:zoom-in}
.prcl .pr-cover .pr-stack img.pr-part{display:block;position:absolute;max-width:none;aspect-ratio:auto;box-shadow:none;border:0;filter:none;transform:rotate(var(--angle));transform-origin:center center}
.prcl .pr-tile [data-part]:focus-visible,.prcl .pr-part:focus-visible{outline:2px solid #bf6a3a}


.prcl .pr-numbers button.pr-finish{width:auto;padding:0 10px;border-radius:18px;background:#e4d8c2;color:#563d2f;font:600 13px var(--print)}
</style>
<div class="pr-box pr-front">
  <div class="pr-title-wrap"><div class="pr-small">拾光画匣</div><div class="pr-title" role="heading" aria-level="1"></div></div>
  <button type="button" class="pr-pack" data-pr="open" aria-label="拆开礼物">
    <span class="pr-post"></span><span class="pr-photos"></span>
    <span class="pr-envelope">
      <span class="pr-fold"></span><span class="pr-base"></span><span class="pr-flap"></span><span class="pr-rule"></span>
      <span class="pr-address"><span class="pr-to"></span><span class="pr-from"></span></span>
    </span>
  </button>
  <button type="button" class="pr-unseal" data-pr="unseal">轻触信封，拆开礼物<span data-symbol="arrow"></span></button>
</div>
<div class="pr-box pr-book" hidden>
  <div class="pr-banner">
    <div class="pr-b-title" role="heading" aria-level="1"></div>
    <div class="pr-actions">
      <div class="pr-view" hidden><button type="button" data-pr="pop">立体</button><button type="button" data-pr="flat">平铺</button></div>
      <button type="button" class="pr-action" data-pr="music"></button>
      <button type="button" class="pr-action" data-pr="replay" title="重新拆开" aria-label="重新拆开"><span data-symbol="again"></span><span>重播</span></button>
    </div>
  </div>
  <button type="button" class="pr-cover" data-pr="zoom" aria-label="放大手帐"><img alt=""></button>
  <div class="pr-depth" data-pr="scene" tabindex="0" role="group" aria-label="立体书，可拖动或用方向键转动视角" hidden></div>
  <div class="pr-hint" hidden>拖动书页，换个角度看</div>
  <div class="pr-bottom">
    <div class="pr-numbers"><button type="button" data-pr="prev" class="pr-ico" aria-label="上一页" data-symbol="prev"></button><span data-pr="number" aria-live="polite"></span><button type="button" data-pr="next" class="pr-ico" aria-label="下一页" data-symbol="next"></button></div>
    <button type="button" class="pr-action" data-pr="enlarge" title="放大手帐" aria-label="放大手帐"><span data-symbol="zoom"></span><span>放大</span></button>
    <button type="button" class="pr-letterbtn" data-pr="letter"><span data-symbol="letter"></span>读一封信</button>
  </div>
  <div class="pr-thumbs" aria-label="单张照片"></div>
  <details class="pr-credits" hidden><summary>素材与署名</summary><div></div></details>
</div>
<dialog class="pr-dialog" aria-label="查看礼物">
  <div class="pr-topbar">
    <button type="button" class="pr-ico" data-pr="back" aria-label="返回手帐" data-symbol="close"></button>
    <span class="pr-sub"></span><button type="button" class="pr-ico" data-pr="magnify" aria-label="放大" data-symbol="zoom"></button>
  </div>
  <div class="pr-pane">
    <button type="button" class="pr-slide" data-pr="slide" aria-label="放大"><img alt=""></button>
    <div class="pr-letter" hidden><div class="pr-letter-title"></div><div class="pr-message"></div><div class="pr-sign"><span data-symbol="sprig"></span><span data-pr="signature"></span></div></div>
  </div>
  <div class="pr-dialog-bottom">
    <div class="pr-caption"></div>
    <div class="pr-numbers"><button type="button" data-pr="earlier" class="pr-ico" aria-label="上一张" data-symbol="prev"></button><span data-pr="counter" aria-live="polite"></span><button type="button" data-pr="later" class="pr-ico" aria-label="下一张" data-symbol="next"></button></div>
  </div>
</dialog>`;
    const find = s => root.querySelector(s);
    const el = k => find('[data-pr="' + k + '"]');
    const vectors = {
      sprig:'M6 21Q10 14 13 11T19 3M12 12Q9 3 19 3Q20 11 12 12M9.6 15Q3 15 4 7Q10 8 9.6 15M9 17Q13 12 20 14Q16 21 9 17',
      arrow:'M3 12H21M15 6L21 12L15 18',
      prev:'M14.5 5L7.5 12L14.5 19',
      next:'M9.5 5L16.5 12L9.5 19',
      zoom:'M21 21L16.5 16.5M18.5 10.5A8 8 0 1 1 2.5 10.5A8 8 0 1 1 18.5 10.5M7 10.5H14M10.5 7V14',
      minus:'M21 21L16.5 16.5M18.5 10.5A8 8 0 1 1 2.5 10.5A8 8 0 1 1 18.5 10.5M7 10.5H14',
      music:'M9 17V6L20 3V15M9 17A3.4 2.8 0 1 1 2.2 17A3.4 2.8 0 1 1 9 17M20 15A3.4 2.8 0 1 1 13.2 15A3.4 2.8 0 1 1 20 15',
      pause:'M9 5V19M15 5V19',
      letter:'M4 5H20Q22 5 22 7V17Q22 19 20 19H4Q2 19 2 17V7Q2 5 4 5M3 6L12 13L21 6M3 18L9 12M21 18L15 12',
      again:'M4 4V10H10M4 10A8.5 8.5 0 1 1 5.6 18',
      close:'M5 5L19 19M19 5L5 19'
    };
    function icon(name) {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + vectors[name] + '"/></svg>';
    }
    root.querySelectorAll('[data-symbol]').forEach(b => {b.innerHTML = icon(b.dataset.symbol)});
    // Generate a little paper tooth once, without downloading any fonts or textures.
    const texture = document.createElement('canvas');
    texture.width = texture.height = 144;
    const t = texture.getContext('2d');
    if (t) {
      const grain = t.createImageData(144,144);
      for (let i=0; i<grain.data.length; i+=4) {
        grain.data[i] = grain.data[i+1] = grain.data[i+2] = Math.random() < .5 ? 255 : 65;
        grain.data[i+3] = 16 * Math.random();
      }
      t.putImageData(grain,0,0);
      root.style.setProperty('--grain','url(' + texture.toDataURL() + ')');
    }
    const {pages,title,to,from,message,song} = gift;
    if (!pages.length) throw new Error('请先添加一页内容');
    const front = find('.pr-front'), book = find('.pr-book');
    const thumbs = find('.pr-thumbs'), cover = find('.pr-cover img');
    // A page without photos should not move the spine or the navigation buttons.
    thumbs.hidden=true;
    const dialog = find('.pr-dialog'), pane = find('.pr-pane'), slide = el('slide'), photo = slide.querySelector('img');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let active = 0, timer = 0, musicOn = false, destroyed = false;
    let mode = '', focusIndex = 0, enlarged = false;
    find('.pr-title').textContent = title;
    if(gift.credits){
      find('.pr-credits').hidden=false;
      find('.pr-credits div').textContent=gift.credits;
    }
    find('.pr-b-title').textContent = find('.pr-b-title').title = title;
    find('.pr-to').hidden = true;
    find('.pr-from').hidden = true;
    find('.pr-letter-title').textContent = to;
    find('.pr-message').textContent = message;
    el('signature').textContent = from;
    el('letter').hidden = !message;
    const packageArt=gift.wrapping, bound=packageArt?.mode==='book',letter=packageArt?.mode==='letter',stationery=!!pages[0].sheet;
    find('.pr-photos').remove();
    if(!packageArt)el('unseal').firstChild.nodeValue='轻触信封，拆开礼物';
    if(packageArt){
      const pack=el('open');
      const layer=(src,name)=>{const im=new Image();im.alt='';im.src=src;im.className=name;return im};
      if(packageArt.mode==='letter'){
        find('.pr-title-wrap').hidden=true;
        pack.classList.add('has-letter');
        const envelope=find('.pr-envelope');
        envelope.replaceChildren(layer(packageArt.base,'pr-paper'),layer(pages[0].image,'pr-slip'),layer(packageArt.flap,'pr-flap'));
        if(packageArt.inside&&packageArt.back){
         envelope.classList.add('pr-layered');
         envelope.prepend(layer(packageArt.back,'pr-under'),layer(packageArt.inside,'pr-lining'));
        }
        pack.setAttribute('aria-label',packageArt.seal?'轻触火漆，拆开信封':'拆开信封');
        el('unseal').firstChild.nodeValue='轻触信封，读信';
        if(packageArt.seal){
          envelope.append(layer(packageArt.seal,'pr-seal'));
          el('unseal').firstChild.nodeValue='轻触火漆，拆开信封'
        }
      }else{
        pack.classList.add('is-book');
        pack.setAttribute('aria-label','打开手帐');
        const binding=document.createElement('span');
        binding.className='pr-binding';
        binding.append(layer(packageArt.image,''));
        pack.replaceChildren(binding,layer(pages[0].image,'pr-inlay'+(pages[0].frame?' pr-framed':'')));
        const last=pages.at(-1);
        for(const left of [false,true]){
          const half=document.createElement('span');
          half.className='pr-title-leaf pr-endleaf'+(left?' pr-last':'')+(last.frame?' pr-framed':'');
          half.append(layer(last.image,''));
          if(left)half.append(layer(last.image,'verso'));
          pack.append(half)
        }
        el('unseal').firstChild.nodeValue='轻触封皮，翻开手帐';
      }
    }
    const audio=song==='mp3'&&gift.mp3?new Audio(gift.mp3):null;
    if(audio){audio.volume=.55;audio.loop=true;audio.preload='metadata'}
    const player = audio?{play:()=>audio.play(),stop:()=>{audio.pause();audio.currentTime=0}}:window.Music;
    el('music').hidden = !player?.play || song === 'none';
    function musicState(playing) {
      musicOn = playing;
      const label = playing ? '停止音乐' : '播放音乐';
      const b = el('music');
      b.innerHTML = icon(playing ? 'pause' : 'music') + '<span>' + label + '</span>';
      b.title = label;
      b.setAttribute('aria-label',label);
    }
    let loopTimer=0;
    function stop() {
      clearTimeout(loopTimer);loopTimer=0;
      if (musicOn) player?.stop();
      musicState(false);
    }
    function onend() {
      if (!destroyed && sound && !scene.hidden && !book.hidden) loopTimer=setTimeout(startMusic,1000);
      else musicState(false);
    }
    function startMusic() {
      clearTimeout(loopTimer);loopTimer=0;
      if (!sound || el('music').hidden || destroyed) return;
      musicState(true);
      const instrument = player.catalog?.[song]?.instrument || (song === 'water' ? 'piano' : song === 'chime' ? 'bell' : 'box');
      player.play({song,instrument,volume:.5,onend}).catch(()=>musicState(false));
    }
    musicState(false);
    let sound = true, prefer3D = true, release = () => {};
    el('music').onclick = () => {sound=!musicOn; sound ? startMusic() : stop()};
    const scene=el('scene'), hint=find('.pr-hint');
    const pose=stationery?{pitch:37,yaw:-5}:{pitch:45,yaw:-12};
    if(stationery)scene.setAttribute('aria-label','立体信纸，左右键翻页，上下键调整视角');else if(pages.length>1)scene.setAttribute('aria-label','立体书，左右键翻页，上下键调整视角');
    function popBook(pop,turnFrom=null,flatMode=false) {
      const add=(parent,name)=>{const node=document.createElement('div');node.className='pr-'+name;parent.append(node);return node};
      const img=(parent,src)=>{const im=new Image();im.alt='';im.src=src;parent.append(im);return im};
      const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
      const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
      // A lightly damped hinge. Settle exactly on the stop so the last frame can sleep.
      const spring=t=>{
        if(t<=0)return 0;
        if(t>=1)return 1;
        const v=1-Math.exp(-6.8*t)*(Math.cos(7.1*t)+.958*Math.sin(7.1*t));
        return v+(1-v)*ease((t-.74)/.26)
      };
      const rig=add(scene,'rig');
      const current=pages[active],sheet=current.sheet,hw=sheet?500:800,hh=sheet?750:525;
      const turning=!sheet && turnFrom && !reduced.matches;
      const sheetTurn=sheet&&turnFrom&&!reduced.matches;
      const turnMs=turning?790:0;
      const oldFrame=turnFrom?.page.frame;
      const fx=Math.max(current.frame?.x||0,oldFrame?.x||0);
      const fy=Math.max(current.frame?.y||0,oldFrame?.y||0);
      // A spread carries a transparent border outside the paper. Split only at the
      // spine so that a photo projecting past the fore-edge travels with the sheet.
      function print(leaf,page,side){
        const box=add(leaf,'print'),im=img(box,page.image);
        const x=page.frame?.x||0,y=page.frame?.y||0;
        Object.assign(box.style,{left:(side<0?-x:0)+'px',top:-y+'px',width:800+x+'px',height:1050+2*y+'px'});
        Object.assign(im.style,{left:(side<0?0:-800-x)+'px',width:1600+2*x+'px',height:1050+2*y+'px'});
        return box;
      }
      const halves=sheet?[0]:[-1,1];
      const leaves=halves.map(side=>{
        const leaf=add(rig,'leaf'),base=add(leaf,'page');
        if(sheet){
          img(base,pop.base);
          const paper=add(leaf,'print');img(paper,current.image);
          return {leaf,paper};
        }
        leaf.style.setProperty('--edge',side<0?'270deg':'90deg');
        leaf.style.setProperty('--spine',side<0?'right':'left');
        if(!flatMode)img(base,pop.base).style.left=side<0?'0':'-800px';
        const old=turning && turnFrom.side!==side?print(leaf,turnFrom.page,side):null;
        const paper=print(leaf,current,side);
        return {leaf,paper,old,shadow:add(leaf,'fold-shadow')};
      });
      // Use small textures, one per bend segment, instead of duplicating two full
      // images per segment. Repaint a segment only as its visible face changes.
      const strips=[],under=turning?leaves[turnFrom.side>0?0:1]:null;
      if(turning){
        const n=scene.clientWidth<500?20:30, step=(800+fx)/n;
        for(let i=0;i<n;i++){
          const canvas=document.createElement('canvas');
          canvas.className='pr-strip';
          canvas.width=Math.ceil(step)+2;
          canvas.height=1050+2*fy;
          canvas.style.width=step+2+'px';
          rig.append(canvas);
          strips.push({canvas,step,i});
        }
      }
      const sparse=pop.layers.length<36;
      const tiles=pop.layers.map((i,n)=>{
        const {w,h,type,x,y}=i,side=sheet?0:x<hw?-1:1;
        const c=Math.cos(i.r*rad),s=Math.sin(i.r*rad);
        const pad=type==='title'?3:type==='photo'||type==='note'?32:15;
        const halfW=Math.max(1,w/2-pad),halfH=Math.max(1,h/2-pad);
        // Keep the crease on the paper, including for a rotated card that extends
        // beyond the bottom edge. Its free end can then hang past the binding.
        const foot=Math.min(2*hh-9,y+Math.abs(c)*halfH+Math.abs(s)*halfW),reach=foot-y;
        const card=add(rig,'tile');card.dataset.layer=type;
        card.style.width=w+'px';card.style.height=h+'px';
        const ink=type==='drawing'||type==='text'||(sheet&&type==='title'),seal=type==='deco' && w>h*2.75;
        const shadow=!ink && !seal && (sparse||w*h>65000)?img(card,i.src):null;
        if(shadow)shadow.className='pr-cast';
        const surface=img(card,i.src);bindPart(surface,n);
        // A map fills most of its leaf. Keep it close to the paper so the top
        // edge cannot mask the independent standing headings and row captions.
        const atlas=current.type==='map'?{title:sheet?37:52,scenery:6,photo:14}:null;
        const lift=atlas?.[type]??({title:sheet?30:63,scenery:sheet?35:24,photo:side<0?42:50,cut:60,note:40,
          deco:seal?5:51,text:sheet?32:21,drawing:3})[type]??48;
        const delay=({scenery:0,title:85,photo:180,cut:525,note:705,deco:850,text:880,drawing:905})[type]??745;
        const row=clamp(foot/(2*hh),0,1);
        const start=(turning?turnMs+36:sheetTurn?810:930)+delay+row*190+(side>0?74:0)+(n%4)*28;
        return {type,w,h,x,y,foot,side,reach,halfW,halfH,c,s,card,shadow,surface,ink,seal,lift,start,
          duration:type==='scenery'?1040:type==='deco'?715:900};
      });
      // Original physical intersections constrain the painter order. Independently
      // standing pieces may meet only when tilted; in that case nearer feet occlude
      // farther ones, regardless of insertion order. Never use browser depth sorting.
      function overlaps(a,b){
        const dx=b.x-a.x,dy=b.y-a.y;
        const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.s*b.c-a.c*b.s);
        return Math.abs(dx*a.c+dy*a.s)<a.halfW+b.halfW*c+b.halfH*s &&
          Math.abs(dy*a.c-dx*a.s)<a.halfH+b.halfH*c+b.halfW*s &&
          Math.abs(dx*b.c+dy*b.s)<b.halfW+a.halfW*c+a.halfH*s &&
          Math.abs(dy*b.c-dx*b.s)<b.halfH+a.halfH*c+a.halfW*s;
      }
      // Mount an overlapping cutout on the face beneath it. If it overhangs
      // its support at the bottom it must stay coplanar, not hinge through it.
      const order=[];
      tiles.forEach((t,i)=>{
        if(t.type!=='title'&&t.type!=='scenery'){
          for(let j=i-1;j>=0;j--){
            const b=tiles[j];
            if(b.ink||b.seal||!overlaps(b,t))continue;
            const dx=t.x-b.x,dy=t.y-b.y;
            const inset=(x,y)=>Math.abs(x*b.c+y*b.s)<=b.halfW+3&&Math.abs(y*b.c-x*b.s)<=b.halfH+3;
            if(!inset(dx,dy)&&!inset(dx,t.foot-b.y))continue;
            t.host=b;t.side=b.side;
            t.glued=t.ink||t.seal||t.foot>b.foot||inset(dx,dy);
            if(t.glued)t.lift=0;
            else t.start=Math.max(t.start,b.start+145);
            t.card.dataset.support=b.surface.dataset.part;
            break;
          }
        }
        t.depth=t.host?t.host.depth:t.foot;
        let k=order.length;
        while(k&&order[k-1].depth>t.depth&&!overlaps(order[k-1],t))k--;
        order.splice(k,0,t);
      });
      order.forEach((t,i)=>t.card.style.zIndex=i+1);
      const end=flatMode?turnMs:tiles.reduce((ms,t)=>Math.max(ms,t.start+t.duration),1550);
      let {pitch,yaw}=pose;
      let down=null,frame=0,time=0,dead=false,closing=null,returning=null;
      let sw=scene.clientWidth,sh=scene.clientHeight;
      // Project every rigid paper plane through one camera. Each result is an atomic
      // 2D stacking context in the author's layer order, avoiding browser-dependent
      // 3D depth sorting that can cut holes through photos at shallow viewing angles.
      function paint(){
        const p=turning?ease(time/turnMs):1;
        const bend=Math.sin(p*Math.PI);
        // An atlas is read flat. Move the same camera through the change of
        // angle and paper size when crossing between the journal and its map.
        const fromRaised=turning && turnFrom.page.pop && prefer3D;
        // Start with the sender's exact flat composition. Move the camera
        // continuously from overhead, then raise each hinge on its own beat.
        const lowering=closing?.finish ? 1-ease((time-closing.start)/(sheet&&!closing.final?290:470)) : 1;
        const tilt=lowering*((fromRaised?1-p:0)+(flatMode?0:turning?p:ease((time-(sheetTurn?480:610))/870)));
        const padX=(oldFrame?.x||0)*(1-p)+(current.frame?.x||0)*p;
        const padY=(oldFrame?.y||0)*(1-p)+(current.frame?.y||0)*p;
        const fold=sheet?0:tilt*1.5;
        const view=tilt*pitch;
        const cy=Math.cos(tilt*yaw*rad),sy=Math.sin(tilt*yaw*rad),cp=Math.cos(view*rad),sp=Math.sin(view*rad);
        let minX=-hw*.98,minY=-hh*.63,maxX=hw*.98,maxY=hh*.63;
        function camera(angle) {
          const cf=Math.cos(angle*rad),sf=Math.sin(angle*rad);
          return (x,y,z,p)=>{
            const u=x*cf-z*sf,v=x*sf+z*cf,b=u*sy+y*cy;
            return [u*cy-y*sy,b*cp-v*sp,p-(sp*b+cp*v)/(4600-400*tilt)];
          };
        }
        const eyes=[camera(-fold),camera(fold)];
        // Matrix columns are projected unit vectors and origin. Keep CSS depth a
        // constant zero; perspective still comes from the homogeneous w component.
        function plane(node,eye,w,h,ox,oy,oz,ux,uy,uz,vx,vy,vz,fit=true,padX=0,padY=0){
          const a=eye(ux,uy,uz,0),b=eye(vx,vy,vz,0),o=eye(ox,oy,oz,1);
          if(fit){
            for(let j=0;j<4;j++){
              const x=(j&1)?w+padX:-padX,y=(j&2)?h+padY:-padY;
              const d=o[2]+a[2]*x+b[2]*y;
              const px=(o[0]+a[0]*x+b[0]*y)/d,py=(o[1]+a[1]*x+b[1]*y)/d;
              minX=Math.min(minX,px);maxX=Math.max(maxX,px);
              minY=Math.min(minY,py);maxY=Math.max(maxY,py);
            }
          }
          node.style.transform='matrix3d('+[a[0],a[1],0,a[2],b[0],b[1],0,b[2],0,0,1,0,o[0],o[1],0,o[2]].join(',')+')';
        }
        const reveal=!flatMode && (reduced.matches||time>=(turning?turnMs:870)) && lowering>.16;
        leaves.forEach(({leaf,old,paper,shadow},k)=>{
          if(old)old.hidden=p>=1;
          paper.hidden=reveal || (old && p<1);
          plane(leaf,eyes[k],sheet?1000:800,2*hh,k?0:-hw,-hh,0,1,0,0,0,1,0,true,padX,padY);
          if(sheet)return;
          leaf.style.setProperty('--shade',tilt*.22+fold/105);
          // Side light throws a wide soft shadow while the page is upright.
          const projected=(turnFrom?.side||0)*Math.cos(p*Math.PI)-.42*bend;
          const extent=(k?1:-1)*projected;
          shadow.style.transform='scaleX('+clamp(extent+.34*bend,.12,1)+')';
          shadow.style.opacity=bend*clamp(.58+extent,.19,.8);
        });
        if(p<1){
          const eye=camera(0),side=turnFrom.side,depth=525+fy;
          let x=0,z=0;
          for(const strip of strips){
            const {canvas,step,i}=strip;
            const radius=(i+.5)/strips.length;
            const angle=(fold+(180-2*fold)*p+76*bend*(radius-.4))*rad;
            const dx=side*Math.cos(angle),dz=Math.sin(angle);
            // Project the corners to determine which side faces the camera. Each
            // strip rolls over at a different moment, including at oblique angles.
            const a=eye(x,-depth,z,1),b=eye(x+dx,-depth,z+dz,1),c=eye(x,depth,z,1);
            const front=(b[0]/b[2]-a[0]/a[2])*(c[1]/c[2]-a[1]/a[2])>
              (b[1]/b[2]-a[1]/a[2])*(c[0]/c[2]-a[0]/a[2]);
            const dir=front?1:-1,back=dir!==side;
            const src=back?current:turnFrom.page;
            const im=(back?under.paper:under.old).firstChild;
            if(strip.src!==src && im.complete && im.naturalWidth){
              const ctx=canvas.getContext('2d'),pad=src.frame?.x||0,border=src.frame?.y||0;
              const offset=800+pad+(front?i*step:-(i+1)*step)-1;
              ctx.clearRect(0,0,canvas.width,canvas.height);
              ctx.setTransform(canvas.width/(step+2),0,0,1,0,0);
              ctx.drawImage(im,0,0,im.naturalWidth,im.naturalHeight,-offset,fy-border,1600+2*pad,1050+2*border);
              strip.src=src;
            }
            const start=front?-1:step+1;
            plane(canvas,eye,step+2,depth*2,x+start*dx,-depth,z+start*dz,dir*dx,0,dir*dz,0,1,0,tilt>0);
            const light=.12*Math.cos(angle*2-.8)-(back ? .07 : .01);
            canvas.style.filter='brightness('+(1+bend*light)+')';
            x+=dx*step;z+=dz*step;
          }
        }else{
          for(const strip of strips)strip.canvas.remove();
          strips.length=0;
        }
        let settle=1;
        if(closing)settle=1-ease((time-closing.start)/255);
        else if(returning){
          const progress=reduced.matches?1:ease((time-returning.start)/210);
          settle=1-returning.distance*(1-progress);
          if(progress>=1)returning=null;
        }
        for(const t of tiles){
          const {host,w,h,c,s,side,foot}=t;
          const f=spring((time-t.start)/t.duration)*settle;
          const hinge=host?host.angle:0;
          const angle=t.angle=Math.min(72,hinge+Math.max(0,t.lift-hinge)*f);
          const ca=t.cosine=Math.cos(angle*rad),sa=t.sine=Math.sin(angle*rad);
          const dz=host?host.foot-foot:0;
          const shift=t.type!=='title'?0:current.type==='map'?(sheet?-14:-52):sheet?-clamp(9*(pitch-35),0,180):-178;
          const py=t.py=host?host.py-dz*host.cosine:foot-hh+shift*clamp(f,0,1);
          const pz=t.pz=host?host.pz+dz*host.sine:0;
          const left=t.x-hw-w*c/2+h*s/2,top=-t.reach-w*s/2-h*c/2;
          const eye=eyes[side<=0?0:1];
          t.card.hidden=!reveal;
          if(!reveal)continue;
          plane(t.surface,eye,w,h,left,py+top*ca,pz-top*sa,c,s*ca,-s*sa,-s,c*ca,-c*sa);
          if(t.shadow){
            const relative=(angle-hinge)*rad;
            const stretch=Math.cos(relative)+.12*Math.sin(relative),skew=-.35*Math.sin(relative);
            const sy=stretch*(host?host.cosine:1),sz=-stretch*(host?host.sine:0);
            t.shadow.style.opacity=t.glued?0:.055+.19*Math.sin(relative);
            plane(t.shadow,eye,w,h,left+top*skew,py+top*sy,pz+top*sz,c+s*skew,s*sy,s*sz,-s+c*skew,c*sy,c*sz,false);
          }
        }
        // Keep the camera steady as the edges of individual cutouts appear.
        const flatScale=Math.min(sw/(2*hw+2*padX),sh/(2*hh+2*padY));
        const scale=(1-tilt)*flatScale+tilt*Math.min(sw/(maxX-minX+(sheet?36:78)),sh/(maxY-minY+(sheet?60:100)));
        rig.style.transform='translate('+(-tilt*scale*(minX+maxX)/2)+'px,'+(-tilt*scale*(minY+maxY+22)/2)+'px) scale('+scale+')';
      }
      if(sheetTurn)flipSheet(scene,current,turnFrom);
      const begin=performance.now();
      function tick(now){
        if(dead)return;
        frame=0;
        time=reduced.matches?end:Math.max(0,now-begin);
        if(closing && (reduced.matches||time>=closing.stop)){closing.done();return}
        if(flatMode && time>=turnMs){presentation();return}
        paint();
        if(time<end || closing || returning)frame=requestAnimationFrame(tick);
      }
      tick(begin);
      const resize=new ResizeObserver(()=>{sw=scene.clientWidth;sh=scene.clientHeight;paint()});resize.observe(scene);
      scene.onpointerdown=e=>{
        if(e.button!==0||down)return;
        scene.setPointerCapture(e.pointerId);const picked=e.target.dataset.part;
        const pos=(e.clientX-scene.getBoundingClientRect().left)/sw;
        down={picked,x:e.clientX,y:e.clientY,pitch,yaw,id:e.pointerId,edge:(packageArt||pages.length>1)&&(flatMode||pos<.24||pos>.76)};
      };
      scene.onpointermove=e=>{
        if(e.pointerId!==down?.id||down.edge||flatMode)return;
        pose.yaw=yaw=clamp(down.yaw+(e.clientX-down.x)/sw*92,sheet?-26:-34,sheet?26:34);
        pose.pitch=pitch=clamp(down.pitch+(e.clientY-down.y)/sh*56,sheet?12:31,66);
        paint();
      };
      scene.onpointerup=e=>{
        if(e.pointerId!==down?.id)return;
        const dx=e.clientX-down.x,dy=e.clientY-down.y,edge=down.edge;
        const picked=down.picked;down=null;
        if(Math.hypot(dx,dy)<7&&picked!=null)view('part',Number(picked));
        else if(sheet&&Math.hypot(dx,dy)<7)view('spread',active);
        else if(edge && Math.abs(dx)>32 && Math.abs(dx)>1.25*Math.abs(dy))turn(dx<0?1:-1);
      };
      scene.onlostpointercapture=scene.onpointercancel=()=>{down=null};
      scene.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
        if(flatMode || ((packageArt||pages.length>1) && ['ArrowLeft','ArrowRight'].includes(e.key)))return;
        e.preventDefault();e.stopPropagation();
        pose.yaw=yaw=clamp(yaw+(e.key==='ArrowLeft'?-5:e.key==='ArrowRight'?5:0),-34,34);
        pose.pitch=pitch=clamp(pitch+(e.key==='ArrowUp'?-5:e.key==='ArrowDown'?5:0),sheet?12:31,66);
        paint();
      };
      function dispose(){
        dead=true;cancelAnimationFrame(frame);resize.disconnect();
        scene.onpointerdown=scene.onpointermove=scene.onpointerup=scene.onlostpointercapture=scene.onpointercancel=scene.onkeydown=null;
        scene.replaceChildren();
      }
      // Fold attachments back onto their original page before lifting the sheet.
      // Repeated taps change the destination, never start overlapping curls.
      dispose.lower=(done,finish=false)=>{
        if(closing)return;
        const start=performance.now()-begin;
        const stop=Math.max(turnMs,start+(flatMode?0:finish?470:sheet?290:255));
        closing={start,stop,done,finish:finish||sheet,final:finish};
        if(!frame)frame=requestAnimationFrame(tick);
      };
      dispose.resume=()=>{
        if(!closing)return;
        returning={start:time,distance:ease((time-closing.start)/255)};
        closing=null;
      };
      return dispose;
    }
    let target=0;
    const nextIcon=el('next').firstElementChild?.cloneNode(true);
    function navigation(index){
      target=index;
      el('prev').disabled = index === 0;
      const last=index===pages.length-1,finish=(bound||letter)&&last;
      const label=letter?'合上书信':'合上手帐';
      el('next').disabled=last&&!finish;
      el('next').classList.toggle('pr-finish',finish);
      el('next').replaceChildren(finish?label:nextIcon?.cloneNode(true)||'›');
      el('next').setAttribute('aria-label',finish?label:'下一页');
    }
    function bindPart(node,n){
      node.dataset.part=n;node.tabIndex=0;node.setAttribute('role','button');node.setAttribute('aria-label','放大第 '+(n+1)+' 个元素');
      node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();view('part',n)}}
    }
    function pageLayers(page,raised,turnFrom){
      const parent=el('zoom'),sheet=page.sheet;
      parent.querySelectorAll('.pr-stack,.pr-outgoing').forEach(v=>v.remove());
      cover.getAnimations().forEach(a=>a.cancel());
      const stack=document.createElement('span');stack.className='pr-stack';
      const pop=page.pop;
      cover.src=page.image;
      const frame=page.frame||{x:0,y:0},W=(sheet?1000:1600)+2*frame.x,H=(sheet?1500:1050)+2*frame.y;
      if(pop&&!raised){
       pop.layers.forEach((v,n)=>{
        const part=new Image();part.alt='';part.src=v.src;part.className='pr-part';
        bindPart(part,n);
        Object.assign(part.style,{width:100*v.w/W+'%',height:100*v.h/H+'%',left:100*(frame.x+v.x-v.w/2)/W+'%',top:100*(frame.y+v.y-v.h/2)/H+'%',opacity:'0'});
        part.style.setProperty('--angle',v.r+'deg');
        stack.append(part)
       });
       parent.append(stack)
      }
      if(!sheet||raised||!turnFrom||reduced.matches||book.hidden)return;
      flipSheet(parent,page,turnFrom);
    }
    function flipSheet(parent,page,turnFrom){
      const back=turnFrom.side<0,leaf=new Image();
      leaf.src=back?page.image:turnFrom.page.image;leaf.alt='';leaf.className='pr-outgoing';
      if(back){const old=new Image();old.src=turnFrom.page.image;old.alt='';old.className='pr-outgoing';parent.append(old)}
      parent.append(leaf);
      const fx=leaf.animate([{transform:'rotateY(0deg)',opacity:1},{transform:'rotateY(-67deg) skewY(-2deg)',opacity:.98,offset:.63},{transform:'rotateY(-110deg)',opacity:0}],{duration:490,easing:'ease-in-out',direction:back?'reverse':'normal',fill:'both'});
      fx.onfinish=()=>{if(leaf.isConnected)parent.querySelectorAll('.pr-outgoing').forEach(v=>v.remove())}
    }
    function presentation(play=false,turnFrom=null) {
      const reading=[scene,el('zoom')].includes(document.activeElement);
      release();release=()=>{};
      navigation(active);
      const pop=pages[active].pop, raised=!!pop && prefer3D;
      const curling=!stationery&&!raised && !!turnFrom && !book.hidden && !reduced.matches;
      if(!raised && loopTimer)stop();
      find('.pr-view').hidden=!pop;
      hint.hidden=!raised && pages.length<2;
      if(pages.length>1)hint.textContent=raised?'从书边横滑翻页，拖动中间改变视角':'左右滑动翻页，轻触查看细节';
      if(bound&&active===pages.length-1){hint.hidden=false;hint.textContent='再翻一页，合上手帐'}
      if(stationery){
        const last=active===pages.length-1;
        hint.hidden=false;
        hint.textContent=raised?'拖动中间改变视角，沿纸边横滑'+(last?'合上书信':'翻页'):last?'再翻一页，合上书信':'左右滑动翻阅信纸';
        el('zoom').setAttribute('aria-label',raised?'立体信纸，拖动或用上下键调整视角，左右键翻页，轻触放大':'放大信纸');
        scene.classList.toggle('pr-sheet',!!pages[active].sheet);
        for(const key of ['enlarge','back']){
          const label=key==='enlarge'?'放大信纸':'返回信纸';
          el(key).title=label;el(key).setAttribute('aria-label',label);
        }
      }
      el('zoom').classList.toggle('pr-stationery',!!pages[active].sheet);
      scene.classList.toggle('pr-flat-turn',curling);
      scene.classList.toggle('pr-framed',!!pages[active].frame);
      el('zoom').classList.toggle('pr-framed',!!pages[active].frame);
      scene.hidden=!(raised||curling);el('zoom').hidden=!scene.hidden;pageLayers(pages[active],raised,turnFrom);
      if(reading && !book.hidden)(scene.hidden?el('zoom'):scene).focus({preventScroll:true});
      el('pop').setAttribute('aria-pressed',String(raised));
      el('flat').setAttribute('aria-pressed',String(!raised));
      el('replay').title=raised?(stationery?'重播立体信纸':'重播立体手帐'):'重新拆开';
      el('replay').setAttribute('aria-label',el('replay').title);
      if(raised && !book.hidden)release=popBook(pop,turnFrom);
      if(curling)release=popBook({layers:[]},turnFrom,true);
      if(play && sound && !musicOn && !book.hidden)startMusic();
    }
    el('pop').onclick=()=>{prefer3D=true;presentation(true)};
    el('flat').onclick=()=>{prefer3D=false;presentation()};

    const count = (i,n) => String(i+1).padStart(2,'0') + ' / ' + String(n).padStart(2,'0');
    function showPage(index) {
      const page = pages[index];
      if (!page) return;
      const turnFrom=index!==active && !dialog.open?{page:pages[active],side:index>active?1:-1}:null;
      active = index;
      find('.pr-b-title').textContent=page.type==='map'?'足迹地图':title;
      presentation(!dialog.open,turnFrom);
      cover.alt = title + ' · 第 ' + (active + 1) + ' 页';
      el('number').textContent = count(index,pages.length);
      el('number').parentElement.hidden = pages.length === 1&&!packageArt;
    }
    showPage(0);
    el('prev').onclick = () => turn(-1);
    el('next').onclick = () => turn(1);
    // Measure the actual reading surface, including small screens and pages
    // with transparent bleed. The last packaging frame matches the flat print.
    function fitPackage(){
      if(!packageArt)return;
      const pack=el('open'),surface=scene.hidden?el('zoom'):scene;
      book.classList.add('pr-measure');
      const hidden=book.hidden;book.hidden=false;
      const frame=pages[active].frame;
      const w=surface.clientWidth,h=surface.clientHeight;
      const width=scene.hidden||stationery?w:Math.min(w,h*(frame?1840/1250:1600/1050));
      const source=pack.clientWidth*(letter ? .36 : frame ? 2.3 : 2);
      front.style.setProperty('--destScale',width/source);
      front.style.setProperty('--destY',(surface.offsetTop+h/2-pack.offsetTop-pack.offsetHeight/2)+'px');
      front.style.setProperty('--exitY',(root.clientHeight+pack.offsetHeight*.66)+'px');
      book.hidden=hidden;book.classList.remove('pr-measure');
    }
    function closeBook(){
      if(timer||destroyed||book.hidden)return;
      stop();release();release=()=>{};
      if(letter)find('.pr-slip').src=pages[active].image;
      front.classList.remove('pr-opening');
      front.hidden=false;root.scrollTop=0;
      fitPackage();
      book.hidden=true;front.classList.add('pr-closing');
      timer=setTimeout(()=>{
        timer=0;front.classList.remove('pr-closing');showPage(0);
        if(letter){find('.pr-slip').src=pages[0].image;resetSheetView()}
        el('unseal').firstChild.nodeValue=letter?'再次拆开书信':'再次翻开手帐';el('open').focus({preventScroll:true})
      },reduced.matches?0:letter?1540:1040)
    }
    // Keep the hard cover rigid. The flyleaf flexes as a continuous curve
    // around the spine, with the left print on its reverse. The right print
    // is already underneath, so it emerges at the rolling edge of the paper.
    let endCurl=()=>{};
    function curlFlyleaf(pack){
      if(reduced.matches)return;
      const first=pages[0],ink=pack.querySelector('.pr-inlay');
      const paper=new Image();
      if(first.pop?.base)paper.src=first.pop.base;
      const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
      if(!c)return;
      const scale=Math.max(.2,Math.min(1,pack.clientWidth*Math.min(window.devicePixelRatio||1,2)/800));
      canvas.width=Math.ceil(1840*scale);canvas.height=Math.ceil(1575*scale);
      canvas.className='pr-flyleaf';canvas.setAttribute('aria-hidden','true');
      c.setTransform(canvas.width/1840,0,0,canvas.height/1575,canvas.width/2,canvas.height/2);
      pack.classList.add('pr-fanning');pack.append(canvas);ink.style.opacity='0';
      const begin=performance.now(),px=first.frame?.x||0,py=first.frame?.y||0;
      let raf=0,ready=false;
      endCurl=()=>{
        cancelAnimationFrame(raf);canvas.remove();canvas.width=1;
        pack.classList.remove('pr-fanning');ink.style.opacity='';
        endCurl=()=>{};
      };
      function render(now){
        const t=Math.max(0,(now-begin-420)/1120);
        if(t>=1||reduced.matches){endCurl();return}
        if(t===0){
          // Leave the stationary stock alone while the hard cover opens.
          if(!ready&&paper.naturalWidth){
            ready=true;
            c.drawImage(paper,paper.naturalWidth/2,0,paper.naturalWidth/2,paper.naturalHeight,0,-525,800,1050);
          }
          raf=requestAnimationFrame(render);return;
        }
        // Ease in the print's bleed when the cover clears the spine.
        ink.style.opacity=String(Math.min(1,t*7));
        c.clearRect(-920,-788,1840,1576);
        const p=t*t*(3-2*t),bend=Math.sin(p*Math.PI);
        for(const sign of [-1,1]){
          const edge=sign*800,shadow=c.createLinearGradient(0,0,edge,0);
          const strength=bend*(.2+.12*sign*Math.cos(p*Math.PI));
          shadow.addColorStop(0,'rgba(53,33,12,'+strength+')');shadow.addColorStop(1,'rgba(53,33,12,0)');
          c.fillStyle=shadow;c.fillRect(0,-525,edge,1050);
        }
        // Integrate unit tangents so the arclength stays constant. Project
        // each narrow strip independently, switching faces at the silhouette.
        let x=0,z=0;
        const step=12.5;
        for(let u=0;u<800+px;u+=step){
          const w=Math.min(step,800+px-u),r=Math.min(1,(u+w/2)/800);
          const angle=Math.PI*p+1.38*bend*(r-.43);
          const x1=x+w*Math.cos(angle),z1=z+w*Math.sin(angle);
          const x0p=x/(1-z/5100),x1p=x1/(1-z1/5100),back=x1p<x0p;
          const im=back?ink:paper,edge=back?px:0,height=back?1050+2*py:1050;
          const depth=(z+z1)/2,k=1/(1-depth/5100);
          const left=Math.min(x0p,x1p),top=-k*height/2-depth*.044;
          const dw=Math.abs(x1p-x0p)+.65/scale;
          if(back||u<800){
            if(im.naturalWidth){
              const sx=back?800+edge-u-w:800+u,ratio=im.naturalWidth/(1600+2*edge);
              c.drawImage(im,sx*ratio,0,w*ratio,im.naturalHeight,left,top,dw,height*k);
            }else{
              c.fillStyle='#fbf3df';c.fillRect(left,top,dw,height*k);
            }
            if(u<800){
              const light=bend*(.045+.085*Math.cos(2*angle-.55));
              c.fillStyle=light>0?'rgba(255,249,221,'+light+')':'rgba(61,36,14,'+(-light)+')';
              c.fillRect(left,-k*525-depth*.044,dw,1050*k);
            }
          }
          x=x1;z=z1;
        }
        raf=requestAnimationFrame(render);
      }
      render(begin);
    }
    function unseal() {
      if (timer || destroyed) return;
      fitPackage();
      front.classList.add('pr-opening');
      if(bound)curlFlyleaf(el('open'));
      if(sound)startMusic();
      timer = setTimeout(()=>{
        timer=0;
        endCurl();front.hidden = true;
        book.hidden = false;
        presentation();
        root.scrollTop = 0;
        (scene.hidden?el('zoom'):scene).focus({preventScroll:true});
      },reduced.matches ? 0 : bound?1960:letter?2260:1000);
    }
    el('open').onclick = el('unseal').onclick = unseal;
    el('replay').onclick = () => {
      if(stationery)resetSheetView();
      if(pages[active].pop&&prefer3D){presentation(true);return}
      stop();
      book.hidden = true;
      showPage(0);
      front.classList.remove('pr-opening');
      front.hidden = false;
      root.scrollTop = 0;
      el('open').focus({preventScroll:true});
    };
    function zoom(inward,anchor,reading=false) {
      enlarged = inward;
      const w = pane.clientWidth, h = pane.clientHeight;
      const border=mode==='spread' && pages[focusIndex]?.frame;
      const iw = mode==='spread' ? (stationery?1000:1600)+2*(border?.x||0) : photo.naturalWidth || 1600;
      const ih = mode==='spread' ? (stationery?1500:1050)+2*(border?.y||0) : photo.naturalHeight || 1050;
      const factor = Math.min(w/iw,h/ih);
      const fitW = iw*factor, fitH = ih*factor;
      const rect = pane.getBoundingClientRect();
      const x = anchor ? Math.min(1,Math.max(0,(anchor.clientX-rect.left-w/2)/fitW+.5)) : .5;
      const y = anchor ? Math.min(1,Math.max(0,(anchor.clientY-rect.top-h/2)/fitH+.5)) : .5;
      slide.classList.toggle('pr-large',inward);
      const amount = reading ? 2 : 2.4;
      slide.style.width = inward ? Math.round(fitW*amount) + 'px' : '';
      slide.style.height = inward ? Math.round(fitH*amount) + 'px' : '';
      pane.scrollLeft = inward && !reading ? slide.offsetWidth*x-w/2 : 0;
      pane.scrollTop = inward ? slide.offsetHeight*y-h/2 : 0;
      const verb = inward ? '缩小' : '放大';
      el('magnify').innerHTML = icon(inward ? 'minus' : 'zoom');
      el('magnify').setAttribute('aria-label',verb);
      slide.setAttribute('aria-label',verb);
    }
    function view(kind,index) {
      if(target!==active){release.resume?.();navigation(active)}
      const letter = kind === 'letter', page = kind === 'spread';
      const items=page?pages:kind==='part'?(pages[active].pop?.layers||[]).map(i=>({image:i.src})):pages[active].photos;
      if (!letter && !items[index]) return;
      mode = kind;
      focusIndex = index;
      slide.hidden = el('magnify').hidden = letter;
      find('.pr-letter').hidden = !letter;
      find('.pr-dialog-bottom').hidden = letter;
      find('.pr-sub').textContent = letter ? '给你的信' : page ? (stationery?'信纸':'手帐') : kind==='part'?'元素详情':'照片';
      if (!dialog.open) dialog.showModal();
      pane.scrollTop = pane.scrollLeft = 0;
      if (letter) return;
      enlarged = false;
      photo.onload = () => {if (dialog.open && mode!=='letter' && !enlarged) zoom(false)};
      photo.src = items[index].image;
      photo.alt = items[index].caption || (page ? '第 ' + (index+1) + ' 页' : '第 ' + (index+1) + ' 张照片');
      find('.pr-caption').textContent = items[index].caption || '';
      find('.pr-caption').hidden = !items[index].caption;
      el('counter').textContent = count(index,items.length);
      el('counter').parentElement.hidden = items.length === 1;
      el('earlier').disabled = index===0;
      el('later').disabled = index===items.length-1;
      // On a narrow phone, opening the spread shows the left page at reading size.
      const reading = page && pane.clientWidth<600 && pane.clientHeight>pane.clientWidth;
      zoom(reading,null,reading);
      if (page && index !== active) showPage(index);
    }
    el('letter').onclick = () => view('letter',0);
    el('enlarge').onclick = () => view('spread',active);
    const spreadButton=el('zoom');
    let dragStart=null,dragged=false,partDown=null;
    function resetSheetView(){pose.pitch=37;pose.yaw=-5}
    spreadButton.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      dragged=false;partDown=e.target.dataset.part;
      if((pages.length<2&&!packageArt)||e.pointerType==='touch')return;
      dragStart={id:e.pointerId,x:e.clientX,y:e.clientY};
      spreadButton.setPointerCapture(e.pointerId);
    };
    spreadButton.onpointerup=e=>{
      if(dragStart?.id!==e.pointerId)return;
      const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;
      dragStart=null;dragged=Math.hypot(dx,dy)>8;
      if(Math.abs(dx)>32&&Math.abs(dx)>1.25*Math.abs(dy))turn(dx<0?1:-1);
    };
    spreadButton.onpointercancel=spreadButton.onlostpointercapture=()=>{dragStart=null};
    spreadButton.onclick=e=>{
      if(dragged&&e.detail)return;
      const id=e.target.dataset.part??(e.detail?partDown:null);partDown=null;if(id!=null)view('part',Number(id));
      else view('spread',active)
    };
    el('back').onclick = () => dialog.close();
    el('earlier').onclick = () => view(mode,focusIndex-1);
    el('later').onclick = () => view(mode,focusIndex+1);
    el('magnify').onclick = () => zoom(!enlarged);
    let pan = null, moved = false;
    slide.onpointerdown = e => {
      moved = false;
      if (!enlarged || e.pointerType!=='mouse' || e.button!==0) return;
      pan={x:e.clientX,y:e.clientY,left:pane.scrollLeft,top:pane.scrollTop};
      slide.setPointerCapture(e.pointerId);
    };
    slide.onpointermove = e => {
      if (!pan) return;
      const dx = pan.x-e.clientX, dy = pan.y-e.clientY;
      if (!moved && Math.hypot(dx,dy)<4) return;
      moved=true;
      slide.classList.add('pr-panning');
      pane.scrollLeft=pan.left+dx;
      pane.scrollTop=pan.top+dy;
    };
    slide.onpointerup = slide.onlostpointercapture = slide.onpointercancel = () => {
      pan=null;
      slide.classList.remove('pr-panning');
    };
    slide.onclick = e => {
      if (!moved || !e.detail) zoom(!enlarged,e.detail ? e : undefined);
      moved=false;
    };
    dialog.onclose = () => {mode=''; enlarged=false};
    function turn(direction) {
      if (dialog.open) {
        if (mode !== 'letter' && !enlarged) view(mode,focusIndex+direction);
      } else if(timer){
        return;
      } else if(!book.hidden&&packageArt&&direction===1&&active===pages.length-1&&target===active){
        if(!reduced.matches&&release.lower)release.lower(closeBook,true);
        else closeBook()
      } else if (!book.hidden && pages[target+direction]) {
        navigation(target+direction);
        if(target===active)release.resume?.();
        else if(!reduced.matches && release.lower)release.lower(()=>showPage(target));
        else showPage(target);
      }
    }
    function swipe(node) {
      let origin = null;
      node.addEventListener('touchstart',e=>{
        // Raised sheets already use pointer capture for both mouse and touch.
        origin = e.touches.length===1 ? e.touches[0] : null;
      },{passive:true});
      node.addEventListener('touchend',e=>{
        if (!origin || enlarged) return;
        const t = e.changedTouches[0], x=t.clientX-origin.clientX, y=t.clientY-origin.clientY;
        if (Math.abs(x)>48 && Math.abs(x)>Math.abs(y)*1.4) {
          if (e.cancelable) e.preventDefault();
          turn(x<0 ? 1 : -1);
        }
        origin=null;
      },{passive:false});
    }
    swipe(el('zoom'));swipe(slide);
    root.addEventListener('keydown',e=>{
      if (e.key==='Escape' && dialog.open) {
        e.stopPropagation();e.preventDefault();dialog.close();
      } else if (['ArrowLeft','ArrowRight'].includes(e.key) && !book.hidden && !enlarged && mode !== 'letter') {
        e.preventDefault();e.stopPropagation();turn(e.key==='ArrowLeft' ? -1 : 1);
      }
    });
    host.replaceChildren(root);
    window.addEventListener('pagehide',stop);
    if(direct){if(packageArt)unseal();else{front.hidden=true;book.hidden=false;presentation(true)}}
    return () => {
      destroyed = true;endCurl();
      release();
      window.removeEventListener('pagehide',stop);
      clearTimeout(timer);
      if (dialog.open) dialog.close();
      stop();
      root.remove();
    };
  }

  function html(payload) {
    const data = giftData(payload);
    if (!data.pages.length) throw new Error('请先添加一页内容');
    // The JSON block is inert, and must not contain any literal HTML tag opener.
    const json = JSON.stringify(data).replace(/</g,'\\u003c');
    return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#eee7d8">
<title>拾光画匣 · 一份礼物</title>
<style>html,body,#parcel{margin:0;width:100%;height:100%;background:#eee7d8}body{height:100dvh;color:#243e35}#parcel>p{margin:auto;padding:15vh 20px;text-align:center}</style>
</head><body><div id="parcel"><p>收到了一份礼物，请用浏览器打开这个文件。</p></div>
<script type="application/json" id="gift-data">${json}<\/script>
<script>
(function(){
  const data=JSON.parse(document.getElementById('gift-data').textContent);
  document.title=data.title+' · 拾光画匣';
  (${reader.toString()})(document.getElementById('parcel'),data);
})();
<\/script></body></html>`;
  }
  window.Parcel = {giftData,mount:(host,payload,direct=false)=>reader(host,giftData(payload),direct),html};
})();
