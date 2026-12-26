[![MomentsGallery · 拾光画匣，可以亲手翻开的手帐和书信](docs/cover.jpg)](https://gift.my-ai-tutor.xyz/studio)

<h1 align="center">MomentsGallery · 拾光画匣</h1>

<p align="center">
  把一张照片、一句想说的话，做成一份能拆开、能翻页的礼物。<br/>
  <em>Make a pop-up journal or a handwritten letter. Send it as a link, a QR code, or a single HTML file.</em>
</p>

<p align="center">
  <a href="https://gift.my-ai-tutor.xyz/studio"><strong>在线制作 ↗</strong></a>　·　
  <a href="#quick-start">本地运行</a>　·　
  <a href="docs/hosting.md">自托管</a>　·　
  <a href="ASSETS.md">素材与授权</a>
</p>

**[1.2.0 更新记录](CHANGELOG.md)**　上传照片只会放入照片。手帐开场使用柔性扉页，足迹按手帐或信纸自动分页。在线版保留 12 套新年模板。开源版提供同一套专辑加载与编辑功能，配有四套演示模板。

## 收到礼物时

| 海边的那一天　·　手帐 | 花开时见　·　书信 |
| :---: | :---: |
| [![打开手帐，等待纸页上的插画立起，然后转动视角](docs/book.webp)](docs/book.webp) | [![拆开花园信封，抽出信纸，花纹和贴纸从纸面立起](docs/letter.webp)](docs/letter.webp) |

两段动图和页首图均来自[正式网站](https://gift.my-ai-tutor.xyz/studio)的日常模板。打开「我的画匣 → 从模板新建作品」，在日常专辑中就能找到这两份作品。

左右拖动纸页中央可以转动视角，轻触贴纸可以看细节。多页作品沿纸边横滑翻页，在末页向左滑合上。视角太低、文字挤在一起时，向上拖动纸页中央或切回平铺。

**第一次体验**　打开 [工作台](https://gift.my-ai-tutor.xyz/studio)，从「我的画匣 → 从模板新建作品」挑一封信，改掉第一行字，点「收礼预览」。不登录也可以试做。

## 把记忆拼成一页

- **剪一张贴纸**　照片可以手动圈选，也可以在浏览器里识别人像。将贴纸叠在照片上，它会跟着照片一起立起。
- **写一封信**　从 32 种字色里挑一支合适的墨色，调整字号，添一张便签。文字、纸色和画笔分开设置。
- **给旅程留个记号**　给照片写下城市和故事。勾选足迹地图后，全部已定位的照片在同一张总图上编号。手帐首跨页右侧放 4 张，后续每侧最多 4 张。书信首张上方是地图，下方最多 2 张照片，续页每张最多 4 张。只有文字的记录也保留，不虚构位置。
- **装好再寄出**　不同专辑的素材可以自由混搭。选书皮、信纸、信封和火漆，也可以附上自己的 MP3。

| 送礼方式 | 适合什么场景 | 收件人怎样打开 |
| --- | --- | --- |
| 分享链接或二维码 | 想让对方马上打开，也希望能撤回 | 浏览器打开或扫码。链接有效期 7 天，二维码指向同一份礼物 |
| 离线互动礼物 | 保存纪念，或在没有网络时阅读 | 下载一个 HTML 文件，交给对方用浏览器打开。已送出的文件无法远程撤回 |

完整链接和二维码都能打开礼物，请只分享给收件人。撤回会阻止后续读取，无法收回已下载或保存的副本。

<a id="quick-start"></a>

## 本地运行 · Quick start

使用 **Node.js 24** 和 npm。在终端执行以下命令。

```sh
git clone https://github.com/Heatheroy/MomentsGallery.git
cd MomentsGallery
npm ci
npm start
```

打开 [http://127.0.0.1:18732/studio](http://127.0.0.1:18732/studio)。默认只监听本机，无需账号或密钥。想让另一部手机扫码访问，请先按[部署指南](docs/hosting.md)配置自己的 HTTPS 地址。

<details open>
<summary><strong>在线编辑器实拍</strong>　海边的那一天</summary>

![网站内置的海边手帐，展示双页拼贴和可替换的照片](docs/demo.jpg)

开源版保留编辑、立体阅读、四套模板、二维码和离线导出。演示插画由 Canvas 在本地绘制，默认使用系统字体，可导入自己的录音。在线版使用独立的正式插画库、字体和配乐，仓库只收录这些内容的合成展示画面。
</details>

## 扩展你的画匣

[扩展指南](docs/editions.md) 介绍如何接入自己的插画、专辑、标题纸和字体。选用最新专辑后，旧专辑的包装会自动移到「过往专辑」。贴纸和便签可以在不同作品中混搭。模板只在主动新建时套用。

## 从哪里读代码

| 想了解的部分 | 入口 |
| --- | --- |
| 专辑顺序、模板装配、标题纸和便签 | [edition.js](public/edition.js) · [装帧](public/wrapping.js) · [素材接入](tools/edition.cjs) |
| 模板、选中、拖动、撤销与本地草稿 | [album.js](public/album.js) · [albumio.js](public/albumio.js) |
| 如何将作品拆成纸面、照片和独立图层 | [journal.js](public/journal.js) · [paperbits.js](public/paperbits.js) |
| 一本平铺手帐如何立起、遮挡、翻页 | [parcel.js](public/parcel.js) 中的 <code>popBook</code> |
| 送礼、二维码、收礼与撤回 | [sender.js](public/sender.js) · [receive.js](public/receive.js) · [gift API](server/app/api/gift/route.ts) |
| 可选的邮箱账号、云备份与收藏 | [accounts.js](public/accounts.js) · [身份校验](server/lib/identity.ts) · [本机存储](server/storage.mjs) |

修改代码后重启 `npm start` 重新打包。运行 `npm test` 会启动独立的临时服务，检查访客分享、撤回、账号隔离、备份版本冲突、收藏和重启恢复。测试使用模拟身份，不需要访问真实邮箱。

欢迎提交改进。报告显示问题时，请附上设备、浏览器版本、重现步骤和用内置模板制作的例子。请勿在公开 Issue 中粘贴私人礼物链接、二维码或登录信息。

## 授权 · License

项目代码采用 [MIT](LICENSE) 许可。拾光画匣的品牌、插画、演示美术、模板设计和展示影像保留权利。准备替换素材或发布自己的版本时，请先看 [素材范围与第三方说明](ASSETS.md)。
