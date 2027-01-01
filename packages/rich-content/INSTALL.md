# dsh-rich-content 安装说明

本插件为零第三方依赖的本地 DSH 插件，不需要 `npm install`，不需要构建。

## 前置

- 已安装并可运行的 DeepSeek Harness（本版本 Host 已在官方 `latest` 发布 `0.4.0-rc.2` 与开发版 `0.4.1-alpha.1` 实跑验证，支持范围见 `package.json` 的 `engines.dsh`）。
- 本插件目录放在任意**独立且不会被清空**的位置（不要放在 DSH 安装目录或会话临时目录）。
- GitHub 仓库：<https://github.com/mounta1n-18/dsh-rich-content>。

## 方式一：从 GitHub 下载并通过 DSH 插件管理安装

1. 克隆仓库，或在 GitHub 页面下载 ZIP 并解压到上述固定位置：

   ```powershell
   git clone https://github.com/mounta1n-18/dsh-rich-content.git "$HOME\plugins\dsh-rich-content"
   ```

2. 在 DSH 的 Plugins 界面选择「添加本地插件 / Add plugin」并选中 `dsh-rich-content` 文件夹；或调用 `plugin_manager` 的 `install_bundle`，`target` 传该目录的绝对路径（例如 `C:\Users\<你>\plugins\dsh-rich-content`）。由 DSH 负责登记与启用，**不要手改** profile 的 `package.json` / `cordis.patch.yml`。
3. 若提示需要重启才能激活 Host 半边，按提示重启 DSH；Client 半边刷新页面即可（页面加载时注册围栏槽位）。确认 bundle 已启用。
4. 按下面的「验证」检查健康路由、界面围栏与搜图工具。

## 方式二：交给 Agent 安装

把仓库地址 <https://github.com/mounta1n-18/dsh-rich-content> 与这份文件交给一个可操作本机的 DSH Agent，让它：

1. 克隆到固定位置并阅读本文件、`package.json` 与 `cordis.patch.yml`；
2. 按当前 DSH 版本的 `plugin_manager` 以本地目录安装 bundle，不手工改写 profile；
3. 做下面的验证并把结果如实回报。

## 验证

1. 语法检查（与开发时一致）：

   ```powershell
   node --check .\index.js
   node --check .\client.js
   ```

   两条命令都应无输出、退出码为 0。也可用 DSH 自带 Node：先设置 `$env:ELECTRON_RUN_AS_NODE='1'`，再用 `& $env:DSH_NODE_EXECUTABLE --check .\index.js`。

2. 健康路由：启动 DSH 后，在已登录的浏览器会话访问 `http://127.0.0.1:<DSH端口>/dsh-rich-content/health`，应返回：

   ```json
   {"ok":true,"name":"@local/dsh-rich-content","version":"0.2.5","tool":"web_image_search","fences":["pills","ptable","otable","hero","callout","knowledge","svg","img","gallery"]}
   ```

   该路由受 DSH 登录鉴权保护，未登录的裸请求返回 401 属正常。

3. 界面验证：在任意会话中让模型输出一个 `pills` 围栏，或在 DevTools 控制台确认 `window.__DSH_RICH_CONTENT__` 存在且 `fences` 含 9 项；再切换 DSH 亮/暗主题检查对比度与 hover 动效。
4. 工具验证：向会话要一张图（触发 `web_image_search`），确认返回的 `url` 可贴入 `img` 围栏并正常显示；若 `engine` 为 `wikimedia` 说明已走回退。

## 搭配 dsh-teaching-preset

不需要任何额外配置：同时启用两个 bundle 后，学习模式的新会话会同时得到富内容指南与 `web_image_search`，教学插件也会相应使用原生富文本与图片围栏。单独启用本插件时，它对所有预设都可用。

## 卸载与回滚

- 在插件管理中停用/移除 `@local/dsh-rich-content`，刷新页面；样式与槽位注册随卸载自动清理。
- 两个插件均不写用户学习数据；仅在需要回滚版本时替换插件目录。

## 常见问题

- **围栏显示成普通代码块**：Client 未加载或被缓存。确认 bundle 已启用、页面已刷新，并检查 `window.__DSH_RICH_CONTENT__`。
- **health 404 / 401**：404 多为 Host 插件未启用；401 是未带 DSH 登录态的预期保护。
- **图片不显示**：来源站防盗链或网络不可达；点图注的来源链接或换关键词重试。
- **Bing 无结果**：插件会自动回退 Wikimedia Commons；用返回结果的 `engine` 字段确认（`bing` 或 `wikimedia`）。
