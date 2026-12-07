# 可复用 UI 组件

`components/` 中存放的 UI 片段可在从本模板创建新的单文件 HTML 应用时复用。

这些片段不会被构建器自动加载。请把需要的组件复制或改写进 `src/index.template.html`，以保证发布产物仍是单个自包含的 HTML 文件。多数组件不依赖外部库；WebRTC QR 配对组件带依赖，通过既有的独立资源管线使用固定版本的资源。

## 完全无服务器的 WebRTC QR 配对

当单文件 HTML 应用需要在两台浏览器之间直接建立连接，且不使用信令服务器、STUN、TURN、WebSocket 或运行时 API 时，`components/webrtc-qr-pairing.html` 是标准做法。它不仅提供低层辅助函数，还包含 UI 与连接状态机。

它提供：

- 主机 / 加入端角色选择。
- 分块的 QR Offer/Answer 传输，以及复制/粘贴回退。
- 原生 `BarcodeDetector`，并在不可用时回退到内嵌的 `jsQR`。
- 适合低分辨率摄像头的 QR 页面，以及摄像头选择。
- `RTCPeerConnection({ iceServers: [] })`。
- 在 QR 数据暴露之前完成全部 ICE 收集；超时后绝不使用不完整的 SDP。
- 按 IPv4 / IPv6 / mDNS 分组的候选诊断，且不暴露 IP 地址。
- 过期尝试防护，以及完整的重试清理。
- 延迟创建加入端的 Answer：先准备好主机的应答扫描器，再开始 Answer/ICE 工作。
- 连接前 ICE 失败后自动生成全新的 Answer。
- 默认的可靠 DataChannel，以及供应用自定义通道布局使用的钩子。
- 除日语、英语外，配对界面还提供简体中文（`zh`）文案。

它需要 `examples/dependencies.webrtc-qr.json` 中固定版本的 QR 资源。不要把第三方压缩包直接粘贴进应用源码。

完整的集成约定、限制、协议前缀选项和发布测试，参见 [WebRTC QR 配对组件](WEBRTC_QR_PAIRING.zh.md)。

## 确认对话框

`components/confirm-dialog.html` 是在操作不可逆或高风险时替代 `window.confirm()` 的首选组件。初始模板保留了这个 API，而它可逆的清除操作演示的是 Toast + Undo。

- 桌面端为居中模态框
- 智能手机端为底部弹层
- 适配安全区域
- 通过 `Esc`、关闭按钮或点击背景取消
- 将焦点恢复到先前的控件
- 破坏性操作使用 `tone: 'danger'`
- 无依赖且可离线
- 返回 `Promise<boolean>`

### 示例

```js
const ok = await AppConfirm.ask({
  title: language === 'ja' ? '確認' : 'Confirm',
  message: language === 'ja'
    ? 'この履歴を削除しますか？'
    : 'Delete this history item?',
  confirmLabel: language === 'ja' ? '削除する' : 'Delete',
  cancelLabel: language === 'ja' ? 'キャンセル' : 'Cancel',
  tone: 'danger'
});

if (!ok) return;
deleteHistoryItem();
```

完成的 app 通常应从自身的翻译对象传入本地化标签。改编该组件时，请保留 `Esc`、背景取消、焦点恢复、键盘访问和智能手机安全区域处理。对于可靠可逆的删除/清除，优先使用下文的 Toast + Undo 模式。

## Toast / Undo

`components/toast.html` 是标准的瞬时状态组件。它支持一条简短消息、可选的语气和一个可选操作。当操作可以安全回退时，就用这个操作实现 Undo。

```js
AppToast.show({
  message: 'Deleted',
  actionLabel: 'Undo',
  duration: 5000,
  onAction: () => restoreDeletedItem()
});
```

不要堆叠多个 Toast。用最新的相关状态替换当前 Toast。不可逆或高风险操作仍应使用 `AppConfirm`，不要假装每个破坏性操作都可撤销。

## 紧凑浮层菜单

`components/popover-menu.html` 是筛选、管理、更多、输出设置等控件的标准紧凑菜单。该辅助模块同一时间只保持一个菜单打开，并在外部点击、`Esc` 或视口尺寸变化时将其关闭。它在 `Esc` 后恢复焦点，并在需要时平移面板以免超出视口。

使用 `data-popover-trigger` 搭配 `aria-controls`，以及与之匹配的 `data-popover-panel`。保持菜单操作简洁；不要把唯一最重要的主操作藏进浮层。

## 预设 + 自定义数值设置

`components/setting-field.html` 实现了宽度、FPS、质量、时长等设置常用的“预设/自定义”模式。只有在需要时，自定义模式才显示最小/最大辅助文字。该辅助模块有意允许输入中间值，并在 change/blur 时归一化，而不是与每一次按键较劲。

监听冒泡的 `settingchange` 事件，或向 `AppSettingField.init()` 传入 `onChange` 回调。单位应显示在可编辑值的范围之外。

## 异步源状态防护

`components/async-state.html` 提供 `AppAsyncState.create()`。它把显式的阶段与单调递增的源世代建模在一起。在开始异步工作前捕获世代；在提交结果前检查 `isCurrent(token)`。调用 `invalidateSource()` 会立即让所有更早的工作过期。

```js
const jobState = AppAsyncState.create({ onChange: renderState });

function onNewFile(file) {
  jobState.invalidateSource();
  clearOldPreviewAndResult();
  jobState.setPhase(file ? 'ready' : 'empty');
}

async function run() {
  const token = jobState.captureGeneration();
  jobState.setPhase('processing', { progress: 0 });
  const result = await processCurrentFile();
  if (!jobState.isCurrent(token)) return;
  showResult(result);
  jobState.setPhase('result', { progress: 1 });
}
```

即使不复制这个辅助模块，也应遵循同样的原则。来自旧文件的迟到结果，绝不能覆盖较新文件的界面。

## 移动端底部导航 / 页面标签 / 操作栏

`components/mobile-bottom-bar.html` 是智能手机端固定底部栏的标准实现，适合能够从 **3-5 个有意义的分组或工作流操作** 的持续访问中获益的应用。默认在 `600px` 以上隐藏，并适配安全区域。

对于较长的工具，现在首选 **真正的移动端页面切换**：在智能手机上点击底部标签只显示对应分组，桌面端则仍以正常文档流显示所有分区。这样可避免把移动端布局变成一整页超长的桌面内容堆叠。

它适用于以下模式：

- 设备工具中的 `Overview / Camera & Audio / Input / Screen & Device`。
- 媒体工作流中的 `Source / Edit / Preview / Export`。
- 文档工作流中的 `Scan / Pages / PDF`。
- 混合栏：其中一些项是页面，另一些项是工作流操作。

不要仅仅因为模板里有底部栏就添加它。如果应用只有一个简短流程和一个明确的主操作，流程内的按钮通常更清晰。

### 推荐：真正的移动端页面切换

给 `<body>` 加上两个类：

```html
<body class="has-mobile-bottom-bar has-mobile-page-tabs">
```

用 `app-mobile-page` 包裹每个移动端分组。用 `is-mobile-active` 标记初始页面：

```html
<section id="overviewPage" class="app-mobile-page is-mobile-active">…</section>
<section id="mediaPage" class="app-mobile-page">…</section>
<section id="inputPage" class="app-mobile-page">…</section>
<section id="devicePage" class="app-mobile-page">…</section>
```

用 `data-mobile-page-target` 连接每个底部项：

```html
<nav class="app-mobile-bottom-bar" id="mobileBottomBar" style="--app-mobile-bottom-items: 4" aria-label="Mobile navigation">
  <button class="app-mobile-bottom-item is-active" data-mobile-key="overview" data-mobile-page-target="overviewPage" aria-current="page">…</button>
  <button class="app-mobile-bottom-item" data-mobile-key="media" data-mobile-page-target="mediaPage">…</button>
  <button class="app-mobile-bottom-item" data-mobile-key="input" data-mobile-page-target="inputPage">…</button>
  <button class="app-mobile-bottom-item" data-mobile-key="device" data-mobile-page-target="devicePage">…</button>
</nav>
```

在 `600px` 以上的宽度，`.app-mobile-page` 仍为 `display: block`，因此桌面端不受影响。在智能手机宽度下，`has-mobile-page-tabs` 会隐藏除 `.is-mobile-active` 之外的所有页面。

照常挂载该辅助模块：

```js
const mobileBar = AppMobileBottomBar.mount(
  document.getElementById('mobileBottomBar')
);
```

应用流程可以让用户切换到另一个标签，而无需伪造点击：

```js
mobileBar.showPage('media');
console.log(mobileBar.currentPage()); // "media"
```

当引导式流程完成一步、应当展示下一个相关分组时，这很有用。

### 向后兼容的分区滚动

如果应用希望所有移动端分区始终可见、底部栏只是在文档中跳转位置，请改用 `data-mobile-target`：

```html
<button class="app-mobile-bottom-item" data-mobile-key="source" data-mobile-target="sourceSection">…</button>
```

该辅助模块会滚动到对应分区，并可用 `IntersectionObserver` 跟踪当前可见的分区。不要为了增加复杂度而把分区滚动和页面标签切换混在一起；请选择与移动端工作流相符的模型。

### 工作流操作

按钮可以通过 `data-mobile-action` 运行应用代码：

```html
<button class="app-mobile-bottom-item primary" data-mobile-key="run" data-mobile-action="run">…</button>
<button class="app-mobile-bottom-item" data-mobile-key="save" data-mobile-action="save" disabled>…</button>
```

```js
const mobileBar = AppMobileBottomBar.mount(
  document.getElementById('mobileBottomBar'),
  {
    actions: {
      run: () => runJob(),
      save: () => saveResult()
    }
  }
);

mobileBar.setEnabled('save', false);
// After a valid result exists:
mobileBar.setEnabled('save', true);
```

### 辅助 API

- `showPage(keyOrId, options?)` — 激活某个页面标签目标，并可选地将其滚动到视口内。
- `currentPage()` — 返回当前页面键。
- `setActive(key)` — 更新底部项的激活样式。
- `setEnabled(key, enabled)` — 设置原生禁用状态。
- `button(key)` — 获取单个底部按钮。
- `destroy()` — 移除监听器与观察器。

可用的挂载选项包括 `initialPage`、`pageTopTarget`、`pageTopOffset`、`onPageChange`、`actions` 和 `observeSections`。

### UX 规则

- 优先使用 **3-5 个项**；四项是很合适的默认值。
- 同时使用清晰的图标 **和** 简短的文字标签。不要只依赖图标。
- 对于自然划分为 3-5 个分组的较长智能手机工具，优先使用 **页面切换**，而非一整页长堆叠。
- 让桌面端布局保持正常文档流；页面标签只是智能手机端的导航手段，不应成为拆分桌面端 UX 的理由。
- 借助正常的文档滚动让每个移动端页面内部可滚动，不要嵌套滚动容器。
- 切换标签时保留用户当前的工作。标签切换是导航，不是重置。
- 保持不可用的操作真正处于 `disabled` 状态，而不仅仅是变暗。
- 只有在存在有效结果后才启用保存 / 分享。
- 避免重复的固定 CTA。如果底部栏已包含固定的主移动端操作，就不要再添加另一个固定全宽按钮。
- 保留 `env(safe-area-inset-bottom)` 和足够的正文底部内边距，使内容不会被底部栏遮挡。
- 保留可见焦点、`aria-current`、语义化按钮和原生 `disabled` 行为。
- 在 320、360、390/393 和 430px 宽度下测试，确认页面级没有横向滚动。