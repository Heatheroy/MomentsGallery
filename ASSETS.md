# 代码、插画与品牌的使用范围

**Code is MIT-licensed. The brand, original artwork, template designs and preview media are reserved.** You may clone and run this project with the bundled examples. Use your own art and branding for a separate product.

[MIT 许可证](LICENSE)适用于 Heatheroy 在本仓库发布的程序代码和技术文档文字，包括编辑器、渲染算法、服务端与测试。第三方材料沿用各自许可。

## 保留权利的内容

- 「拾光画匣」与 MomentsGallery 的品牌标识、图标、视觉识别，以及 `docs/` 下的预览图片和录屏。
- 演示插图、贴纸、印章、装帧、模板画面及文案，包括以绘图指令表达的具体图案，如 [pack-index.js](public/pack-index.js) 与 [seal-art.js](public/seal-art.js) 中的图形。绘图方法与通用程序代码适用 MIT。
- 正式站的插画、素材包、配乐和字体文件没有随源码发布。图片中出现这些素材仅用于展示功能。项目方不对第三方作品主张所有权。

可以在本项目的克隆与分支中保留上述演示内容和署名，用于运行、体验和开发。该说明未授予将美术素材单独提取、打包分发、出售或用其品牌对外运营独立产品的许可。对外发布自己的产品时，请替换品牌与素材，或另行取得授权。用户上传的照片、文字与音频由相应权利人持有。

## 第三方组件

| 组件 | 用途与许可 |
| --- | --- |
| [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) | 地图陆地轮廓与城市名录，公有领域。已简化轮廓并整理地名，详见 [atlas.js](public/atlas.js) |
| [esbuild](https://github.com/evanw/esbuild) 与 [jose](https://github.com/panva/jose) | 构建与身份验证，MIT |
| [Auth0 SPA SDK](https://github.com/auth0/auth0-spa-js) | 可选账号登录，MIT |
| [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) | Kazuhiko Arase，[MIT](notices/qrcode-generator.txt)。QR Code 是 DENSO WAVE INCORPORATED 的注册商标 |
| [MediaPipe Selfie Segmentation](https://www.npmjs.com/package/@mediapipe/selfie_segmentation) | 人像分割，npm 包标注 [Apache-2.0](notices/Apache-2.0.txt)，各模型及运行组件以其上游条款为准 |

npm 依赖由 [package-lock.json](package-lock.json) 锁定，在安装时获取。仓库不托管第三方模型权重或预编译的 SDK。构建会将运行时组件及相应许可文件写到 `dist/`。重新分发构建产物前请核对随附组件的许可与署名要求。
