# 安装说明（dsh-teaching-preset 2.2.6）

## 前置条件

- 已安装并可运行的 DeepSeek Harness（本版本 Host 已在官方 `latest` 发布 `0.4.0-rc.2` 与开发版 `0.4.1-alpha.1` 实跑验证，支持范围见 `package.json` 的 `engines.dsh`）。
- 源码或解压包放在任意独立目录，**不要**把学习数据放在插件源码内。
- 不需要 `npm install` 或构建步骤；无第三方 npm 依赖。

## 从 GitHub 获取与安装（新机或重装）

1. 把仓库放到 DSH 安装目录与会话工作区之外的固定位置（目录名随意，下面以 `dsh-teaching-preset` 为例）。可以直接克隆，也可以在 GitHub 页面下载 ZIP 并解压：

   ```powershell
   git clone https://github.com/mounta1n-18/dsh-teaching-preset.git "$HOME\plugins\dsh-teaching-preset"
   ```

2. 在 DSH 中通过插件管理安装这份本地源码目录：在 Plugins 界面选择「添加本地插件 / Add plugin」并选中 `dsh-teaching-preset` 文件夹；或者让 Agent 调用 `plugin_manager` 的 `install_bundle`，`target` 传该目录的绝对路径（例如 `C:\Users\<你>\plugins\dsh-teaching-preset`）。由 DSH 登记并启用 bundle，不要手改 profile 的 `package.json` / `cordis.patch.yml`。
3. **安装完成后先完全退出并重启 DSH**（即使界面没有弹出重启提示也请这样做；只刷新页面不算重启）。重启后确认 bundle 处于启用状态。
4. 验证：在已登录的 DSH 浏览器会话打开 `http://127.0.0.1:<DSH端口>/dsh-teaching/health`，返回 `{"ok":true,...}` 即 Host 就绪。
5. **重启 DSH 之后**再新建会话，Agent 预设选择「学习模式」。首次进入时，插件会把 `初次使用时必读.md` 只注入这一次；模型用表单收集画像并调用 `teach_init`。初始化完成后，右侧应出现「计时器」药丸；点击可展开独立计时器。
6. 可选：再按 <https://github.com/mounta1n-18/dsh-rich-content> 的 INSTALL 安装 `dsh-rich-content`，获得更多富内容围栏与 `web_image_search`。两者可独立工作，安装顺序任意。
7. 更新：拉取仓库新版本后，如仍被 DSH 以副本方式加载，请在插件管理中重新安装，然后完全退出并重启 DSH 再新建会话；升级不会删除 `~/DSH-Learning` 学习数据。


## 给安装完成的用户发送的提示

> 插件已经装好啦 🎉 **请先完全退出并重启 DSH**（只刷新页面不算），重启后再**新建会话**，把模式切换为**「学习模式」**，然后随便发送一条消息开始。

## 升级与数据

- 学习数据默认在 `~/DSH-Learning`，配置在 `~/.dsh/teaching-preset/config.json`，与插件源码分离；升级/重装不会删除。
- 首次初始化时若在设置中指定了 `root`，该目录不得位于插件源码目录内；默认目录跨平台可用。
- 从旧版（学习根目录曾指向插件源码）迁移：把旧根目录的 `学习主文档.md`、`subjects.json`、学期文件夹、`_inbox/`、`_timer/`、`_work/` 移到独立学习目录，再把 `config.json` 的 `root` 改为新路径并刷新页面。

## 卸载

- 在插件管理中停用/移除 `@local/dsh-teaching-preset` bundle。
- 卸载不会删除学习目录或配置；如需彻底清理请手动删除对应数据目录（先备份）。

## 开发自检

在插件目录运行：

```powershell
node --check index.js
node --check agent.js
node --check client.js
```

或用 DSH 自带 Node：

```powershell
$env:ELECTRON_RUN_AS_NODE='1'
& $env:DSH_NODE_EXECUTABLE --check .\index.js
```
