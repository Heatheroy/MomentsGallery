# 给画匣增加自己的专辑

直接运行 `npm ci && npm start` 即可体验四套示例模板。扩展素材时请自备有权发布的文件。素材目录 `web/` 由工具生成，默认不进入 Git。不要把草稿、密钥或后台配置放进 `public/`、`web/` 或素材清单。

## 安装一个贴纸包

先在仓库外创建 `postcards/`，放入许可证 `LICENSE.md`、带透明边缘的 `stickers/shell.png` 和下面的 `pack.json`。图片实际像素要和清单一致。

```json
{
  "schemaVersion": 1, "packId": "postcards", "version": "1.0.0",
  "name": "海岸拾遗", "author": "Your studio", "license": "See LICENSE.md",
  "assets": [{
    "id": "postcards:shell", "type": "sticker", "file": "stickers/shell.png",
    "width": 512, "height": 512, "name": "小贝壳", "category": "旅行",
    "subject": "贝壳", "style": "水彩", "tags": ["海"], "themes": ["daily"]
  }]
}
```

```sh
npm install --no-save --package-lock=false sharp
node tools/pack.cjs check ../postcards
node tools/pack.cjs install ../postcards
npm test
npm start
```

可以用 `preview` 指向 `previews/shell.webp`。浏览器按需读取独立图片。构建会保留演示包，安装工具拒绝覆盖同名目录。不要复用旧 ID 表示一张新图。部署时按许可附带署名和必要文件。

## 增加包装与模板

[接入脚本](../tools/edition.cjs) 按明确指定的目录读取素材，不会扫描你的图片库。先备份本地 `web/`，在测试副本里分别校验和安装图片包，再为该包生成配置。下面的目录名是示例，可单独使用任一对参数。

```sh
node tools/edition.cjs --inspect --season ../spring --daily ../labels --fonts ../typefaces
node tools/pack.cjs install ../spring
node tools/pack.cjs install ../labels
node tools/edition.cjs --season ../spring --daily ../labels --fonts ../typefaces
npm test
```

- `--inspect` 只核对清单、配置和引用，不写入。安装时还会核对文件、像素、授权文件和摘要。
- `--season` 读取 `config/theme.json` 的 `id, version, label, sets`。每组有 `key, name, mode, ink, question, journal, letter, stickers, items`。其中 `items` 按 `cover, journal, envelope, letter, seal` 绑定素材 ID，`stickers` 至少两枚。相同用途的组连续排列。专辑归属由包名和配置确定，素材使用 `daily` 作为通用标签。
- `config/` 下需要 `covers.json, papers.json, letters.json, envelopes.json, seals.json, memos.json`，均为按 ID 关联的数组。示例坐标系为书皮 800 × 1050、跨页 1600 × 1050、单页书信 1000 × 1500、信封 1200 × 700。矩形使用左上角的 x、y、宽、高。便签 `textBox` 使用 0 到 1 的比例。书信单页使用 `letters/*.png`，信封图层使用 `layers/<组名>/` 下的背面、内衬、翻盖、折影和前袋 PNG。具体字段与校验规则见接入脚本。
- 可选的 `config/sets.json` 用 `templates` 分别指定手帐和书信的稳定 ID、推荐贴纸与文字安全区。启用新专辑时，日常专辑保留，旧包装自动归档。换季后请保留已安装目录、两个生成索引和所有历史文件。
- `--daily` 读取 `config/title-papers.json`。6 张标题纸按 `decoration` 安装，以 `items[].id` 关联。分别设置 `title, date, salutation, coverTitle` 占位区与 `ink, accent` 两种墨色。
- `--fonts` 读取 `lettering-additions.json` 的 `list, specimens, calligraphy` 和 `manifest.json`。每个 ID 需要独立的 `fonts/<id>.woff2` 和 `licenses/<id>.txt`。样字用 Base64 编码的 WOFF2 子集。只有选用或重开含相应字体的作品时才加载该字体。字体版权与再分发条款请逐款核对。
- 配乐默认静音。作者可在界面中上传获授权的 MP3。自托管者也可在加载 `music.js` 前提供本地 `window.MomentsTracks` 对象，以小写英文 ID 为键，每项提供 `title`、秒数 `duration` 和 MP3 数据地址 `data`。仅选中的录音会随礼物发给收件人。

## 复测

`npm test` 使用临时存储和本地身份模拟。要额外验证二维码、独立收礼和撤回，可在开发环境另外安装 Playwright 和 Chromium。

```sh
npm install --no-save --package-lock=false playwright sharp
npx playwright install chromium
npm test -- --browser
```

已有 Chrome 时可将 `CHROME_BIN` 指向它的可执行文件。测试只访问回环地址，不会连接生产账号。真机扫码、外部认证、许可审查和最终插画的构图仍需在自己的部署环境验收。
