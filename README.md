# egern-widget

Egern 小组件脚本仓库。我用的 Egern 小组件都放在这里，每个小组件都在下面列有图标、名称和远程引用链接，在 Egern 里添加小组件时复制对应的远程引用链接即可。

## 小组件列表

### <img src="icons/network-radar.svg" width="26" height="26" valign="middle" alt="网络诊断雷达图标"> 网络诊断雷达

全面网络状态检测：本地网络、当前代理出口与纯净评分、流媒体解锁（Netflix / Disney+ / Spotify / TikTok / YouTube / Prime）、AI 解锁检测（ChatGPT / Claude / Gemini / Muse / Grok / Perplexity）。

远程引用链接：

```
https://raw.githubusercontent.com/Yin886/egern-widget/refs/heads/main/%E7%BD%91%E7%BB%9C%E8%AF%8A%E6%96%AD%E9%9B%B7%E8%BE%BE.js
```
### <img src="icons/network-radar.svg" width="26" height="26" valign="middle" alt="网络诊断雷达 v2 图标"> 网络诊断雷达 v3（jadkg 版改）

出口 IP / 纯净度 / 延迟走「代理总控」策略组检测（EXIT_POLICY 可改），不再落最终兜底；Claude 改测 api.anthropic.com，不再被 Cloudflare 403 误报拦截；流媒体（Netflix / Disney+ / Spotify / TikTok / YouTube / Prime）与 AI（ChatGPT / Claude / Gemini / DeepSeek / Grok / Muse）仍按各自规则分流。原作路小雨、Egern 适配 jadkg。

雷达模块远程引用链接：

```
https://raw.githubusercontent.com/Yin886/egern-widget/main/net-radar-egern-v3.yaml
```

延迟走势模块远程引用链接：

```
https://raw.githubusercontent.com/Yin886/egern-widget/main/net-radar-trend-v2.yaml
```

### ⚡ 闪电蜂换电

桌面显示闪电蜂换电四格竖电池与四档变色电量（75/50/25 分档），含实时电压、到期日期、电池编号、上报时间与在线状态，并在打开小程序时自动捕获更新 Token。

远程引用链接：

```
https://raw.githubusercontent.com/Yin886/egern-widget/main/huandian-v12.yaml
```
