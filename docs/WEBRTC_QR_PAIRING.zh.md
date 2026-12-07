# WebRTC QR 配对组件

`components/webrtc-qr-pairing.html` 是用于 **两台浏览器之间完全无服务器的 WebRTC 配对** 的可复用单文件 HTML 模式。

它对在 Wireless Sensor v1.0.0 中经过实机加固的连接流程做了泛化，并包含 UI：角色选择、QR 展示、摄像头扫描、低分辨率摄像头处理、ICE 诊断、清理与重试行为。

## 设计边界

该组件有意不使用：

- 信令服务器
- STUN
- TURN
- WebSocket
- 运行时 API

每个对等连接都按如下方式创建：

```js
new RTCPeerConnection({ iceServers: [] });
```

因此它面向在同一 Wi-Fi / LAN 上可直接互相到达的设备。访客隔离、企业网络、客户端隔离、VPN、防火墙或 mDNS 可达性都可能阻止连接。

它不是“可在任意网络中连接”的 WebRTC 辅助模块。它优先保证完全无服务器的设计。

## 包含的行为

- 主机 / 加入端角色选择
- 自动生成主机的 Offer QR
- 每页约 175 个字符的 QR 分块
- QR 自动轮播，以及上一页 / 下一页 / 全屏控制
- 摄像头不可用时的复制/粘贴回退
- 加入端自动启动摄像头
- 主机上的应答 QR 摄像头
- 可用时使用原生 `BarcodeDetector`
- `BarcodeDetector` 不可用时回退到内嵌的 `jsQR`
- 以 `ideal` 请求 1920×1080，而不拒绝分辨率更低的摄像头
- 加入端优先使用后置摄像头
- 有多个设备时提供摄像头选择器
- 乱序收集 QR 分块
- `CompressionStream` 可用时对信令做 gzip 压缩
- 在暴露 Offer/Answer 数据之前等待 ICE 收集达到 `complete`
- 超时后丢弃不完整的 ICE 尝试，而不是使用部分 SDP
- 拒绝包含零个 host 候选的本地或远端信令数据
- 按 IPv4 / IPv6 / mDNS 以及 UDP / TCP host 候选分组的诊断
- 已选候选对摘要，且不显示 IP 地址
- 尝试防护，使过期的异步工作无法覆盖更新的尝试
- 清理旧的 PeerConnection、DataChannel、摄像头轨道和定时器
- **不要在读取 Offer 之后立即创建加入端的 Answer**
- 先准备好主机的应答扫描器，再创建 Answer
- 连接前 ICE 失败后，最多自动重新生成加入端 Answer 三次
- 面向应用的 DataChannel 回调

## 内嵌依赖

该组件不会把第三方压缩代码粘贴进片段。请通过模板的资源管线加入以下内容：

| 库 | 版本 | 用途 |
| --- | ---: | --- |
| `qrcode-generator` | 1.4.4 | Offer / Answer QR 生成 |
| `jsqr` | 1.4.0 | `BarcodeDetector` 不可用时的 QR 解码回退 |

把 `examples/dependencies.webrtc-qr.json` 中的两个依赖条目复制到目标应用的 `dependencies.json` 中。

如果应用已有依赖，请在现有数组之后追加这些条目，而不是替换数组。按需更新该应用的 `THIRD_PARTY_NOTICES.md`。

## 最小集成

把 `components/webrtc-qr-pairing.html` 中的 `<style>` 和 `<script>` 复制进 `src/index.template.html`，然后添加挂载点：

```html
<div id="peerPairing"></div>
```

挂载它：

```js
const pairing = AppWebRtcQrPairing.mount(
  document.getElementById('peerPairing'),
  {
    language: 'en',
    onConnected({ role, channel }) {
      console.log('connected', role, channel.label);
    },
    onMessage({ data }) {
      console.log('received', data);
    }
  }
);
```

用户可以在组件内选择主机角色或加入角色。

要从应用侧启动某个角色：

```js
await pairing.startHost();
await pairing.startJoin();
```

## 配对流程

### 主机

1. 选择主机角色。
2. 创建并设置 Offer。
3. 等待 ICE 收集完成。
4. 要求至少有一个 host 候选。
5. 在支持时压缩信令数据，并将其转换为分块的 QR 页面。
6. 让另一台设备扫描 Offer。
7. **先打开主机的应答 QR 摄像头。**
8. 只有在该摄像头预览就绪之后，才让加入端生成自己的 Answer。
9. 扫描并应用 Answer。
10. 候选对建立后使用 DataChannel。

### 加入端

1. 选择加入角色会打开其摄像头。
2. 扫描主机的 Offer。
3. 校验并保留 Offer。**此时还不要创建 PeerConnection。**
4. 提示用户在主机上准备好应答扫描器。
5. 一旦主机的摄像头预览可见，用户按下“创建应答 QR”。
6. 只有此时才创建 PeerConnection、Answer 和本地 ICE 候选。
7. 把完成的 Answer QR 展示给主机的摄像头。
8. 如果在主机应用 Answer 之前 ICE 失败，自动创建全新的 PeerConnection 和 Answer QR。

延迟创建 Answer 是有意为之。在手动 QR 信令中，如果用户在准备好主机摄像头之前就开始 ICE，就可能留下数秒的空档，加入端会在 Answer 送达之前进入 `failed`。

## API

`AppWebRtcQrPairing.mount(root, options)` 返回一个控制器：

```js
pairing.setLanguage('ja');
await pairing.startHost();
await pairing.startJoin();
pairing.send('hello');
pairing.channel();
pairing.peerConnection();
pairing.role();
pairing.showRoleChooser();
pairing.close();
pairing.destroy();
```

### 主要选项

| 选项 | 默认值 | 用途 |
| --- | --- | --- |
| `language` | `'ja'` | `'ja'`、`'en'` 或 `'zh'` |
| `iceGatherTimeoutMs` | `15000` | 等待完整 ICE 收集的最长时间 |
| `answerAutoRetryLimit` | `3` | 连接前 Answer 重新生成次数 |
| `qrChunkSize` | `175` | 每个 QR 页面的字符数 |
| `payloadPrefix` | `'bkrtc1'` | 信令代码命名空间 |
| `qrPrefix` | `'bkrtcq1'` | 分块 QR 命名空间 |
| `dataChannelLabel` | `'app-data'` | 默认 DataChannel 标签 |
| `dataChannelInit` | `{ ordered: true }` | 默认通道选项 |
| `createDefaultChannel` | `true` | 应用自行创建通道时关闭 |
| `autoStartJoinScanner` | `true` | 为加入角色立即打开摄像头 |
| `notify(message, tone)` | `null` | 接入应用的 Toast UI |
| `onConnected(ctx)` | `null` | 连接回调 |
| `onDisconnected(ctx)` | `null` | 临时/永久断开回调 |
| `onMessage(ctx)` | `null` | 默认 DataChannel 消息 |
| `onChannel(ctx)` | `null` | 任一 DataChannel 打开 |
| `onStateChange(ctx)` | `null` | 配对阶段变化 |
| `onPeerCreated(api)` | `null` | PeerConnection 创建后立即调用的扩展钩子 |

## 自定义 DataChannel

默认主机创建一个有序/可靠的 `app-data` 通道。

对于 Wireless Sensor 这类应用，请分别使用不可靠的流通道和可靠的控制通道：

```js
const pairing = AppWebRtcQrPairing.mount(root, {
  createDefaultChannel: false,
  onPeerCreated({ role, createDataChannel }) {
    if (role !== 'host') return;
    createDataChannel('sensor', {
      ordered: false,
      maxRetransmits: 0
    });
    createDataChannel('control', {
      ordered: true
    });
  },
  onChannel({ channel }) {
    if (channel.label === 'sensor') {
      // stream channel
    }
  }
});
```

加入端收到的传入通道会自动经过 `onChannel` 和 `onMessage`。

## 协议前缀

通用默认值为：

```js
payloadPrefix: 'bkrtc1'
qrPrefix: 'bkrtcq1'
```

应用可以通过修改选项来与既有信令格式保持兼容。例如 Wireless Sensor 的兼容配置：

```js
{
  payloadPrefix: 'ws1',
  qrPrefix: 'wsq1'
}
```

## QR 与摄像头行为

把很长的 SDP 放进单个 QR，对低分辨率的笔记本摄像头来说很难读取。因此默认组件会把信令数据切成约 175 个字符的 QR 页面。

摄像头约束使用 `ideal` 而非 `exact` 的 1920×1080。480p 或 720p 的摄像头仍然可用。

在可用时优先使用 `BarcodeDetector`，但组件绝不只依赖它。需要时会从 `StandaloneAssets` 加载内嵌的 `jsQR` 资源，因此不需要运行时 CDN。

请保留复制/粘贴回退。当因 `file://`、安全上下文规则、权限、企业策略或摄像头占用而无法访问摄像头时，它非常重要。

## ICE 收集

手动 QR 信令无法使用 Trickle ICE，因为没有后续的信令通道来传递新发现的候选。

因此组件在编码 SDP 之前会等待收集全部完成：

```text
setLocalDescription
    ↓
ICE gathering
    ↓
complete
    ↓
require at least one host candidate
    ↓
encode / display QR
```

如果收集超时，组件不会使用部分 SDP。必须用新的 PeerConnection 重新创建该尝试。

## 诊断

UI 会报告：

- ICE 收集状态
- 本地候选数量
- 远端候选数量
- UDP / TCP
- host 候选类型
- IPv4 / IPv6 / mDNS 分组
- ICE 连接状态
- PeerConnection 状态
- 已选候选对摘要，以及可用时的 RTT
- 候选对尝试计数（成功 / 检查中 / 失败）
- 可用时来自 `getStats()` 的连通性检查计数器（已发送请求、已接收响应、已接收请求、已发送响应）
- 失败时的可能原因说明（没有兼容的候选对、检查从未开始、无应答、非对称连通性等相关情形）

在 ICE 检查期间，诊断大约每秒刷新一次；连接、失败或关闭时停止轮询。候选的 IP 地址有意不显示。

## 重试规则

- 绝不复用失败的 PeerConnection 进行新的尝试。
- 关闭过期的 DataChannel。
- 停止 QR 定时器。
- 停止摄像头轨道。
- 用尝试标识保护异步工作，使旧错误无法覆盖更新的 UI。
- 加入端自动重新生成 Answer 时，使用保留的 Offer，但使用全新的 PeerConnection 和新的 QR 会话。
- 达到配置的上限后停止自动重新生成，把控制权交还用户。
- 主机侧的路由失败通常需要以全新的 Offer 重新开始。

## CSP 与隐私文案

该组件兼容模板的默认设置：

```text
connect-src 'none'
```

你不需要为 WebRTC DataChannel 放行 CDN 或 API。

不要把双设备应用描述成所有数据都停留在单台设备上。更合适的表述是：

> 没有信令服务器或云服务接收连接数据。信令通过 QR/复制直接交换，应用数据则通过已建立的 WebRTC DataChannel 直接发送到配对的那台浏览器。

## 限制

- 相同的 SSID 并不保证设备之间的直接可达性。
- Mesh Wi-Fi、访客网络、企业 WLAN 和客户端隔离都可能阻止配对。
- 如果对端无法跨局域网解析 mDNS host 候选，这些候选就无法使用。
- 不使用 STUN/TURN，因此不在范围内处理互联网/NAT 穿透。
- WebRTC、摄像头和 QR API 在不同浏览器和操作系统上存在差异。
- `connectionState === 'disconnected'` 可能是暂时的；不要仅因该状态就立即销毁应用数据。

## 发布测试

至少要在真实设备上测试：

1. 仅使用 QR 完成 PC → 手机 → PC 的配对。
2. 对同一设备进行三次连接、断开与重连。
3. 配对第二款手机型号。
4. 用 480p/720p 级别的笔记本摄像头读取应答 QR。
5. 确认缓慢的人工 QR 交接本身不会超时。
6. 在 ICE 收集期间切换角色，确认过期错误不会覆盖新的尝试。
7. 触发连接前失败，确认加入端的 Answer QR 会刷新。
8. 用 VPN / 访客网络强制失败，并检查诊断信息。
9. 拒绝摄像头权限，确认手动代码路径仍然可用。
10. 检查 DevTools，确认没有发起运行时 CDN/API 请求。


扫描器引导框只是叠加层：其相等的宽度和高度为所显示画面短边的 76%。ResizeObserver（或 resize 回退）会跟随布局/方向变化，并在扫描器停止时解除连接。视频和整帧解码器输入保持不变。