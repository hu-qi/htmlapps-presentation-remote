# Presentation Remote

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-presentation-remote/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-presentation-remote/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Single HTML](https://img.shields.io/badge/distribution-single%20HTML-0ea5e9)](https://ttomohisa.github.io/htmlapps-presentation-remote/)

[English README](README.md) · [日本語版 README](README.ja.md)

当前版本：**v1.2.0**。版本变更请参阅 [CHANGELOG.md](CHANGELOG.md)。

在电脑的浏览器中打开本地 PPTX 或 PDF，并通过直接 WebRTC 用手机控制演示的工具。演示文稿本体不会上传到服务器。

## 🚀 在线演示

### [在 GitHub Pages 打开 Presentation Remote](https://ttomohisa.github.io/htmlapps-presentation-remote/)

GitHub Pages 只负责提供初始 HTML。加载后，PPTX/PDF 解析和演示渲染都在演示电脑的浏览器中运行。手机通过 WebRTC 直接连接到电脑，只接收演示控制/状态，以及演讲者视图使用的低分辨率当前/下一页预览和演讲者备注。

[![Presentation Remote 截图](assets/screenshot-en.png)](https://ttomohisa.github.io/htmlapps-presentation-remote/)

## 主要功能

- **直接打开本地 PPTX 和 PDF** —— 无需把源文件发送到上传或转换服务，即可打开最大 150 MB 的演示文稿。
- **把手机当作遥控器** —— 通过二维码让两个浏览器配对，控制上一页 / 下一页、黑屏、指针、计时器以及直接跳转幻灯片。
- **手机上的演讲者视图** —— 在保持主要操作易于触达的同时，查看当前页、下一页和 PowerPoint 演讲者备注。
- **面向 PowerPoint 的渲染** —— 以 `@aiden0z/pptx-renderer` 作为主要 PPTX 渲染器，并为无法打开的文件准备兼容性回退。
- **PowerPoint 文字颜色兼容** —— 当形状级主题 `fontRef` 会覆盖段落/文本运行的显式颜色时，保留原始颜色。
- **PowerPoint 图表兼容** —— 在渲染器就绪前先把高保真幻灯片放入文档，使内嵌图表能在主视图和缩略图中初始化。
- **为现场演示而设计** —— 包含重连引导、可用的 Screen Wake Lock、触摸/体感指针模式、滑动翻页和操作反馈。
- **理解直连失败的原因** —— 配对失败时，候选对尝试和连通性检查计数有助于区分客户端隔离、VPN/防火墙阻断等可达性问题。
- **单 HTML 分发** —— 运行时库在构建时内嵌。运行时不需要 CDN、分析、遥测、信令服务器、STUN 或 TURN。

## 快速开始

### 使用在线演示

在演示电脑上打开 [Presentation Remote](https://ttomohisa.github.io/htmlapps-presentation-remote/)。无需安装或账号。

如需用手机控制，请在手机上打开同一应用，并按下面的二维码配对流程操作。由于配对不使用 STUN、TURN 或信令服务器，两台设备通常需要连接到同一 Wi-Fi / LAN。

### 构建单文件 HTML

1. 在 Windows 10 / 11 上下载或克隆本仓库。
2. 运行 `build-standalone.bat`。
3. 首次构建会下载 `dependencies.json` 中锁定的精确依赖版本。
4. 打开生成的 `dist/index.html`。

构建使用 Windows PowerShell 和系统内置的 `tar.exe`。标准构建不需要 Node.js 或 Python。

## 使用方法

1. 在演示电脑上打开应用，选择 PPTX 或 PDF 文件。
2. 用幻灯片列表确认演示文稿，然后在准备就绪时选择 **开始演示** 进入全屏。
3. 要连接手机，请在电脑上选择 **连接手机**。
4. 在手机上打开应用，选择 **用作手机遥控**，然后扫描电脑显示的连接二维码。
5. 在电脑上选择 **扫描手机回复二维码** 打开摄像头。就绪后，在手机上选择 **显示回复二维码**，用电脑扫描它完成配对。
6. 使用大号 **下一页** 按钮、**上一页** 或水平滑动来翻页。可在 **更多** 中关闭 **滑动翻页**，避免误触滑动导航。演讲者视图显示当前页/下一页和演讲者备注。
7. 点击幻灯片计数器可直接跳转到其他页。使用 **更多** 访问演讲者视图、振动反馈、计时器和重连/断开操作。
   滑动翻页在页面加载时开启。该选择在重连、切换语言和更换演示文稿后保持，重新加载页面后重置为开启。它不会被保存，也不会发送给配对的电脑。

### 操作反馈与演示计时器（v1.1.0）

- 手机会先显示 **发送中**，只有在电脑完成处理/渲染后才显示 **已在电脑上生效**。**无法确认生效** 表示 10 秒内没有收到匹配的成功结果、连接发生变化或操作失败。它并不证明什么都没发生。重复操作前请先确认电脑画面；操作不会自动重发。请在两台设备上使用最新版本。
- **开始演示** 只负责进入全屏。使用 **开始演讲** 开始计时，然后可 **暂停**、**继续** 或 **重置**。手机可在 **更多** 中访问这些控件。
- 可选择无限制、预设时长，或自定义 1〜180 分钟的整数分钟数，然后按 **应用**。电脑会把已用/剩余/超时时间同步到手机。时间归零不会停止翻页。更换演示文稿会重置已用时间但保留时长设置；刷新页面会重置计时器状态。
- 摄像头的白色二维码取景框在竖屏和横屏下都保持居中且为正方形；它不会裁切解码输入，也不会让画面变形。

### 连接故障排查

如果配对失败，请确认两台设备连接到同一 Wi-Fi，并确认 VPN、访客网络、防火墙或客户端隔离没有阻断本地通信。**在 Android 17 的 Chrome 中**，还请检查 **设置 → 应用 → Chrome → 权限 → 附近的设备**，必要时允许访问。这是排查步骤，并非所有 Android 17 设备都必须执行。项目名称会因设备和浏览器版本而异。

需要时，可在配对界面展开 **连接技术详情** 查看诊断信息。

### 帮助

在页眉打开 **使用说明与注意事项**。可用 **关闭**、**Esc** 或点击对话框外部返回页面。

### 演讲者视图

演讲者视图在手机上默认开启。

- 当前页的显示尺寸大于下一页。
- 如果预览或备注失败，请使用 **重试预览 / 备注**。已成功的内容会保留；重试会等待未完成的传输和有效连接。
- PowerPoint 演讲者备注可以展开或收起。
- 备注文字大小可在 11–19 px 之间调整，并在该手机上被记住。
- 长备注会在备注区域内滚动，而不会把主要控件挤出屏幕。
- 在可能的情况下，PPTX 预览使用与电脑相同的主渲染路径，以保持颜色、文字、形状和背景一致。
- PDF 不包含 PowerPoint 演讲者备注；应用会明确说明这一点。

可在 **更多** 中关闭演讲者视图，返回更简洁的遥控布局。

### 指针操作

手机可以通过两种方式控制演示指针：

- **触摸** —— 直接用手指移动指针。
- **体感** —— 在浏览器和操作系统允许传感器访问时使用 Device Orientation。

体感模式包含校准、固定 / 继续、灵敏度、死区和防抖控件。传感器的可用性和权限行为因浏览器和操作系统而异。

### 演示电脑上的键盘快捷键

| 快捷键 | 操作 |
| --- | --- |
| `→` / `↓` / `PageDown` / `Space` | 下一页 |
| `←` / `↑` / `PageUp` | 上一页 |
| `Home` | 第一页 |
| `End` | 最后一页 |
| `B` | 切换黑屏 |
| `F` | 切换全屏 |

浏览器要求全屏必须由演示电脑上的用户操作开始。

## 浏览器支持

- Chrome 和 Edge 是主要支持的浏览器。
- Safari 在具备所需 WebRTC API 时可使用核心遥控功能；Screen Wake Lock 和运动传感器行为取决于操作系统/浏览器版本。
- Firefox 可能支持基本的演示流程，但不是主要发布测试目标。
- 体感指针需要 Device Orientation 支持和 HTTPS 等安全上下文。
- 全屏始终需要演示电脑上的用户操作。

## 使用 GitHub Pages 发布

仓库包含一个构建内嵌单文件 HTML 并将 `dist/` 部署到 GitHub Pages 的工作流。

1. 将仓库推送到 GitHub，名称为 `htmlapps-presentation-remote`。
2. 打开 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 推送到 `main`，或在 Actions 标签页手动运行 **Deploy standalone app to GitHub Pages**。
4. 部署成功后，应用可通过 `https://ttomohisa.github.io/htmlapps-presentation-remote/` 访问。

每次构建都会运行 `scripts/check-repository.ps1`，基于锁定依赖重新构建单文件 HTML，验证仓库/单文件契约，然后发布结果。

## 开发与构建结构

运行 `node scripts/test-all.mjs` 执行全部回归套件（需要 Node.js 18 或更新版本）。单独运行 `scripts/check-repository.ps1` 可执行完整的依赖构建和两个单文件变体；该 PowerShell 检查不会执行 Node 测试。

直接输入幻灯片编号时，接受演示文稿范围内的整数。电脑状态刷新期间，手机保留用户编辑的跳转编号。使用对话框或交互控件期间，演示快捷键会暂停。

```text
.
├─ src/index.template.html          # Application template
├─ components/                      # Shared UI / WebRTC components
├─ dependencies.json                # Pinned runtime dependencies and embedded assets
├─ app.config.json                  # App metadata and build settings
├─ build-standalone.bat             # Windows build entry point
├─ build-standalone.ps1             # Standalone HTML builder
├─ scripts/check-repository.ps1     # Repository + build verification
├─ dist/index.html                  # Generated standalone app
└─ .github/workflows/
   ├─ build-standalone.yml          # Pull request build validation
   └─ deploy-pages.yml              # Automatic Pages deployment from main
```

### 更新依赖

在 `dependencies.json` 中修改精确版本和资源路径，然后重新构建。

要丢弃本地包缓存并重新下载锁定版本：

```powershell
./build-standalone.ps1 -ForceDownload
```

构建过程：

- 当锁定版本的 npm 包不在缓存中时下载它们。
- 将所需的 JavaScript、WebAssembly、PDF.js worker、CMaps 和标准字体资源内嵌到生成的 HTML 中。
- 对配置为压缩的内嵌资源执行 Gzip 压缩。
- 写出依赖清单和构建体积清单。
- 验证必需的仓库文件和共享组件契约。
- 验证单文件与自解压 HTML 产物。

## 隐私与网络

PPTX / PDF 源文件始终留在演示电脑的浏览器中。应用不会把源文件上传到服务器。

连接手机后，手机会接收：

- 幻灯片编号和演示状态
- 遥控和指针消息
- 演讲者视图开启时，当前页和下一页的低分辨率预览
- 当前页的 PowerPoint 演讲者备注

这些消息通过 WebRTC DataChannel 在两个浏览器之间直接发送。Presentation Remote 不使用信令服务器、STUN 或 TURN，因此通常需要两台设备在同一 Wi-Fi / LAN 上可直接互通。访客 Wi-Fi 隔离、VPN、防火墙和网络客户端隔离都可能阻止配对。

GitHub Pages 版本仍然需要初始 HTML 请求。运行时库已内嵌，不会从 CDN 加载。

## 限制事项

- PowerPoint 渲染以视觉兼容为目标，但它不是 PowerPoint 本身。复杂效果可能不同，动画 / 切换会以静态幻灯片显示。
- 如果必须精确还原 PowerPoint 外观，先把演示文稿导出为 PDF 可能得到更可预测的结果。
- PDF 文件不提供 PowerPoint 演讲者备注。
- 由于浏览器限制，全屏必须由演示电脑上的用户操作开始。
- 直接 WebRTC 配对在访客 Wi-Fi、隔离网络、VPN 或严格防火墙下可能失败，因为不使用 STUN/TURN 中继。
- Screen Wake Lock、振动、Device Orientation 和摄像头权限取决于浏览器和操作系统支持。
- 大型或复杂的 PPTX/PDF 文件可能占用大量设备内存。当前界面接受最大 150 MB 的文件。
- 演讲者视图开启时，手机会接收低分辨率幻灯片预览和演讲者备注；如果手机不需要这些内容，请关闭演讲者视图。

## 依赖

| 库 | 版本 | 许可证 | 用途 |
| --- | ---: | --- | --- |
| qrcode-generator | 1.4.4 | MIT | 用于直接配对的二维码生成 |
| jsQR | 1.4.0 | Apache-2.0 | 二维码解码回退 |
| @aiden0z/pptx-renderer | 1.2.4 | Apache-2.0 | 主要 PPTX 解析与浏览器渲染 |
| pptx-svg | 0.6.5 | MIT | PPTX 兼容性回退 |
| pdfjs-dist | 6.3.289 | Apache-2.0 | PDF 解析与 Canvas 渲染 |

第三方声明请参阅 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 参与贡献

欢迎通过 GitHub Issues 提交缺陷报告和功能建议。开发指引请参阅 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

Copyright © 2026 ttomohisa

基于 [MIT License](LICENSE) 授权。


### v1.1.0 浏览器回归测试

安装 Playwright 后，可在构建后运行 `node scripts/v110.browser.cjs`。它会生成一个合成的三页 PDF，通过 WebRTC 配对两个真实的 Chromium 上下文，检查操作结果和计时器控件（包括真实的 1 分钟到期），并使用 Chromium 的合成摄像头测量正方形取景框。`test-results/v110/` 保存截图和结果。不会使用用户文档或真实摄像头。PR 预览工作流会运行此检查。