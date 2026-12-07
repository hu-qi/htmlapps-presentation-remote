# 架构

## 概览

本仓库将可编辑的源文件与发布产物分离：

```text
app.config.json              Product metadata
APP_SPEC.md                  Product behavior and acceptance contract
dependencies.json            Exact npm packages and files to embed
components/                   Reusable source snippets copied/adapted into apps
src/index.template.html      Editable application source
build-standalone.ps1         Dependency fetch, hash, embed, and build
scripts/verify-standalone.ps1 Static release checks
dist/index.html              Generated readable release artifact
dist/index.self-extract.html Generated gzip self-extracting artifact
dist/build-size-report.json    Generated size and embedded-asset storage report
```

`dist/index.html` 与 `dist/index.self-extract.html` 均为生成产物，不得手工编辑。


## 可复用组件层

`components/` 存放常见 UI 与连接模式的源片段。这些文件不会在运行时加载，也不是独立的打包层。应用会把所需的 CSS、HTML 与 JavaScript 复制或改写进 `src/index.template.html`，从而保持单文件运行时模型。大多数组件不依赖外部库；涉及依赖的组件使用与应用其余部分相同的固定版本内嵌资源管线。

起始模板在默认源文件中内置了规范的确认与 toast API，而 `components/` 还提供移动端底部栏/页面标签模式、紧凑浮层菜单、预设/自定义数值设置字段、异步源状态守卫，以及完全无服务器的 WebRTC QR 配对组件。可逆操作通常应使用 Toast + Undo；不可逆或高风险操作使用 `AppConfirm`。WebRTC 组件涉及依赖，使用常规的固定版本内嵌资源管线，而非运行时 CDN。参见 `docs/COMPONENTS.md` 与 `docs/WEBRTC_QR_PAIRING.md`。

## 构建流程

1. 读取 `app.config.json` 与 `dependencies.json`。
2. 通过 npm registry 解析每个精确的 npm 版本。
3. 缓存并解压每个 tarball。
4. 校验包自身的版本。
5. 只读取显式列出的资源文件。
6. 计算包 tarball 与每个原始内嵌资源的 SHA-256 哈希。
7. 可选地对每个声明的资源做 gzip（`gzip` / `auto`），然后将存储的字节恰好进行一次 Base64 编码。
8. 直接内嵌资源包 JSON，避免对整个包再做一层 Base64 包装。
9. 恰好一次地替换三个源占位符。
10. 写出并校验 `dist/index.html`。
11. 对该 HTML 做 gzip，内嵌进一个仅含 ASCII 的小型原生 `DecompressionStream` 加载器，继承可读 HTML 的 favicon，并写出 `dist/index.self-extract.html`。
12. 校验加载器始终保持仅含 ASCII 且仅含内嵌资源，favicon 与可读 HTML 一致，且 gzip 载荷可逐字节还原。
13. 写出清单、`build-size-report.json` 与 `dist/.nojekyll`；当超出配置的阈值时，发出仅警告的体积预算提示。
14. 拒绝声明的未解析构建占位符以及常见的外部运行时资源引用。

## 构建占位符

源模板中以下各恰好出现一次：

- `__APP_CONFIG_JSON__`
- `__BUILD_MANIFEST_JSON__`
- `__EMBEDDED_ASSET_BUNDLE_JSON__`

除非同时修改构建器与校验器，否则不得重命名或复制它们。其他恰好采用 `__NAME__` 约定的运行时标识符是允许的，不得被当作构建占位符而拒绝。

## 内嵌资源 API

生成的页面会暴露 `window.StandaloneAssets`：

```js
StandaloneAssets.list();
StandaloneAssets.has('library-id', 'asset-key');
StandaloneAssets.bytes('library-id', 'asset-key'); // uncompressed only
await StandaloneAssets.bytesAsync('library-id', 'asset-key'); // compressed or uncompressed
StandaloneAssets.text('library-id', 'asset-key'); // uncompressed only
await StandaloneAssets.textAsync('library-id', 'asset-key');
StandaloneAssets.blobUrl('library-id', 'asset-key'); // uncompressed only
await StandaloneAssets.blobUrlAsync('library-id', 'asset-key');
await StandaloneAssets.loadClassicScript('library-id', 'main', 'ExpectedGlobal');
const module = await StandaloneAssets.importModule('library-id', 'main');
```

Blob URL 会在脚本/模块加载完成后以及页面退出时被撤销。gzip 资源在首次使用后通过原生 `DecompressionStream` 展开并缓存在内存中。

### 重要限制

`importModule` 不会重写模块内部的相对导入。请选择自包含的浏览器打包，列出每个必需文件并实现针对该包的加载器，或在嵌入前先打包该库。

## 运行时安全边界

默认的 Content Security Policy 通过 `connect-src 'none'` 阻断普通的 fetch/XHR/WebSocket 类运行时连接。它同样阻断 frame、object、form 以及外部 base URL。允许内联 CSS 与 JavaScript，因为发布产物有意为单个 HTML 文档。内嵌脚本与 worker 可通过 `blob:` URL 加载。有意使用点对点 WebRTC DataChannel 的应用仍可保留此 CSP 与完全无服务器的 `iceServers: []` 设计；其隐私说明必须区分“无服务器/云端传输”与“数据不离开本设备”。

静态扫描只是护栏，并非证明。仍应使用浏览器开发者工具验证生成的 app 不会发起意外请求。

## 大型应用

只要仍可理解，就把源文件保持在单个 HTML 中。当应用显著增长时，可将开发文件拆分到 `src/` 下，并由构建脚本拼装。保持以下特性：

- 两个生成的单文件发布变体。
- 固定版本且可审计的依赖。
- 无运行时外部资源。
- 清晰的状态归属。
- 在缺少输入时失败的构建。