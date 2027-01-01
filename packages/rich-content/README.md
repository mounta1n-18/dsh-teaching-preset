# dsh-rich-content

DeepSeek Harness 的富内容呈现插件：正文优先用原生 Markdown 的六档强调与无框表格自然融入回答，彩色药丸只做小注释；需要时再用知识卡片、自绘 SVG、提示块和配图，并提供联网图片搜索工具 `web_image_search`。

- 仓库：<https://github.com/mounta1n-18/dsh-rich-content>；搭配的教学插件：<https://github.com/mounta1n-18/dsh-teaching-preset>。

## 内容

- Host 半边 `index.js`：向模型注入围栏用法说明、注册 `web_image_search` 工具、提供 `/dsh-rich-content/health` 健康路由。
- Client 半边 `client.js`：内置 CSS（只用 `--dsw-alias-*` 等主题 token，亮/暗自动适配）并在 `conversation.chat.markdown.fence` 注册 9 个围栏渲染器。
- `cordis.patch.yml`：bundle 插入声明。

## 安装

见 [INSTALL.md](INSTALL.md)。当前版本 0.2.5，Host 已在官方 `latest` 发布 `0.4.0-rc.2` 与开发版 `0.4.1-alpha.1` 实跑验证（支持范围见 `package.json` 的 `engines.dsh`）；DSH 插件管理中安装本地 bundle 后启用并刷新页面，`GET /dsh-rich-content/health` 返回 `{"ok":true,...}` 即 Host 半边就绪。

## 围栏语法（给模型）

正文优先使用原生 Markdown（由 `markProse` 打上 `.drc-prose` 直接增强，不包卡片）：`**加粗**`、`### 加大`、`~~减淡~~`、`*减小*`、`## 加粗&加大`、`# 加粗&更大`；表格直接用 GFM 管道表格。围栏块只用于下面的富内容，内容为合法 JSON 或文本，**不要嵌套围栏**；颜色统一为 8 种：`blue` / `cyan` / `green` / `amber` / `red` / `purple` / `pink` / `gray`（旧名 `teal`/`orange`/`yellow` 自动映射）。彩色只做点睛，默认保持黑白克制。

**LaTeX**：原生正文、表格、药丸、hero、callout、knowledge 卡片、svg 标题/caption、图片 caption 都通过 DSH 自带的 `MarkdownText`（内嵌 KaTeX）渲染，行内写 `$...$`，独立公式写 `$$...$$`；JSON 字符串中的反斜杠按 JSON 规则转义。

````markdown
```pills
[blue] 第一条
[green] 第二条
# 或 JSON：[{"text":"...","tone":"green"}]
```

```ptable
| 维度 | 方案 A | 方案 B |
| --- | --- | --- |
| 成本 | 低 | 高 |
```

```otable
| 步骤 | 操作 | 说明 |
| --- | --- | --- |
| 1 | 读题 | **先圈出已知量** |
```

```hero
{"eyebrow":"核心结论","title":"一句话记住","subtitle":"可省略","points":[{"text":"重点一","tone":"blue"}]}
```

```callout
{"tone":"orange","title":"易错点","body":"说明文字","bullets":["要点 1","要点 2"]}
```

```knowledge
{"title":"知识卡片","cards":[{"title":"卡片标题","subtitle":"可选","tone":"blue","body":"正文","formula":"E = mc²","sections":[{"title":"小节","body":"...","bullets":["..."]}],"pills":["标签"],"footer":"可选"}]}
```

```svg
<svg viewBox="0 0 320 160" xmlns="http://www.w3.org/2000/svg">...</svg>
```

或 JSON 形式：`{"svg":"<svg …>","title":"图题","caption":"图注可写 $x^2$","pills":[{"text":"要点","tone":"blue"}]}`。

```img
{"url":"https://...","alt":"替代文字","caption":"图注","source":"https://来源页"}
```

```gallery
{"title":"图集","images":[{"url":"https://...","caption":"图注"}]}
```
````

要点：

- `pills` 只做小注释（约 0.68em、紧凑内边距，缩到角标大小，明显小于正文），可写多行 `[颜色] 文本` 或 JSON 数组；`ptable`/`otable` 只是旧版兼容入口，均渲染为融入正文的无框淡线表格，不再把单元格变成药丸，格内 `{text, tone}` 仅取文本。
- 暗色主题下彩色药丸与知识卡片使用不透明同色系深底 + 浅色文字（对比度均 ≥ 7:1），不会因透明色叠在深色宿主上而发黑；亮色主题保持不透明浅底 + 深字。
- `hero` 用于开场结论（大标题 + 重点药丸），`callout` 用于提醒/易错点/直觉解释，`knowledge` 用于多彩知识卡片（也兼容纯 Markdown 标题+正文的简写）。
- `svg` 画在固定的浅色画布上：请用深色线条与文字、明确色块，`viewBox` 必填；`script`、`foreignObject`、`style`、事件属性会被移除。
- `img` / `gallery` 只接受 `http(s)` 图片地址；图片可点开原图，失败时提供原图链接。`web_image_search` 返回的 `url` 可直接贴入。
- 不用写说明性小字、副标题或“下面是……”之类的旁白；内容精炼，留给正文。

## 工具：web_image_search

输入 `{ query: string, count?: 1-12 }`（默认 6）。先请求 Bing 图片异步接口，解析失败或无结果时自动回退到 Wikimedia Commons；返回 `{ query, engine, images: [{ url, thumbnail, title, source }] }`，`engine` 为 `bing` 或 `wikimedia`。

## 独立工作方式

- 无第三方 npm 依赖，零构建：Host 是原生 ESM，Client 是 `window.__ModuleLoader__.load({ id, factory(require) })` 形式的浏览器模块，只 `require('react')` 与 DSH 自带的 `@deepseek-ai/dsh-client-ui-primitives/client`（package.json 的 `dsh.client.external` 已声明），由 DSH 加载。
- 全部代码与文档都在本目录内，可整体复制到同版本 DSH 的插件目录或通过本地 bundle 安装；只依赖 DSH 自身的主题 token（`--dsw-alias-*`、`--dsw-elevation-*`、`--dsw-radius-*`）和 `conversation.chat.markdown.fence` 槽位。
- 外网仅用于 `web_image_search`（Bing / Wikimedia）；离线时围栏渲染与健康检查不受影响，工具会返回可读错误。
- 样式通过 `ctx.effect` 注入 `<style id="dsh-rich-content-style">`，卸载时自动移除；页面主题切换由 token 自动响应，无需刷新。

## 校验

```powershell
$env:ELECTRON_RUN_AS_NODE='1'
& $env:DSH_NODE_EXECUTABLE --check .\index.js
& $env:DSH_NODE_EXECUTABLE --check .\client.js
```

## 已知限制

- Bing 图片页结构可能变化，解析失败时自动回退 Wikimedia；若两者都不可达，工具报“图片搜索没有结果”。
- 图片能否加载取决于来源站点的防盗链/网络；失败时界面显示失败态与原图链接。
- `svg` 仅做基础安全清理，仍建议只贴自己生成的 SVG。

## 许可

本项目采用 [MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)（SPDX：`LicenseRef-MITNC-1.0`）。它授予除排除方以外的主体 MIT 式使用、修改、再分发和商业使用权利；排除方为 Anthropic, PBC 及其关联方、代表其行事的人员，以及 Claude、Claude Code、ClaudeBot 等由其拥有、运营或控制的产品、服务和自动化系统。该协议属于源码可用许可，不是 OSI 开源许可。完整条款与免责声明以 [LICENSE](LICENSE) 为准；许可原文固定在 [the-shop/mitnc v1.0](https://github.com/the-shop/mitnc/tree/v1.0)（上游后续版本已更名改稿）。
