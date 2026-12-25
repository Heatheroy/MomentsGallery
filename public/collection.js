/* The original paper shapes and scenes are rendered by pack-index.js. */
(()=>{
'use strict';
window.FESTIVAL_LICENSE='拾光画匣 · 演示插画、贴纸、印章与装帧均由本地绘图程序绘制。演示美术素材保留著作权，未另行授予独立素材再分发许可。';
window.FESTIVAL=[];window.CRAYON=[];window.MUSEUM=[];window.KAWAII=[];
window.DemoScenes={sea:'海风来信',xmas:'雪夜邮局',star:'月光海岸',lily:'睡莲池',wave:'晨风帆影',silk:'紫霞飞燕',ink:'溪山',cut:'丹霞山居',crayon:'杏色黄昏',pixel:'绿野湖畔'};
window.COVER_ART=['pixel','lily','crayon','wave','sea','ink','silk','star'].map(id=>({
 id,title:DemoScenes[id],artist:'拾光画匣',credit:'演示插画',src:MEDIA[id]
}));
// album.panels() registers the eight PaperBits and twelve sprite cells first.
window.ORIGINAL_STICKERS=[
 '纪念票根','纪念邮戳','海景邮票','回形针','纸胶带','格纹胶带','手绘爱心','星光',
 '热咖啡','帆船','树枝','小木屋','波斯菊','睡莲','飞燕','柿子','点点胶带','信封','粉色标签','红星',
 ...Object.values(DemoScenes)
].map((name,i)=>({id:'old'+i,name,style:i<8?'旅行纸品':i<20?'四季纸贴':'风景插画',keywords:name+' 旅行 纸品 手绘'}))
})();
