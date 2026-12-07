# 添加内嵌依赖

## 配置

将包添加到 `dependencies.json`：

```json
{
  "dependencies": [
    {
      "id": "dayjs",
      "package": "dayjs",
      "version": "1.11.13",
      "license": "MIT",
      "homepage": "https://day.js.org/",
      "assets": [
        {
          "key": "main",
          "path": "dayjs.min.js",
          "mime": "text/javascript",
          "stripSourceMapComment": true,
          "compression": "auto"
        }
      ]
    }
  ]
}
```

完整的极简示例见 `examples/dependencies.dayjs.json`。WebRTC QR 配对组件有一个双库示例，位于 `examples/dependencies.webrtc-qr.json`。


## 资源压缩与包体积

每个资源均可设置 `compression`：

- `none`（默认）：把原始字节作为单个 Base64 载荷存储。
- `gzip`：总是先 gzip 再 Base64 内嵌。
- `auto`：仅当压缩后字节更小时才 gzip。

资源 JSON 包本身直接内嵌于 HTML，**不会**被第二次 Base64 编码。这避免了旧式双重 Base64 的体积惩罚。

压缩资源需要在浏览器中通过原生 `DecompressionStream` 异步展开：

```js
const wasmBytes = await StandaloneAssets.bytesAsync('library-id', 'wasm');
const workerUrl = await StandaloneAssets.blobUrlAsync('library-id', 'worker');
```

`bytes()`、`text()` 与 `blobUrl()` 仍可用于未压缩资源。`loadClassicScript()` 与 `importModule()` 会自动走异步路径，因此可与压缩资源配合使用。

构建会写出 `dist/build-size-report.json`，其中包含可读 HTML 体积、自解压体积，以及每个内嵌资源的原始/存储字节数。`app.config.json` 可在 `build.sizeBudget` 下定义仅作警告的预算。警告应促使评审，而不应自动成为删除有用 UX 的理由。

## 运行时加载

对于传统浏览器打包：

```js
await StandaloneAssets.loadClassicScript('dayjs', 'main', 'dayjs');
console.log(window.dayjs().format('YYYY-MM-DD'));
```

对于自包含的 ES 模块：

```js
const library = await StandaloneAssets.importModule('library-id', 'main');
```

对于 worker 或 WASM 资源：

```js
const workerUrl = await StandaloneAssets.blobUrlAsync('library-id', 'worker');
const worker = new Worker(workerUrl, { type: 'module' });

const wasmBytes = await StandaloneAssets.bytesAsync('library-id', 'wasm');
const wasm = await WebAssembly.instantiate(wasmBytes, imports);
```

在使用方结束之后撤销长生命周期的资源 URL：

```js
URL.revokeObjectURL(workerUrl);
```

## 检查清单

- 固定精确的包版本。
- 列出每个运行时支撑文件。
- 确认所选打包没有未解析的相对导入。
- 用所需的版权与许可证文本更新 `THIRD_PARTY_NOTICES.md`。
- 更改版本后使用 `-ForceDownload` 重新构建。
- 检查 `dependency-manifest.json` 与 `build-size-report.json`，包括 `auto` 压缩是否确实减少了存储字节。
- 在禁用网络的情况下测试。